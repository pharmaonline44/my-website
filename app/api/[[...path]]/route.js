import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { cookies } from 'next/headers';
import * as XLSX from 'xlsx';
import { getDb, productDoc, makeSku } from '@/lib/db';
import { FIRMS, norm, slugify } from '@/lib/seedData';
import { makeSessionToken, verifySessionToken, sessionCookieOptions, COOKIE, isAdminAuthed } from '@/lib/auth';
import { sendEnquiryNotification, isEmailConfigured } from '@/lib/notify';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@12345';

// ---------- fuzzy helpers ----------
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
  const tokens = blob.split(/\s+/);
  const qtokens = nq.split(/\s+/).filter(Boolean);
  let matched = 0, scoreSum = 0;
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

function toCsv(rows) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const esc = (v) => {
    if (v == null) return '';
    const s = typeof v === 'string' ? v : (v instanceof Date ? v.toISOString() : JSON.stringify(v));
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return [headers.join(','), ...rows.map(r => headers.map(h => esc(r[h])).join(','))].join('\n');
}

// ---------- GET ----------
export async function GET(request, ctx) {
  try {
    const db = await getDb();
    const params = await ctx.params;
    const path = (params?.path || []).join('/');
    const { searchParams } = new URL(request.url);

    if (path === '' || path === 'health') {
      return NextResponse.json({ ok: true, service: 'prakash-meds', time: new Date().toISOString() });
    }

    if (path === 'products/search' || path === 'products') {
      const q = searchParams.get('q') || '';
      const limit = Math.min(parseInt(searchParams.get('limit') || '30', 10), 500);
      const company = searchParams.get('company');
      const salt = searchParams.get('salt');
      const dosage_form = searchParams.get('dosage_form');
      const firm = searchParams.get('firm');
      const availability = searchParams.get('availability'); // available | unavailable | all
      const sort = searchParams.get('sort') || 'relevance'; // relevance|az|za

      const mongoFilter = {};
      if (company) mongoFilter.company = company;
      if (salt) mongoFilter.salt = salt;
      if (dosage_form) mongoFilter.dosage_form = dosage_form;
      if (firm) mongoFilter.firm = firm;
      if (availability === 'available') mongoFilter.available = true;
      else if (availability === 'unavailable') mongoFilter.available = false;

      const all = await db.collection('products').find(mongoFilter, { projection: { _id: 0, search_blob: 0 } }).toArray();
      const scored = [];
      for (const p of all) {
        const m = fuzzyMatch(`${p.name} ${p.company} ${p.salt}`.toLowerCase(), q);
        if (m.hit) scored.push({ p, s: m.score });
      }
      if (sort === 'az') scored.sort((a, b) => a.p.name.localeCompare(b.p.name));
      else if (sort === 'za') scored.sort((a, b) => b.p.name.localeCompare(a.p.name));
      else scored.sort((a, b) => a.s - b.s || a.p.name.localeCompare(b.p.name));

      const results = scored.slice(0, limit).map(x => x.p);
      return NextResponse.json({ count: results.length, total_matching: scored.length, results });
    }

    if (path === 'stats') {
      const col = db.collection('products');
      const [totalProducts, companies, salts, available, firms] = await Promise.all([
        col.countDocuments({}),
        col.distinct('company'),
        col.distinct('salt'),
        col.countDocuments({ available: true }),
        col.distinct('firm'),
      ]);
      return NextResponse.json({
        total_products: totalProducts,
        total_companies: companies.length,
        total_salts: salts.length,
        available_products: available,
        total_firms: firms.length,
      });
    }

    if (path === 'facets') {
      const col = db.collection('products');
      const [companies, salts, dosageForms, firms] = await Promise.all([
        col.distinct('company'),
        col.distinct('salt'),
        col.distinct('dosage_form'),
        col.distinct('firm'),
      ]);
      return NextResponse.json({
        companies: companies.filter(Boolean).sort(),
        salts: salts.filter(Boolean).sort(),
        dosage_forms: dosageForms.filter(Boolean).sort(),
        firms: firms.filter(Boolean).sort(),
      });
    }

    if (path === 'companies') {
      const col = db.collection('products');
      const agg = await col.aggregate([
        { $group: { _id: '$company', product_count: { $sum: 1 }, available_count: { $sum: { $cond: ['$available', 1, 0] } } } },
        { $project: { _id: 0, name: '$_id', product_count: 1, available_count: 1, slug: { $toLower: '$_id' } } },
        { $sort: { name: 1 } },
      ]).toArray();
      // slug in JS to be safe (regex not supported in $toLower alone)
      const out = agg.map(c => ({ ...c, slug: slugify(c.name) }));
      return NextResponse.json({ count: out.length, results: out });
    }

    if (path === 'salts') {
      const col = db.collection('products');
      const agg = await col.aggregate([
        { $group: { _id: '$salt', product_count: { $sum: 1 }, available_count: { $sum: { $cond: ['$available', 1, 0] } } } },
        { $project: { _id: 0, name: '$_id', product_count: 1, available_count: 1 } },
        { $sort: { name: 1 } },
      ]).toArray();
      const out = agg.map(s => ({ ...s, slug: slugify(s.name) }));
      return NextResponse.json({ count: out.length, results: out });
    }

    if (path.startsWith('company/')) {
      const slug = path.split('/')[1];
      const all = await db.collection('products').find({}, { projection: { _id: 0, search_blob: 0 } }).toArray();
      const results = all.filter(p => slugify(p.company) === slug).sort((a, b) => a.name.localeCompare(b.name));
      const name = results[0]?.company || null;
      return NextResponse.json({ name, count: results.length, results });
    }

    if (path.startsWith('salt/')) {
      const slug = path.split('/')[1];
      const all = await db.collection('products').find({}, { projection: { _id: 0, search_blob: 0 } }).toArray();
      const results = all.filter(p => slugify(p.salt) === slug).sort((a, b) => a.name.localeCompare(b.name));
      const name = results[0]?.salt || null;
      return NextResponse.json({ name, count: results.length, results });
    }

    // --- ADMIN ---
    if (path === 'admin/me') {
      const ok = await isAdminAuthed();
      return NextResponse.json({ authed: ok });
    }

    if (path === 'admin/notify/status') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      return NextResponse.json({
        provider: 'resend',
        configured: isEmailConfigured(),
        to: process.env.NOTIFY_TO_EMAIL || 'Ankitkrgupta44@gmail.com',
        from: process.env.NOTIFY_FROM_EMAIL || 'PRAKASH MEDS <onboarding@resend.dev>',
      });
    }

    if (path === 'admin/enquiries') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const items = await db.collection('enquiries').find({}, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(1000).toArray();
      return NextResponse.json({ count: items.length, results: items });
    }

    if (path === 'admin/enquiries/export') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const items = await db.collection('enquiries').find({}, { projection: { _id: 0 } }).sort({ created_at: -1 }).toArray();
      const flat = items.map(e => ({
        id: e.id,
        created_at: e.created_at,
        name: e.name,
        store_name: e.store_name,
        mobile: e.mobile,
        city: e.city,
        gst: e.gst || '',
        remarks: e.remarks || '',
        products: (e.items || []).map(i => `${i.name} [${i.company}] x${i.qty}`).join(' | '),
        status: e.status || 'new',
      }));
      const csv = toCsv(flat);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="prakash-meds-enquiries-${new Date().toISOString().slice(0,10)}.csv"`,
        },
      });
    }

    if (path === 'admin/products') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const q = searchParams.get('q') || '';
      const limit = Math.min(parseInt(searchParams.get('limit') || '200', 10), 1000);
      const items = await db.collection('products').find({}, { projection: { _id: 0, search_blob: 0 } }).sort({ updated_at: -1 }).limit(limit).toArray();
      const filtered = q ? items.filter(p => `${p.name} ${p.company} ${p.salt}`.toLowerCase().includes(q.toLowerCase())) : items;
      return NextResponse.json({ count: filtered.length, results: filtered });
    }

    if (path === 'admin/import/template') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const headers = ['name', 'company', 'salt', 'pack', 'dosage_form', 'firm', 'available', 'sku', 'image_url', 'hsn_code', 'barcode', 'manufacturer_code', 'mrp'];
      const sample = 'Dolo 650,Micro Labs,Paracetamol,15 Tablets,Tablet,PRAKASH DISTRIBUTORS,true,,,,,,';
      const csv = headers.join(',') + '\n' + sample;
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="prakash-meds-import-template.csv"`,
        },
      });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('GET /api error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// ---------- POST/PUT/DELETE ----------
export async function POST(request, ctx) {
  try {
    const db = await getDb();
    const params = await ctx.params;
    const path = (params?.path || []).join('/');

    // ---- PUBLIC ----
    if (path === 'enquiries') {
      const body = await request.json();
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
          name: i.name, company: i.company, salt: i.salt,
          pack: i.pack, dosage_form: i.dosage_form, firm: i.firm,
          qty: i.qty || 1,
        })),
        status: 'new',
        notification_status: 'pending',
        notification_error: null,
        notification_sent_at: null,
        notification_message_id: null,
        created_at: new Date(),
      };
      await db.collection('enquiries').insertOne(doc);
      // Fire notification (non-blocking for the user response speed, but we await briefly)
      try {
        const notif = await sendEnquiryNotification(doc);
        await db.collection('enquiries').updateOne(
          { id: doc.id },
          { $set: {
              notification_status: notif.status,
              notification_error: notif.error || null,
              notification_sent_at: notif.sent_at || null,
              notification_message_id: notif.message_id || null,
              notification_provider: notif.provider || null,
          } }
        );
      } catch (e) {
        console.error('[enquiries] notify hook crashed:', e?.message);
        await db.collection('enquiries').updateOne(
          { id: doc.id },
          { $set: { notification_status: 'failed', notification_error: e?.message || String(e) } }
        );
      }
      return NextResponse.json({ ok: true, id: doc.id, message: 'Enquiry received. Our team will contact you shortly.' });
    }

    // ---- ADMIN AUTH ----
    if (path === 'admin/login') {
      const body = await request.json().catch(() => ({}));
      if (!body.password || body.password !== ADMIN_PASSWORD) {
        return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
      }
      const token = makeSessionToken();
      const cookieStore = await cookies();
      const opts = sessionCookieOptions();
      cookieStore.set(opts.name, token, opts);
      return NextResponse.json({ ok: true });
    }

    if (path === 'admin/logout') {
      const cookieStore = await cookies();
      cookieStore.set(COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0, secure: true });
      return NextResponse.json({ ok: true });
    }

    // From here, all admin routes require auth
    if (path.startsWith('admin/')) {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (path === 'admin/products') {
      const body = await request.json();
      const doc = productDoc(body);
      // Enforce unique sku (upsert-by-sku)
      const existing = await db.collection('products').findOne({ sku: doc.sku });
      if (existing) {
        return NextResponse.json({ error: `Product with SKU '${doc.sku}' already exists. Use edit instead.` }, { status: 409 });
      }
      await db.collection('products').insertOne(doc);
      const { _id, search_blob, ...clean } = doc;
      return NextResponse.json({ ok: true, product: clean });
    }

    if (path === 'admin/import') {
      const form = await request.formData();
      const file = form.get('file');
      const dryRun = form.get('dry_run') === 'true';
      if (!file || typeof file === 'string') {
        return NextResponse.json({ error: 'File is required' }, { status: 400 });
      }
      const buf = Buffer.from(await file.arrayBuffer());
      let rows = [];
      try {
        const wb = XLSX.read(buf, { type: 'buffer' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
      } catch (e) {
        return NextResponse.json({ error: 'Could not parse file. Use CSV or Excel (.xlsx).' }, { status: 400 });
      }
      const report = { total_rows: rows.length, created: 0, updated: 0, skipped: 0, errors: [] };
      const col = db.collection('products');
      const BATCH = 200;
      for (let i = 0; i < rows.length; i += BATCH) {
        const chunk = rows.slice(i, i + BATCH);
        const ops = [];
        for (let j = 0; j < chunk.length; j++) {
          const rowNum = i + j + 2; // +2 for header row & 1-index
          const r = chunk[j];
          const name = String(r.name || r.Name || r.product_name || '').trim();
          const company = String(r.company || r.Company || r.brand || '').trim();
          if (!name || !company) {
            report.skipped++;
            report.errors.push({ row: rowNum, error: 'Missing name or company' });
            continue;
          }
          const firmRaw = String(r.firm || r.Firm || r.supplied_by || '').trim().toUpperCase();
          const firm = FIRMS.find(f => f.toUpperCase() === firmRaw) || FIRMS[0];
          const avail = String(r.available ?? r.availability ?? 'true').toLowerCase();
          const p = {
            name, company,
            salt: r.salt || r.composition || r.generic || '',
            pack: r.pack || r.pack_size || '',
            dosage_form: r.dosage_form || r.form || r.category || '',
            firm,
            available: !(avail === 'false' || avail === 'no' || avail === '0' || avail === 'unavailable'),
            image_url: r.image_url || r.image || null,
            hsn_code: r.hsn_code || r.hsn || null,
            barcode: r.barcode || null,
            manufacturer_code: r.manufacturer_code || r.mfg_code || null,
            mrp: r.mrp || null,
            sku: r.sku ? String(r.sku).trim() : makeSku(name, company),
            source: 'import',
          };
          const doc = productDoc(p);
          // Upsert by SKU
          const existing = await col.findOne({ sku: doc.sku }, { projection: { id: 1 } });
          if (existing) {
            report.updated++;
            const { id: _drop, created_at, ...updateFields } = doc;
            if (!dryRun) ops.push({ updateOne: { filter: { sku: doc.sku }, update: { $set: updateFields } } });
          } else {
            report.created++;
            if (!dryRun) ops.push({ insertOne: { document: doc } });
          }
        }
        if (!dryRun && ops.length) {
          try { await col.bulkWrite(ops, { ordered: false }); } catch (e) { /* keep going */ }
        }
      }
      return NextResponse.json({ ok: true, dry_run: dryRun, ...report });
    }

    if (path.startsWith('admin/enquiries/') && path.endsWith('/retry-notify')) {
      const id = path.split('/')[2];
      const enquiry = await db.collection('enquiries').findOne({ id }, { projection: { _id: 0 } });
      if (!enquiry) return NextResponse.json({ error: 'Enquiry not found' }, { status: 404 });
      const notif = await sendEnquiryNotification(enquiry);
      await db.collection('enquiries').updateOne(
        { id },
        { $set: {
            notification_status: notif.status,
            notification_error: notif.error || null,
            notification_sent_at: notif.sent_at || null,
            notification_message_id: notif.message_id || null,
            notification_provider: notif.provider || null,
        } }
      );
      return NextResponse.json({ ok: notif.status === 'sent', ...notif });
    }

    if (path === 'admin/seed/wipe') {
      // helper to reset sample data (admin only)
      await db.collection('products').deleteMany({});
      // trigger re-seed on next GET call by resetting cache flag not exposed here;
      // easier: re-seed inline
      const { SAMPLE_PRODUCTS } = await import('@/lib/seedData');
      const docs = SAMPLE_PRODUCTS.map(p => productDoc(p));
      await db.collection('products').insertMany(docs);
      return NextResponse.json({ ok: true, seeded: docs.length });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('POST /api error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request, ctx) {
  try {
    if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const db = await getDb();
    const params = await ctx.params;
    const path = (params?.path || []).join('/');
    if (path.startsWith('admin/products/')) {
      const id = path.split('/')[2];
      const body = await request.json();
      const existing = await db.collection('products').findOne({ id });
      if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      const merged = productDoc({ ...existing, ...body }, existing.id);
      const { created_at, ...update } = merged;
      await db.collection('products').updateOne({ id }, { $set: update });
      const { _id, search_blob, ...clean } = { ...existing, ...update };
      return NextResponse.json({ ok: true, product: clean });
    }
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('PUT /api error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request, ctx) {
  try {
    if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const db = await getDb();
    const params = await ctx.params;
    const path = (params?.path || []).join('/');
    if (path.startsWith('admin/products/')) {
      const id = path.split('/')[2];
      const r = await db.collection('products').deleteOne({ id });
      return NextResponse.json({ ok: true, deleted: r.deletedCount });
    }
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('DELETE /api error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
