import { MongoClient } from 'mongodb';
import { v4 as uuidv4 } from 'uuid';
import { SAMPLE_PRODUCTS, FIRMS, slugify } from './seedData';

const MONGO_URL = process.env.MONGO_URL;
const DB_NAME = process.env.DB_NAME || 'prakash_meds';

let _client = null;
let _seedChecked = false;

export async function getDb() {
  if (!_client) {
    _client = new MongoClient(MONGO_URL);
    await _client.connect();
  }
  const db = _client.db(DB_NAME);
  if (!_seedChecked) {
    await ensureSchema(db);
    _seedChecked = true;
  }
  return db;
}

async function ensureSchema(db) {
  const col = db.collection('products');
  // Migration: strip legacy business_type field so old seed doesn't leak
  await col.updateMany({ business_type: { $exists: true } }, { $unset: { business_type: '' } });
  // Migration: remap any legacy firm names to the new 3-firm scheme
  const LEGACY_MAP = {
    'Prakash Medical Agency': 'PRAKASH MEDICAL AGENCY',
    'Prakash Pharma Distributors': 'PRAKASH DISTRIBUTORS',
    'Prakash Healthcare': 'NEW PRAKASH MEDICAL AGENCY',
  };
  for (const [oldName, newName] of Object.entries(LEGACY_MAP)) {
    await col.updateMany({ firm: oldName }, { $set: { firm: newName } });
  }
  const count = await col.countDocuments({});
  if (count === 0) {
    const docs = SAMPLE_PRODUCTS.map(p => productDoc(p));
    await col.insertMany(docs);
  } else {
    // Ensure new fields exist on existing docs
    const cursor = col.find({ $or: [{ sku: { $exists: false } }, { slug: { $exists: false } }] });
    while (await cursor.hasNext()) {
      const d = await cursor.next();
      const sku = d.sku || makeSku(d.name, d.company);
      const slug = d.slug || slugify(`${d.name}-${d.company}`);
      await col.updateOne({ _id: d._id }, { $set: { sku, slug, updated_at: new Date() } });
    }
  }
  try {
    await col.createIndex({ sku: 1 }, { unique: true, sparse: true });
    await col.createIndex({ slug: 1 });
    await col.createIndex({ company: 1 });
    await col.createIndex({ salt: 1 });
    await col.createIndex({ name: 1 });
    await col.createIndex({ search_blob: 'text' });
  } catch (e) { /* ignore */ }
}

export function makeSku(name, company) {
  return slugify(`${company}-${name}`).slice(0, 80);
}

export function productDoc(p, existingId) {
  const name = String(p.name || '').trim();
  const company = String(p.company || '').trim();
  const salt = String(p.salt || '').trim();
  const sku = p.sku ? String(p.sku).trim() : makeSku(name, company);
  const firm = FIRMS.includes(p.firm) ? p.firm : (p.firm || FIRMS[0]);
  return {
    id: existingId || uuidv4(),
    sku,
    slug: slugify(`${name}-${company}`),
    name,
    company,
    salt,
    pack: String(p.pack || '').trim(),
    dosage_form: String(p.dosage_form || '').trim(),
    firm,
    available: p.available === false || p.available === 'false' || p.available === 0 || p.available === '0' ? false : true,
    image_url: p.image_url ? String(p.image_url).trim() : null,
    // ERP-ready future fields (nullable, hidden from UI):
    hsn_code: p.hsn_code || null,
    barcode: p.barcode || null,
    manufacturer_code: p.manufacturer_code || null,
    mrp: p.mrp != null && p.mrp !== '' ? Number(p.mrp) : null,
    source: p.source || 'manual',
    search_blob: `${name} ${company} ${salt}`.toLowerCase(),
    created_at: existingId ? undefined : new Date(),
    updated_at: new Date(),
  };
}
