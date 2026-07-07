import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { v4 as uuidv4 } from 'uuid';
import { SAMPLE_PRODUCTS, norm } from '@/lib/seedData';

const MONGO_URL = process.env.MONGO_URL;
const DB_NAME = process.env.DB_NAME || 'prakash_meds';

let cachedClient = null;
async function getDb() {
  if (!cachedClient) {
    cachedClient = new MongoClient(MONGO_URL);
    await cachedClient.connect();
  }
  const db = cachedClient.db(DB_NAME);
  return db;
}

// Ensure seed data is present + indexes
let seedChecked = false;
async function ensureSeed(db) {
  if (seedChecked) return;
  const col = db.collection('products');
  const count = await col.countDocuments({});
  if (count === 0) {
    const docs = SAMPLE_PRODUCTS.map(p => ({
      id: uuidv4(),
      ...p,
      search_blob: `${p.name} ${p.company} ${p.salt}`.toLowerCase(),
      created_at: new Date(),
    }));
    await col.insertMany(docs);
  }
  // simple text index for future; we also do JS-side filtering for typo tolerance
  try {
    await col.createIndex({ search_blob: 'text' });
    await col.createIndex({ company: 1 });
    await col.createIndex({ salt: 1 });
    await col.createIndex({ name: 1 });
  } catch (e) { /* ignore */ }
  seedChecked = true;
}

// tiny Levenshtein for typo tolerance (short words)
function lev(a, b) {
  if (a === b) return 0;
  const al = a.length, bl = b.length;
  if (!al) return bl;
  if (!bl) return al;
  const dp = Array.from({ length: al + 1 }, (_, i) => [i]);
  for (let j = 1; j <= bl; j++) dp[0][j] = j;
  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[al][bl];
}

function fuzzyMatch(blob, q) {
  if (!q) return { hit: true, score: 0 };
  const nq = norm(q);
  if (blob.includes(nq)) return { hit: true, score: 0 };
  // token-level typo tolerance
  const tokens = blob.split(/\s+/);
  const qtokens = nq.split(/\s+/).filter(Boolean);
  let matched = 0;
  let scoreSum = 0;
  for (const qt of qtokens) {
    let best = Infinity;
    for (const t of tokens) {
      if (t.length < 2) continue;
      if (t.startsWith(qt) || qt.startsWith(t)) { best = 0; break; }
      const d = lev(qt, t.slice(0, Math.max(qt.length, t.length)));
      const threshold = qt.length <= 4 ? 1 : qt.length <= 7 ? 2 : 3;
      if (d <= threshold && d < best) best = d;
    }
    if (best !== Infinity) { matched++; scoreSum += best; }
  }
  if (matched === qtokens.length) return { hit: true, score: scoreSum };
  return { hit: false, score: Infinity };
}

export async function GET(request, ctx) {
  try {
    const db = await getDb();
    await ensureSeed(db);
    const params = await ctx.params;
    const path = (params?.path || []).join('/');
    const { searchParams } = new URL(request.url);

    if (path === '' || path === 'health') {
      return NextResponse.json({ ok: true, service: 'prakash-meds', time: new Date().toISOString() });
    }

    if (path === 'products/search' || path === 'products') {
      const q = searchParams.get('q') || '';
      const limit = Math.min(parseInt(searchParams.get('limit') || '30', 10), 100);
      const all = await db.collection('products').find({}, { projection: { _id: 0 } }).toArray();
      const scored = [];
      for (const p of all) {
        const m = fuzzyMatch(p.search_blob, q);
        if (m.hit) scored.push({ p, s: m.score });
      }
      scored.sort((a, b) => a.s - b.s || a.p.name.localeCompare(b.p.name));
      const results = scored.slice(0, limit).map(x => x.p);
      return NextResponse.json({ count: results.length, total_matching: scored.length, results });
    }

    if (path === 'stats') {
      const col = db.collection('products');
      const [totalProducts, companies, salts, available] = await Promise.all([
        col.countDocuments({}),
        col.distinct('company'),
        col.distinct('salt'),
        col.countDocuments({ available: true }),
      ]);
      return NextResponse.json({
        total_products: totalProducts,
        total_companies: companies.length,
        total_salts: salts.length,
        available_products: available,
      });
    }

    if (path === 'enquiries') {
      const items = await db.collection('enquiries').find({}, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(100).toArray();
      return NextResponse.json({ count: items.length, results: items });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('GET /api error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request, ctx) {
  try {
    const db = await getDb();
    await ensureSeed(db);
    const params = await ctx.params;
    const path = (params?.path || []).join('/');
    const body = await request.json();

    if (path === 'enquiries') {
      const { name, store_name, mobile, city, gst, remarks, items } = body || {};
      if (!name || !mobile || !store_name || !city) {
        return NextResponse.json({ error: 'name, store_name, mobile and city are required' }, { status: 400 });
      }
      if (!Array.isArray(items) || items.length === 0) {
        return NextResponse.json({ error: 'At least one product required in enquiry' }, { status: 400 });
      }
      const doc = {
        id: uuidv4(),
        name: String(name).trim(),
        store_name: String(store_name).trim(),
        mobile: String(mobile).trim(),
        city: String(city).trim(),
        gst: gst ? String(gst).trim() : null,
        remarks: remarks ? String(remarks).trim() : null,
        items: items.map(i => ({
          product_id: i.id || null,
          name: i.name,
          company: i.company,
          salt: i.salt,
          pack: i.pack,
          dosage_form: i.dosage_form,
          qty: i.qty || 1,
        })),
        status: 'new',
        created_at: new Date(),
      };
      await db.collection('enquiries').insertOne(doc);
      return NextResponse.json({ ok: true, id: doc.id, message: 'Enquiry received. Our team will contact you shortly.' });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('POST /api error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
