'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Package, ClipboardList, Upload, LogOut, Plus, Edit3, Trash2, Loader2, CheckCircle2, XCircle, Download, Search, Building2, FileSpreadsheet, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';

const FIRMS = ['PRAKASH DISTRIBUTORS', 'PRAKASH MEDICAL AGENCY', 'NEW PRAKASH MEDICAL AGENCY'];
const DOSAGE = ['Tablet', 'Capsule', 'Syrup', 'Suspension', 'Injection', 'Inhaler', 'Cream', 'Ointment', 'Gel', 'Drops', 'Spray', 'Powder', 'Other'];

export default function AdminDashboard() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState('products');

  useEffect(() => {
    fetch('/api/admin/me').then(r => r.json()).then(d => {
      if (!d.authed) router.replace('/admin/login');
      else setChecking(false);
    }).catch(() => router.replace('/admin/login'));
  }, [router]);

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
  };

  if (checking) return <div className="min-h-screen flex items-center justify-center text-slate-500"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading dashboard…</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold shadow-md">P</div>
            <div className="leading-tight">
              <div className="font-extrabold text-slate-900 tracking-tight text-lg">PRAKASH MEDS</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest">Admin Console</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/"><Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4 mr-1.5" /> Site</Button></Link>
            <Button onClick={logout} variant="outline" size="sm" className="border-rose-300 text-rose-700 hover:bg-rose-50"><LogOut className="w-4 h-4 mr-1.5" /> Logout</Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-6">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-white border border-slate-200">
            <TabsTrigger value="products"><Package className="w-4 h-4 mr-1.5" />Products</TabsTrigger>
            <TabsTrigger value="import"><Upload className="w-4 h-4 mr-1.5" />Bulk Import</TabsTrigger>
            <TabsTrigger value="enquiries"><ClipboardList className="w-4 h-4 mr-1.5" />Enquiries</TabsTrigger>
          </TabsList>
          <TabsContent value="products" className="mt-4"><ProductsTab /></TabsContent>
          <TabsContent value="import" className="mt-4"><ImportTab /></TabsContent>
          <TabsContent value="enquiries" className="mt-4"><EnquiriesTab /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// ---------------- Products Tab ----------------
function ProductsTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams(); if (q) p.set('q', q); p.set('limit', '500');
    const r = await fetch(`/api/admin/products?${p.toString()}`);
    const d = await r.json();
    setItems(d.results || []); setLoading(false);
  }, [q]);

  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);

  const openNew = () => { setEditing(emptyProduct()); setEditOpen(true); };
  const openEdit = (p) => { setEditing({ ...p }); setEditOpen(true); };

  const del = async (p) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    const r = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
    if (r.ok) { toast.success('Deleted'); load(); } else toast.error('Delete failed');
  };

  const toggleAvailable = async (p) => {
    const r = await fetch(`/api/admin/products/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...p, available: !p.available }) });
    if (r.ok) { toast.success(`Marked ${!p.available ? 'Available' : 'Unavailable'}`); load(); }
    else toast.error('Update failed');
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search products by name / company / salt" className="pl-9" />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh</Button>
          <Button onClick={openNew} size="sm" className="bg-teal-600 hover:bg-teal-700"><Plus className="w-4 h-4 mr-1.5" /> Add Product</Button>
        </div>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Product</th>
                <th className="text-left px-4 py-3">Company</th>
                <th className="text-left px-4 py-3">Salt</th>
                <th className="text-left px-4 py-3">Pack</th>
                <th className="text-left px-4 py-3">Firm</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-10 text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading…</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-slate-400">No products</td></tr>
              ) : items.map(p => (
                <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-900">{p.name}</div>
                    <div className="text-[11px] text-slate-400">{p.dosage_form} · SKU: {p.sku}</div>
                  </td>
                  <td className="px-4 py-2.5">{p.company}</td>
                  <td className="px-4 py-2.5 text-slate-600 max-w-[220px] truncate">{p.salt}</td>
                  <td className="px-4 py-2.5">{p.pack}</td>
                  <td className="px-4 py-2.5"><span className="text-[11px] font-medium text-teal-800">{p.firm}</span></td>
                  <td className="px-4 py-2.5">
                    <button onClick={() => toggleAvailable(p)} className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${p.available ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                      {p.available ? <><CheckCircle2 className="w-3 h-3" /> Available</> : <><XCircle className="w-3 h-3" /> Unavailable</>}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(p)}><Edit3 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => del(p)} className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ProductEditDialog open={editOpen} onOpenChange={setEditOpen} product={editing} onSaved={load} />
    </div>
  );
}

function emptyProduct() {
  return { id: null, name: '', company: '', salt: '', pack: '', dosage_form: 'Tablet', firm: FIRMS[0], available: true, image_url: '', hsn_code: '', barcode: '', manufacturer_code: '', mrp: '' };
}

function ProductEditDialog({ open, onOpenChange, product, onSaved }) {
  const [p, setP] = useState(product || emptyProduct());
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (product) setP(product); }, [product]);

  const save = async () => {
    if (!p.name.trim() || !p.company.trim()) { toast.error('Name and Company are required'); return; }
    setSaving(true);
    try {
      const url = p.id ? `/api/admin/products/${p.id}` : '/api/admin/products';
      const method = p.id ? 'PUT' : 'POST';
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Save failed');
      toast.success(p.id ? 'Product updated' : 'Product created');
      onOpenChange(false); onSaved && onSaved();
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{p?.id ? 'Edit Product' : 'Add Product'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Product Name *" className="sm:col-span-2"><Input value={p.name || ''} onChange={e => setP({ ...p, name: e.target.value })} /></Field>
          <Field label="Company *"><Input value={p.company || ''} onChange={e => setP({ ...p, company: e.target.value })} /></Field>
          <Field label="Salt / Composition"><Input value={p.salt || ''} onChange={e => setP({ ...p, salt: e.target.value })} /></Field>
          <Field label="Pack Size"><Input value={p.pack || ''} onChange={e => setP({ ...p, pack: e.target.value })} placeholder="e.g. 10 Tablets" /></Field>
          <Field label="Dosage Form">
            <select value={p.dosage_form || ''} onChange={e => setP({ ...p, dosage_form: e.target.value })} className="w-full text-sm rounded-md border border-slate-200 bg-white px-3 py-2 h-10">
              {DOSAGE.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="Supplied By (Distribution Firm) *" className="sm:col-span-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {FIRMS.map(f => (
                <label key={f} className={`text-xs cursor-pointer rounded-lg border p-2 flex items-center gap-2 ${p.firm === f ? 'border-teal-400 bg-teal-50' : 'border-slate-200'}`}>
                  <input type="radio" checked={p.firm === f} onChange={() => setP({ ...p, firm: f })} className="accent-teal-600" />
                  <Building2 className="w-3.5 h-3.5 text-teal-600" /><span>{f}</span>
                </label>
              ))}
            </div>
          </Field>
          <Field label="Availability">
            <div className="flex items-center gap-3 h-10">
              <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" checked={p.available === true} onChange={() => setP({ ...p, available: true })} className="accent-teal-600" /> Available</label>
              <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" checked={p.available === false} onChange={() => setP({ ...p, available: false })} className="accent-teal-600" /> Unavailable</label>
            </div>
          </Field>
          <Field label="Image URL (optional)"><Input value={p.image_url || ''} onChange={e => setP({ ...p, image_url: e.target.value })} placeholder="https://…" /></Field>
          <details className="sm:col-span-2 mt-1">
            <summary className="text-xs text-slate-500 cursor-pointer">Advanced (ERP-ready fields)</summary>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
              <Field label="SKU (auto if blank)"><Input value={p.sku || ''} onChange={e => setP({ ...p, sku: e.target.value })} /></Field>
              <Field label="HSN Code"><Input value={p.hsn_code || ''} onChange={e => setP({ ...p, hsn_code: e.target.value })} /></Field>
              <Field label="Barcode"><Input value={p.barcode || ''} onChange={e => setP({ ...p, barcode: e.target.value })} /></Field>
              <Field label="Manufacturer Code"><Input value={p.manufacturer_code || ''} onChange={e => setP({ ...p, manufacturer_code: e.target.value })} /></Field>
              <Field label="MRP (not displayed publicly)"><Input value={p.mrp || ''} onChange={e => setP({ ...p, mrp: e.target.value })} /></Field>
            </div>
          </details>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={saving} onClick={save} className="bg-teal-600 hover:bg-teal-700">{saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving…</> : 'Save Product'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Import Tab ----------------
function ImportTab() {
  const [file, setFile] = useState(null);
  const [dryRun, setDryRun] = useState(true);
  const [report, setReport] = useState(null);
  const [running, setRunning] = useState(false);
  const inputRef = useRef(null);

  const submit = async () => {
    if (!file) { toast.error('Choose an Excel/CSV file'); return; }
    setRunning(true); setReport(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('dry_run', String(dryRun));
      const r = await fetch('/api/admin/import', { method: 'POST', body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Import failed');
      setReport(d);
      toast.success(dryRun ? 'Dry run complete' : `Import complete: ${d.created} new, ${d.updated} updated`);
    } catch (e) { toast.error(e.message); } finally { setRunning(false); }
  };

  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 text-slate-900 font-semibold mb-1"><FileSpreadsheet className="w-5 h-5 text-teal-600" /> Bulk Product Import</div>
        <p className="text-sm text-slate-500 mb-4">Upload CSV or Excel (.xlsx). Products are upserted by <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">sku</code> (auto-generated from company+name if not provided). 20,000+ rows supported.</p>

        <label className="block border-2 border-dashed border-slate-200 hover:border-teal-300 rounded-xl p-8 text-center cursor-pointer transition">
          <input ref={inputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={e => setFile(e.target.files?.[0] || null)} />
          <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <div className="text-sm font-medium text-slate-900">{file ? file.name : 'Click to choose file'}</div>
          <div className="text-[11px] text-slate-500 mt-1">CSV or XLSX. Max 25 MB.</div>
        </label>

        <label className="mt-4 flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={dryRun} onChange={e => setDryRun(e.target.checked)} className="accent-teal-600" />
          Dry run (preview only, don’t write to DB)
        </label>

        <div className="mt-4 flex items-center gap-2">
          <Button disabled={running || !file} onClick={submit} className="bg-teal-600 hover:bg-teal-700">
            {running ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing…</> : <><Upload className="w-4 h-4 mr-2" />{dryRun ? 'Run Preview' : 'Import Now'}</>}
          </Button>
          <a href="/api/admin/import/template" className="text-sm text-teal-700 hover:underline flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Download CSV template</a>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="font-semibold text-slate-900 mb-2">Import Result</div>
        {report ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <StatMini label="Rows" value={report.total_rows} />
              <StatMini label="Created" value={report.created} accent />
              <StatMini label="Updated" value={report.updated} />
            </div>
            <div className="text-xs text-slate-500">Mode: <b>{report.dry_run ? 'Dry run (no changes)' : 'Applied to database'}</b></div>
            {report.errors?.length > 0 && (
              <details>
                <summary className="text-sm text-rose-700 cursor-pointer">{report.errors.length} row(s) skipped</summary>
                <div className="mt-2 max-h-40 overflow-auto text-xs text-slate-600 space-y-1">
                  {report.errors.slice(0, 50).map((e, i) => <div key={i}>Row {e.row}: {e.error}</div>)}
                </div>
              </details>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Run an import to see the summary here.</p>
        )}
        <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div className="font-semibold text-slate-700 mb-1">Expected columns</div>
          <div>name, company, salt, pack, dosage_form, firm, available, sku, image_url, hsn_code, barcode, manufacturer_code, mrp</div>
          <div className="mt-2"><b>firm</b> must be one of:</div>
          <ul className="list-disc list-inside">
            {FIRMS.map(f => <li key={f}>{f}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ---------------- Enquiries Tab ----------------
function EnquiriesTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notifyCfg, setNotifyCfg] = useState(null);
  const [retryingId, setRetryingId] = useState(null);

  const load = async () => {
    setLoading(true);
    const [r, r2] = await Promise.all([
      fetch('/api/admin/enquiries'),
      fetch('/api/admin/notify/status'),
    ]);
    const d = await r.json();
    const d2 = await r2.json().catch(() => null);
    setItems(d.results || []);
    setNotifyCfg(d2);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const retry = async (id) => {
    setRetryingId(id);
    try {
      const r = await fetch(`/api/admin/enquiries/${id}/retry-notify`, { method: 'POST' });
      const d = await r.json();
      if (d.status === 'sent') toast.success('Email sent');
      else if (d.status === 'skipped') toast.warning('Skipped: ' + (d.error || 'RESEND_API_KEY not set'));
      else toast.error('Failed: ' + (d.error || 'Unknown error'));
      load();
    } catch (e) { toast.error(e.message); } finally { setRetryingId(null); }
  };

  return (
    <div>
      {notifyCfg && (
        <div className={`mb-3 rounded-xl border p-3 text-sm flex items-start gap-3 ${notifyCfg.configured ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
          <div className={`w-2 h-2 rounded-full mt-1.5 ${notifyCfg.configured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          <div className="flex-1">
            {notifyCfg.configured ? (
              <>
                <b>Email notifications: LIVE</b> · via Resend · sending to <b>{notifyCfg.to}</b>
              </>
            ) : (
              <>
                <b>Email notifications: DISABLED</b> · Add <code className="bg-white/60 px-1 rounded">RESEND_API_KEY</code> to <code className="bg-white/60 px-1 rounded">.env</code> and restart. Enquiries are still saved here and can be retried after activation.
              </>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-3">
        <div className="text-sm text-slate-500">{loading ? 'Loading…' : `${items.length} enquiries`}</div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh</Button>
          <a href="/api/admin/enquiries/export"><Button size="sm" className="bg-teal-600 hover:bg-teal-700"><Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV</Button></a>
        </div>
      </div>
      <div className="space-y-3">
        {items.length === 0 && !loading && (<div className="text-center py-16 text-slate-400 bg-white border border-dashed rounded-xl">No enquiries yet</div>)}
        {items.map(e => (
          <div key={e.id} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <div className="font-semibold text-slate-900">{e.name} · <span className="text-teal-700">{e.store_name}</span></div>
                <div className="text-xs text-slate-500 mt-0.5">{e.mobile} · {e.city} {e.gst ? `· GST: ${e.gst}` : ''}</div>
                {e.remarks && <div className="text-xs text-slate-500 mt-1 italic">“{e.remarks}”</div>}
              </div>
              <div className="flex items-center gap-2">
                <NotifyBadge status={e.notification_status} err={e.notification_error} />
                {(e.notification_status !== 'sent') && (
                  <Button size="sm" variant="outline" disabled={retryingId === e.id} onClick={() => retry(e.id)} className="border-teal-300 text-teal-700 hover:bg-teal-50">
                    {retryingId === e.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    <span className="ml-1.5">{e.notification_status === 'sent' ? 'Resend' : 'Notify'}</span>
                  </Button>
                )}
                <div className="text-[11px] text-slate-400 w-full sm:w-auto text-right">{new Date(e.created_at).toLocaleString()}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {(e.items || []).map((it, idx) => (
                <div key={idx} className="text-xs bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                  <div className="font-medium text-slate-900">{it.name} ×{it.qty}</div>
                  <div className="text-slate-500">{it.company} · {it.pack}</div>
                  {it.firm && <div className="text-teal-700 text-[10px] mt-0.5">{it.firm}</div>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotifyBadge({ status, err }) {
  const map = {
    sent:    { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Email sent' },
    pending: { cls: 'bg-slate-50 text-slate-700 border-slate-200',       label: 'Pending…' },
    skipped: { cls: 'bg-amber-50 text-amber-800 border-amber-200',       label: 'Not configured' },
    failed:  { cls: 'bg-rose-50 text-rose-700 border-rose-200',          label: 'Failed' },
  };
  const s = map[status] || map.pending;
  return (
    <span title={err || ''} className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${s.cls}`}>{s.label}</span>
  );
}

function Field({ label, children, className = '' }) {
  return (<label className={`text-sm ${className}`}><div className="text-xs font-medium text-slate-600 mb-1">{label}</div>{children}</label>);
}
function StatMini({ label, value, accent }) {
  return (
    <div className={`rounded-lg border p-3 ${accent ? 'bg-teal-50 border-teal-200' : 'bg-slate-50 border-slate-200'}`}>
      <div className={`text-xl font-extrabold ${accent ? 'text-teal-700' : 'text-slate-900'}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div>
    </div>
  );
}
