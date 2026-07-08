import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { cookies, headers } from 'next/headers';
import * as XLSX from 'xlsx';
import { getDb, productDoc, makeSku } from '@/lib/db';
import { FIRMS, norm, slugify } from '@/lib/seedData';
import { makeSessionToken, verifySessionToken, sessionCookieOptions, COOKIE, isAdminAuthed } from '@/lib/auth';
import { sendEnquiryNotification, isEmailConfigured } from '@/lib/notify';
import { getSettings, updateSettings } from '@/lib/settings';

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
  const heads = Object.keys(rows[0]);
  const esc = (v) => {
    if (v == null) return '';
    const s = typeof v === 'string' ? v : (v instanceof Date ? v.toISOString() : JSON.stringify(v));
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return [heads.join(','), ...rows.map(r => heads.map(h => esc(r[h])).join(','))].join('\n');
}

// ---------- rate limit (in-memory) ----------
const _loginAttempts = new Map(); // ip -> [ts,...]
function rateLimitLogin(ip) {
  const now = Date.now();
  const WINDOW = 15 * 60 * 1000; // 15 min
  const MAX = 8;
  const arr = (_loginAttempts.get(ip) || []).filter(ts => now - ts < WINDOW);
  arr.push(now);
  _loginAttempts.set(ip, arr);
  return { allowed: arr.length <= MAX, remaining: Math.max(0, MAX - arr.length), retry_in_sec: arr.length > MAX ? Math.ceil((WINDOW - (now - arr[0])) / 1000) : 0 };
}
function resetLoginAttempts(ip) { _loginAttempts.delete(ip); }
async function getClientIp() {
  const h = await headers();
  return (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
}

// ---------- audit log ----------
async function audit(db, action, target, summary, before, after) {
  try {
    await db.collection('audit_logs').insertOne({
      id: uuidv4(),
      actor: 'admin',
      action,
      target,
      summary: summary || '',
      ip: await getClientIp(),
      before: before || null,
      after: after || null,
      created_at: new Date(),
    });
  } catch (e) { /* non-fatal */ }
}

// ============================================================
//                      GET
// ============================================================
export async function GET(request, ctx) {
  try {
    const db = await getDb();
    const params = await ctx.params;
    const path = (params?.path || []).join('/');
    const { searchParams } = new URL(request.url);

    if (path === '' || path === 'health') {
      return NextResponse.json({ ok: true, service: 'prakash-meds', time: new Date().toISOString() });
    }

    // ---- Public settings ----
    if (path === 'settings') {
      const s = await getSettings();
      return NextResponse.json(s);
    }

    // ---- Search ----
    if (path === 'products/search' || path === 'products') {
      const q = (searchParams.get('q') || '').trim();
      const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
      const limit = Math.min(parseInt(searchParams.get('limit') || '30', 10), 500);
      const skip = (page - 1) * limit;
      const company = searchParams.get('company');
      const salt = searchParams.get('salt');
      const dosage_form = searchParams.get('dosage_form');
      const firm = searchParams.get('firm');
      const availability = searchParams.get('availability');
      const sort = searchParams.get('sort') || 'relevance';

      const mongoFilter = {};
      if (company) mongoFilter.company = company;
      if (salt) mongoFilter.salt = salt;
      if (dosage_form) mongoFilter.dosage_form = dosage_form;
      if (firm) mongoFilter.firm = firm;
      if (availability === 'available') mongoFilter.available = true;
      else if (availability === 'unavailable') mongoFilter.available = false;

      // Two-tier search strategy for scale:
      //  - If catalog is small (<= 8000) OR no q: use in-memory fuzzy for typo tolerance.
      //  - If large + q present: use MongoDB text index for primary hits, then fall through.
      const catalogSize = await db.collection('products').estimatedDocumentCount();
      const useTextIndex = q && catalogSize > 8000;
      let candidates = [];
      if (useTextIndex) {
        candidates = await db.collection('products')
          .find({ $and: [{ $text: { $search: q } }, mongoFilter] }, { projection: { _id: 0, search_blob: 0, score: { $meta: 'textScore' } } })
          .sort({ score: { $meta: 'textScore' } })
          .limit(500)
          .toArray();
      } else {
        candidates = await db.collection('products').find(mongoFilter, { projection: { _id: 0, search_blob: 0 } }).toArray();
      }

      const scored = [];
      for (const p of candidates) {
        const m = fuzzyMatch(`${p.name} ${p.company} ${p.salt}`.toLowerCase(), q);
        if (m.hit) scored.push({ p, s: m.score });
      }
      if (sort === 'az') scored.sort((a, b) => a.p.name.localeCompare(b.p.name));
      else if (sort === 'za') scored.sort((a, b) => b.p.name.localeCompare(a.p.name));
      else scored.sort((a, b) => a.s - b.s || a.p.name.localeCompare(b.p.name));

      const total = scored.length;
      const results = scored.slice(skip, skip + limit).map(x => x.p);
      return NextResponse.json({ count: results.length, total_matching: total, page, limit, results });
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
      return NextResponse.json({ total_products: totalProducts, total_companies: companies.length, total_salts: salts.length, available_products: available, total_firms: firms.length });
    }

    if (path === 'facets') {
      const col = db.collection('products');
      const [companies, salts, dosageForms, firms] = await Promise.all([col.distinct('company'), col.distinct('salt'), col.distinct('dosage_form'), col.distinct('firm')]);
      return NextResponse.json({ companies: companies.filter(Boolean).sort(), salts: salts.filter(Boolean).sort(), dosage_forms: dosageForms.filter(Boolean).sort(), firms: firms.filter(Boolean).sort() });
    }

    if (path === 'companies') {
      const col = db.collection('products');
      const agg = await col.aggregate([
        { $group: { _id: '$company', product_count: { $sum: 1 }, available_count: { $sum: { $cond: ['$available', 1, 0] } } } },
        { $sort: { _id: 1 } },
      ]).toArray();
      const out = agg.filter(c => c._id).map(c => ({ name: c._id, slug: slugify(c._id), product_count: c.product_count, available_count: c.available_count }));
      return NextResponse.json({ count: out.length, results: out });
    }

    if (path === 'salts') {
      const col = db.collection('products');
      const agg = await col.aggregate([
        { $group: { _id: '$salt', product_count: { $sum: 1 }, available_count: { $sum: { $cond: ['$available', 1, 0] } } } },
        { $sort: { _id: 1 } },
      ]).toArray();
      const out = agg.filter(s => s._id).map(s => ({ name: s._id, slug: slugify(s._id), product_count: s.product_count, available_count: s.available_count }));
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
      return NextResponse.json({ provider: 'resend', configured: isEmailConfigured(), to: process.env.NOTIFY_TO_EMAIL || 'Ankitkrgupta44@gmail.com', from: process.env.NOTIFY_FROM_EMAIL || 'PRAKASH MEDS <onboarding@resend.dev>' });
    }

    if (path === 'admin/settings') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const s = await getSettings();
      return NextResponse.json(s);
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
        id: e.id, created_at: e.created_at, name: e.name, store_name: e.store_name, mobile: e.mobile, city: e.city,
        gst: e.gst || '', remarks: e.remarks || '',
        products: (e.items || []).map(i => `${i.name} [${i.company}] x${i.qty}`).join(' | '),
        status: e.status || 'new', notification_status: e.notification_status || '',
      }));
      const csv = toCsv(flat);
      return new NextResponse(csv, { status: 200, headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="prakash-meds-enquiries-${new Date().toISOString().slice(0,10)}.csv"` } });
    }

    if (path === 'admin/products') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const q = searchParams.get('q') || '';
      const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
      const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 500);
      const skip = (page - 1) * limit;
      const col = db.collection('products');
      const filter = q ? { search_blob: { $regex: q.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') } } : {};
      const [total, items] = await Promise.all([
        col.countDocuments(filter),
        col.find(filter, { projection: { _id: 0, search_blob: 0 } }).sort({ updated_at: -1 }).skip(skip).limit(limit).toArray(),
      ]);
      return NextResponse.json({ count: items.length, total, page, limit, results: items });
    }

    if (path === 'admin/products/duplicates') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const agg = await db.collection('products').aggregate([
        { $group: { _id: { name: '$name', company: '$company' }, count: { $sum: 1 }, ids: { $push: '$id' } } },
        { $match: { count: { $gt: 1 } } },
        { $limit: 200 },
      ]).toArray();
      return NextResponse.json({ count: agg.length, results: agg.map(g => ({ name: g._id.name, company: g._id.company, count: g.count, ids: g.ids })) });
    }

    if (path === 'admin/imports') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const items = await db.collection('import_history').find({}, { projection: { _id: 0, snapshot_ids: 0 } }).sort({ created_at: -1 }).limit(50).toArray();
      return NextResponse.json({ count: items.length, results: items });
    }

    if (path === 'admin/audit-logs') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const items = await db.collection('audit_logs').find({}, { projection: { _id: 0, before: 0, after: 0 } }).sort({ created_at: -1 }).limit(200).toArray();
      return NextResponse.json({ count: items.length, results: items });
    }

    if (path === 'admin/import/template') {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const heads = ['name', 'company', 'salt', 'pack', 'dosage_form', 'firm', 'available', 'sku', 'image_url', 'hsn_code', 'barcode', 'manufacturer_code', 'mrp'];
      const sample = 'Dolo 650,Micro Labs,Paracetamol,15 Tablets,Tablet,PRAKASH DISTRIBUTORS,true,,,,,,';
      const csv = heads.join(',') + '\n' + sample;
      return new NextResponse(csv, { status: 200, headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="prakash-meds-import-template.csv"` } });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('GET /api error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// ============================================================
//                      POST / PUT / DELETE
// ============================================================
export async function POST(request, ctx) {
  try {
    const db = await getDb();
    const params = await ctx.params;
    const path = (params?.path || []).join('/');

    // ---- PUBLIC: enquiry submission ----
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
        id: uuidv4(), name: String(name).trim(), store_name: String(store_name).trim(), mobile: String(mobile).trim(), city: String(city).trim(),
        gst: gst ? String(gst).trim() : null, remarks: remarks ? String(remarks).trim() : null,
        items: items.map(i => ({ product_id: i.id || null, name: i.name, company: i.company, salt: i.salt, pack: i.pack, dosage_form: i.dosage_form, firm: i.firm, qty: i.qty || 1 })),
        status: 'new', notification_status: 'pending', notification_error: null, notification_sent_at: null, notification_message_id: null, created_at: new Date(),
      };
      await db.collection('enquiries').insertOne(doc);
      try {
        const notif = await sendEnquiryNotification(doc);
        await db.collection('enquiries').updateOne({ id: doc.id }, { $set: { notification_status: notif.status, notification_error: notif.error || null, notification_sent_at: notif.sent_at || null, notification_message_id: notif.message_id || null, notification_provider: notif.provider || null } });
      } catch (e) {
        console.error('[enquiries] notify hook crashed:', e?.message);
        await db.collection('enquiries').updateOne({ id: doc.id }, { $set: { notification_status: 'failed', notification_error: e?.message || String(e) } });
      }
      return NextResponse.json({ ok: true, id: doc.id, message: 'Enquiry received. Our team will contact you shortly.' });
    }

    // ---- ADMIN AUTH ----
    if (path === 'admin/login') {
      const ip = await getClientIp();
      const rl = rateLimitLogin(ip);
      if (!rl.allowed) {
        return NextResponse.json({ error: `Too many attempts. Try again in ${rl.retry_in_sec}s.` }, { status: 429 });
      }
      const body = await request.json().catch(() => ({}));
      if (!body.password || body.password !== ADMIN_PASSWORD) {
        return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
      }
      resetLoginAttempts(ip);
      const token = makeSessionToken();
      const cookieStore = await cookies();
      const opts = sessionCookieOptions();
      cookieStore.set(opts.name, token, opts);
      await audit(db, 'admin.login', 'session', `admin logged in from ${ip}`);
      return NextResponse.json({ ok: true });
    }

    if (path === 'admin/logout') {
      const cookieStore = await cookies();
      cookieStore.set(COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0, secure: true });
      await audit(db, 'admin.logout', 'session', 'admin logged out');
      return NextResponse.json({ ok: true });
    }

    if (path.startsWith('admin/')) {
      if (!(await isAdminAuthed())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ---- Admin settings ----
    if (path === 'admin/settings') {
      const body = await request.json();
      const before = await getSettings();
      const merged = await updateSettings(body);
      await audit(db, 'settings.update', 'settings', 'site settings updated', before, merged);
      return NextResponse.json({ ok: true, settings: merged });
    }

    // ---- Products create ----
    if (path === 'admin/products') {
      const body = await request.json();
      const doc = productDoc(body);
      const existing = await db.collection('products').findOne({ sku: doc.sku });
      if (existing) return NextResponse.json({ error: `Product with SKU '${doc.sku}' already exists. Use edit instead.` }, { status: 409 });
      await db.collection('products').insertOne(doc);
      const { _id, search_blob, ...clean } = doc;
      await audit(db, 'product.create', doc.id, `created ${doc.name} (${doc.company})`);
      return NextResponse.json({ ok: true, product: clean });
    }

    // ---- Product bulk ops ----
    if (path === 'admin/products/bulk') {
      const body = await request.json();
      const { action, ids = [], value } = body || {};
      if (!Array.isArray(ids) || ids.length === 0) return NextResponse.json({ error: 'ids[] required' }, { status: 400 });
      const col = db.collection('products');
      if (action === 'delete') {
        const r = await col.deleteMany({ id: { $in: ids } });
        await audit(db, 'product.bulk_delete', ids.join(','), `bulk deleted ${r.deletedCount} products`);
        return NextResponse.json({ ok: true, affected: r.deletedCount });
      }
      if (action === 'availability') {
        const avail = !!value;
        const r = await col.updateMany({ id: { $in: ids } }, { $set: { available: avail, updated_at: new Date() } });
        await audit(db, 'product.bulk_availability', ids.join(','), `set ${r.modifiedCount} products to ${avail ? 'available' : 'unavailable'}`);
        return NextResponse.json({ ok: true, affected: r.modifiedCount });
      }
      if (action === 'firm') {
        if (!FIRMS.includes(value)) return NextResponse.json({ error: 'Invalid firm' }, { status: 400 });
        const r = await col.updateMany({ id: { $in: ids } }, { $set: { firm: value, updated_at: new Date() } });
        await audit(db, 'product.bulk_firm', ids.join(','), `assigned ${r.modifiedCount} products to ${value}`);
        return NextResponse.json({ ok: true, affected: r.modifiedCount });
      }
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }

    // ---- Bulk import with snapshot for undo ----
    if (path === 'admin/import') {
      const form = await request.formData();
      const file = form.get('file');
      const dryRun = form.get('dry_run') === 'true';
      if (!file || typeof file === 'string') return NextResponse.json({ error: 'File is required' }, { status: 400 });
      const buf = Buffer.from(await file.arrayBuffer());
      let rows = [];
      try {
        const wb = XLSX.read(buf, { type: 'buffer' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
      } catch (e) {
        return NextResponse.json({ error: 'Could not parse file. Use CSV or Excel (.xlsx).' }, { status: 400 });
      }
      const report = { total_rows: rows.length, created: 0, updated: 0, skipped: 0, errors: [], created_ids: [], updated_snapshots: [] };
      const col = db.collection('products');
      const BATCH = 200;
      for (let i = 0; i < rows.length; i += BATCH) {
        const chunk = rows.slice(i, i + BATCH);
        const ops = [];
        for (let j = 0; j < chunk.length; j++) {
          const rowNum = i + j + 2;
          const r = chunk[j];
          const name = String(r.name || r.Name || r.product_name || '').trim();
          const company = String(r.company || r.Company || r.brand || '').trim();
          if (!name || !company) { report.skipped++; report.errors.push({ row: rowNum, error: 'Missing name or company' }); continue; }
          const firmRaw = String(r.firm || r.Firm || r.supplied_by || '').trim().toUpperCase();
          const firm = FIRMS.find(f => f.toUpperCase() === firmRaw) || FIRMS[0];
          const avail = String(r.available ?? r.availability ?? 'true').toLowerCase();
          const p = {
            name, company, salt: r.salt || r.composition || r.generic || '', pack: r.pack || r.pack_size || '',
            dosage_form: r.dosage_form || r.form || r.category || '', firm,
            available: !(avail === 'false' || avail === 'no' || avail === '0' || avail === 'unavailable'),
            image_url: r.image_url || r.image || null, hsn_code: r.hsn_code || r.hsn || null,
            barcode: r.barcode || null, manufacturer_code: r.manufacturer_code || r.mfg_code || null, mrp: r.mrp || null,
            sku: r.sku ? String(r.sku).trim() : makeSku(name, company), source: 'import',
          };
          const doc = productDoc(p);
          const existing = await col.findOne({ sku: doc.sku }, { projection: { _id: 0, search_blob: 0 } });
          if (existing) {
            report.updated++;
            report.updated_snapshots.push(existing);
            const { id: _drop, created_at, ...updateFields } = doc;
            if (!dryRun) ops.push({ updateOne: { filter: { sku: doc.sku }, update: { $set: updateFields } } });
          } else {
            report.created++;
            report.created_ids.push(doc.id);
            if (!dryRun) ops.push({ insertOne: { document: doc } });
          }
        }
        if (!dryRun && ops.length) { try { await col.bulkWrite(ops, { ordered: false }); } catch (e) { /* keep going */ } }
      }
      if (!dryRun && (report.created > 0 || report.updated > 0)) {
        await db.collection('import_history').insertOne({
          id: uuidv4(), file_name: file.name || 'upload.csv', total_rows: report.total_rows, created: report.created, updated: report.updated, skipped: report.skipped,
          created_ids: report.created_ids, updated_snapshots: report.updated_snapshots, undone: false, created_at: new Date(),
        });
        await audit(db, 'product.import', file.name || 'upload', `imported ${report.created} new, ${report.updated} updated, ${report.skipped} skipped`);
      }
      const { created_ids, updated_snapshots, ...safeReport } = report;
      return NextResponse.json({ ok: true, dry_run: dryRun, ...safeReport });
    }

    // ---- Undo last import ----
    if (path === 'admin/imports/undo-last') {
      const last = await db.collection('import_history').findOne({ undone: { $ne: true } }, { sort: { created_at: -1 } });
      if (!last) return NextResponse.json({ error: 'No import to undo' }, { status: 404 });
      const col = db.collection('products');
      let restored = 0, removed = 0;
      if (Array.isArray(last.created_ids) && last.created_ids.length) {
        const r = await col.deleteMany({ id: { $in: last.created_ids } });
        removed = r.deletedCount || 0;
      }
      if (Array.isArray(last.updated_snapshots) && last.updated_snapshots.length) {
        for (const snap of last.updated_snapshots) {
          const { id, created_at, ...fields } = snap;
          await col.updateOne({ sku: snap.sku }, { $set: { ...fields, updated_at: new Date() } });
          restored++;
        }
      }
      await db.collection('import_history').updateOne({ id: last.id }, { $set: { undone: true, undone_at: new Date() } });
      await audit(db, 'product.import.undo', last.id, `undo import (${last.file_name}): removed ${removed}, restored ${restored}`);
      return NextResponse.json({ ok: true, removed_created: removed, restored_updated: restored });
    }

    // ---- Retry enquiry notification ----
    if (path.startsWith('admin/enquiries/') && path.endsWith('/retry-notify')) {
      const id = path.split('/')[2];
      const enquiry = await db.collection('enquiries').findOne({ id }, { projection: { _id: 0 } });
      if (!enquiry) return NextResponse.json({ error: 'Enquiry not found' }, { status: 404 });
      const notif = await sendEnquiryNotification(enquiry);
      await db.collection('enquiries').updateOne({ id }, { $set: { notification_status: notif.status, notification_error: notif.error || null, notification_sent_at: notif.sent_at || null, notification_message_id: notif.message_id || null, notification_provider: notif.provider || null } });
      return NextResponse.json({ ok: notif.status === 'sent', ...notif });
    }

    if (path === 'admin/seed/wipe') {
      await db.collection('products').deleteMany({});
      const { SAMPLE_PRODUCTS } = await import('@/lib/seedData');
      const docs = SAMPLE_PRODUCTS.map(p => productDoc(p));
      await db.collection('products').insertMany(docs);
      await audit(db, 'catalog.wipe_seed', 'products', `wiped and re-seeded ${docs.length} products`);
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
      await audit(db, 'product.update', id, `updated ${existing.name}`, existing, update);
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
      const existing = await db.collection('products').findOne({ id }, { projection: { _id: 0 } });
      const r = await db.collection('products').deleteOne({ id });
      if (r.deletedCount) await audit(db, 'product.delete', id, `deleted ${existing?.name || id}`);
      return NextResponse.json({ ok: true, deleted: r.deletedCount });
    }
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('DELETE /api error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
