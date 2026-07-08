'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Package, ClipboardList, Upload, LogOut, Plus, Edit3, Trash2, Loader2, CheckCircle2, XCircle, Download, Search, Building2, FileSpreadsheet, ArrowLeft, RefreshCw, Settings2, History, ShieldAlert, AlertTriangle, Undo2, Save, Copy, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';

const FIRMS = ['PRAKASH DISTRIBUTORS', 'PRAKASH MEDICAL AGENCY', 'NEW PRAKASH MEDICAL AGENCY'];
const DOSAGE = ['Tablet', 'Capsule', 'Syrup', 'Suspension', 'Injection', 'Inhaler', 'Cream', 'Ointment', 'Gel', 'Drops', 'Spray', 'Powder', 'Other'];
const ICON_CHOICES = ['ShieldCheck', 'Layers', 'Building2', 'Truck', 'Sparkles', 'TrendingUp', 'Award', 'HeartHandshake', 'Star', 'Zap'];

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

  const logout = async () => { await fetch('/api/admin/logout', { method: 'POST' }); router.replace('/admin/login'); };

  if (checking) return <div className="min-h-screen flex items-center justify-center text-slate-500"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading dashboard…</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold shadow-md">P</div>
            <div className="leading-tight"><div className="font-extrabold text-slate-900 tracking-tight text-lg">PRAKASH MEDS</div><div className="text-[10px] text-slate-500 uppercase tracking-widest">Admin Console</div></div>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/"><Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4 mr-1.5" /> Site</Button></Link>
            <Button onClick={logout} variant="outline" size="sm" className="border-rose-300 text-rose-700 hover:bg-rose-50"><LogOut className="w-4 h-4 mr-1.5" /> Logout</Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-6">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-white border border-slate-200 flex flex-wrap h-auto">
            <TabsTrigger value="products"><Package className="w-4 h-4 mr-1.5" />Products</TabsTrigger>
            <TabsTrigger value="import"><Upload className="w-4 h-4 mr-1.5" />Bulk Import</TabsTrigger>
            <TabsTrigger value="history"><History className="w-4 h-4 mr-1.5" />Import History</TabsTrigger>
            <TabsTrigger value="enquiries"><ClipboardList className="w-4 h-4 mr-1.5" />Enquiries</TabsTrigger>
            <TabsTrigger value="settings"><Settings2 className="w-4 h-4 mr-1.5" />Site Settings</TabsTrigger>
            <TabsTrigger value="audit"><ShieldAlert className="w-4 h-4 mr-1.5" />Audit Log</TabsTrigger>
          </TabsList>
          <TabsContent value="products" className="mt-4"><ProductsTab /></TabsContent>
          <TabsContent value="import" className="mt-4"><ImportTab /></TabsContent>
          <TabsContent value="history" className="mt-4"><ImportHistoryTab /></TabsContent>
          <TabsContent value="enquiries" className="mt-4"><EnquiriesTab /></TabsContent>
          <TabsContent value="settings" className="mt-4"><SettingsTab /></TabsContent>
          <TabsContent value="audit" className="mt-4"><AuditTab /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// ============ Products Tab (with bulk + pagination + duplicates) ============
function ProductsTab() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [dupes, setDupes] = useState([]);
  const [showDupes, setShowDupes] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams(); if (q) p.set('q', q); p.set('limit', String(limit)); p.set('page', String(page));
    const r = await fetch(`/api/admin/products?${p.toString()}`);
    const d = await r.json();
    setItems(d.results || []); setTotal(d.total || 0); setLoading(false);
  }, [q, page, limit]);

  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
  useEffect(() => { fetch('/api/admin/products/duplicates').then(r => r.json()).then(d => setDupes(d.results || [])).catch(() => {}); }, []);

  const openNew = () => { setEditing(emptyProduct()); setEditOpen(true); };
  const openEdit = (p) => { setEditing({ ...p }); setEditOpen(true); };

  const toggleSel = (id) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setSelected(prev => prev.size === items.length ? new Set() : new Set(items.map(p => p.id)));

  const bulk = async (action, value) => {
    const ids = Array.from(selected);
    if (!ids.length) return;
    if (action === 'delete' && !confirm(`Delete ${ids.length} product(s)? This cannot be undone.`)) return;
    const r = await fetch('/api/admin/products/bulk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ids, value }) });
    const d = await r.json();
    if (r.ok) { toast.success(`Bulk ${action}: ${d.affected} affected`); setSelected(new Set()); load(); }
    else toast.error(d.error || 'Bulk failed');
  };

  const del = async (p) => { if (!confirm(`Delete "${p.name}"?`)) return; const r = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' }); if (r.ok) { toast.success('Deleted'); load(); } else toast.error('Delete failed'); };
  const toggleAvailable = async (p) => { const r = await fetch(`/api/admin/products/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...p, available: !p.available }) }); if (r.ok) { toast.success(`Marked ${!p.available ? 'Available' : 'Unavailable'}`); load(); } else toast.error('Update failed'); };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      {dupes.length > 0 && (
        <div className="mb-3 rounded-xl border bg-amber-50 border-amber-200 text-amber-900 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm"><AlertTriangle className="w-4 h-4" /> <b>{dupes.length}</b> possible duplicate group(s) detected (same name + company).</div>
          <Button size="sm" variant="outline" className="border-amber-300 text-amber-900" onClick={() => setShowDupes(v => !v)}>{showDupes ? 'Hide' : 'Review'}</Button>
        </div>
      )}
      {showDupes && dupes.length > 0 && (
        <div className="mb-3 bg-white border border-slate-200 rounded-xl p-3 max-h-64 overflow-auto text-sm">
          {dupes.map((g, i) => (
            <div key={i} className="py-1.5 border-b border-slate-100 flex items-center justify-between">
              <div><b>{g.name}</b> · <span className="text-slate-500">{g.company}</span> — <span className="text-rose-700">×{g.count}</span></div>
              <div className="text-[11px] text-slate-400 font-mono">{g.ids.slice(0, 3).join(', ')}{g.ids.length > 3 ? '…' : ''}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
        <div className="relative flex-1 max-w-md min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search products by name / company / salt" className="pl-9" />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh</Button>
          <Button onClick={openNew} size="sm" className="bg-teal-600 hover:bg-teal-700"><Plus className="w-4 h-4 mr-1.5" /> Add Product</Button>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="mb-3 p-2 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 flex items-center justify-between flex-wrap gap-2">
          <div className="text-sm"><b>{selected.size}</b> selected</div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button size="sm" variant="outline" className="border-teal-300" onClick={() => bulk('availability', true)}><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mark Available</Button>
            <Button size="sm" variant="outline" className="border-teal-300" onClick={() => bulk('availability', false)}><XCircle className="w-3.5 h-3.5 mr-1" /> Mark Unavailable</Button>
            <select onChange={e => { if (e.target.value) { bulk('firm', e.target.value); e.target.value = ''; } }} className="text-sm rounded-lg border border-teal-300 bg-white px-2 py-1.5">
              <option value="">Assign firm…</option>
              {FIRMS.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <Button size="sm" variant="outline" className="border-rose-300 text-rose-700" onClick={() => bulk('delete')}><Trash2 className="w-3.5 h-3.5 mr-1" /> Delete</Button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="text-left px-3 py-3 w-8"><input type="checkbox" checked={items.length > 0 && selected.size === items.length} onChange={toggleAll} className="accent-teal-600" /></th>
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
              {loading ? (<tr><td colSpan={8} className="text-center py-10 text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading…</td></tr>)
              : items.length === 0 ? (<tr><td colSpan={8} className="text-center py-10 text-slate-400">No products</td></tr>)
              : items.map(p => (
                <tr key={p.id} className={`border-t border-slate-100 hover:bg-slate-50/60 ${selected.has(p.id) ? 'bg-teal-50/50' : ''}`}>
                  <td className="px-3 py-2.5"><input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleSel(p.id)} className="accent-teal-600" /></td>
                  <td className="px-4 py-2.5"><div className="font-medium text-slate-900">{p.name}</div><div className="text-[11px] text-slate-400">{p.dosage_form} · SKU: {p.sku}</div></td>
                  <td className="px-4 py-2.5">{p.company}</td>
                  <td className="px-4 py-2.5 text-slate-600 max-w-[220px] truncate">{p.salt}</td>
                  <td className="px-4 py-2.5">{p.pack}</td>
                  <td className="px-4 py-2.5"><span className="text-[11px] font-medium text-teal-800">{p.firm}</span></td>
                  <td className="px-4 py-2.5"><button onClick={() => toggleAvailable(p)} className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${p.available ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>{p.available ? <><CheckCircle2 className="w-3 h-3" /> Available</> : <><XCircle className="w-3 h-3" /> Unavailable</>}</button></td>
                  <td className="px-4 py-2.5 text-right">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(p)}><Edit3 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => del(p)} className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm">
          <div className="text-slate-500">{total} total · page {page} of {totalPages}</div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="w-3.5 h-3.5" /></Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="w-3.5 h-3.5" /></Button>
          </div>
        </div>
      </div>

      <ProductEditDialog open={editOpen} onOpenChange={setEditOpen} product={editing} onSaved={load} />
    </div>
  );
}

function emptyProduct() { return { id: null, name: '', company: '', salt: '', pack: '', dosage_form: 'Tablet', firm: FIRMS[0], available: true, image_url: '', hsn_code: '', barcode: '', manufacturer_code: '', mrp: '' }; }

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
          <Field label="Dosage Form"><select value={p.dosage_form || ''} onChange={e => setP({ ...p, dosage_form: e.target.value })} className="w-full text-sm rounded-md border border-slate-200 bg-white px-3 py-2 h-10">{DOSAGE.map(d => <option key={d} value={d}>{d}</option>)}</select></Field>
          <Field label="Supplied By (Firm) *" className="sm:col-span-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {FIRMS.map(f => (
                <label key={f} className={`text-xs cursor-pointer rounded-lg border p-2 flex items-center gap-2 ${p.firm === f ? 'border-teal-400 bg-teal-50' : 'border-slate-200'}`}>
                  <input type="radio" checked={p.firm === f} onChange={() => setP({ ...p, firm: f })} className="accent-teal-600" />
                  <Building2 className="w-3.5 h-3.5 text-teal-600" /><span>{f}</span>
                </label>
              ))}
            </div>
          </Field>
          <Field label="Availability"><div className="flex items-center gap-3 h-10"><label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" checked={p.available === true} onChange={() => setP({ ...p, available: true })} className="accent-teal-600" /> Available</label><label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" checked={p.available === false} onChange={() => setP({ ...p, available: false })} className="accent-teal-600" /> Unavailable</label></div></Field>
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

// ============ Import Tab ============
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
      const fd = new FormData(); fd.append('file', file); fd.append('dry_run', String(dryRun));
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
        <label className="mt-4 flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={dryRun} onChange={e => setDryRun(e.target.checked)} className="accent-teal-600" /> Dry run (preview only, don't write to DB)</label>
        <div className="mt-4 flex items-center gap-2 flex-wrap">
          <Button disabled={running || !file} onClick={submit} className="bg-teal-600 hover:bg-teal-700">{running ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing…</> : <><Upload className="w-4 h-4 mr-2" />{dryRun ? 'Run Preview' : 'Import Now'}</>}</Button>
          <a href="/api/admin/import/template" className="text-sm text-teal-700 hover:underline flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Download CSV template</a>
        </div>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="font-semibold text-slate-900 mb-2">Import Result</div>
        {report ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3"><StatMini label="Rows" value={report.total_rows} /><StatMini label="Created" value={report.created} accent /><StatMini label="Updated" value={report.updated} /></div>
            <div className="text-xs text-slate-500">Mode: <b>{report.dry_run ? 'Dry run (no changes)' : 'Applied to database'}</b></div>
            {report.errors?.length > 0 && (
              <details><summary className="text-sm text-rose-700 cursor-pointer">{report.errors.length} row(s) skipped</summary><div className="mt-2 max-h-40 overflow-auto text-xs text-slate-600 space-y-1">{report.errors.slice(0, 50).map((e, i) => <div key={i}>Row {e.row}: {e.error}</div>)}</div></details>
            )}
          </div>
        ) : (<p className="text-sm text-slate-500">Run an import to see the summary here.</p>)}
        <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div className="font-semibold text-slate-700 mb-1">Expected columns</div>
          <div>name, company, salt, pack, dosage_form, firm, available, sku, image_url, hsn_code, barcode, manufacturer_code, mrp</div>
          <div className="mt-2"><b>firm</b> must be one of:</div>
          <ul className="list-disc list-inside">{FIRMS.map(f => <li key={f}>{f}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}

// ============ Import History Tab (with undo) ============
function ImportHistoryTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [undoing, setUndoing] = useState(false);
  const load = async () => { setLoading(true); const r = await fetch('/api/admin/imports'); const d = await r.json(); setItems(d.results || []); setLoading(false); };
  useEffect(() => { load(); }, []);
  const undoLast = async () => {
    if (!confirm('Undo the last import? Newly created products will be deleted and updated products will be restored to their previous state.')) return;
    setUndoing(true);
    try {
      const r = await fetch('/api/admin/imports/undo-last', { method: 'POST' });
      const d = await r.json();
      if (r.ok) toast.success(`Undone: removed ${d.removed_created}, restored ${d.restored_updated}`); else toast.error(d.error || 'Undo failed');
      load();
    } catch (e) { toast.error(e.message); } finally { setUndoing(false); }
  };
  const undoable = items.find(x => !x.undone);
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="text-sm text-slate-500">{loading ? 'Loading…' : `${items.length} import(s)`}</div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh</Button>
          <Button disabled={!undoable || undoing} onClick={undoLast} size="sm" className="bg-rose-600 hover:bg-rose-700">{undoing ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Undoing…</> : <><Undo2 className="w-3.5 h-3.5 mr-1.5" /> Undo Last Import</>}</Button>
        </div>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600"><tr><th className="text-left px-4 py-3">When</th><th className="text-left px-4 py-3">File</th><th className="text-right px-4 py-3">Rows</th><th className="text-right px-4 py-3">Created</th><th className="text-right px-4 py-3">Updated</th><th className="text-right px-4 py-3">Skipped</th><th className="text-left px-4 py-3">Status</th></tr></thead>
          <tbody>
            {items.length === 0 && !loading && (<tr><td colSpan={7} className="text-center py-8 text-slate-400">No imports yet</td></tr>)}
            {items.map(i => (
              <tr key={i.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5 text-xs text-slate-500">{new Date(i.created_at).toLocaleString()}</td>
                <td className="px-4 py-2.5 font-medium">{i.file_name}</td>
                <td className="px-4 py-2.5 text-right">{i.total_rows}</td>
                <td className="px-4 py-2.5 text-right text-emerald-700">{i.created}</td>
                <td className="px-4 py-2.5 text-right">{i.updated}</td>
                <td className="px-4 py-2.5 text-right text-slate-500">{i.skipped}</td>
                <td className="px-4 py-2.5">{i.undone ? <span className="text-[11px] text-rose-700 font-medium">Undone</span> : <span className="text-[11px] text-emerald-700 font-medium">Applied</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============ Enquiries Tab ============
function EnquiriesTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notifyCfg, setNotifyCfg] = useState(null);
  const [retryingId, setRetryingId] = useState(null);
  const load = async () => {
    setLoading(true);
    const [r, r2] = await Promise.all([fetch('/api/admin/enquiries'), fetch('/api/admin/notify/status')]);
    const d = await r.json(); const d2 = await r2.json().catch(() => null);
    setItems(d.results || []); setNotifyCfg(d2); setLoading(false);
  };
  useEffect(() => { load(); }, []);
  const retry = async (id) => {
    setRetryingId(id);
    try {
      const r = await fetch(`/api/admin/enquiries/${id}/retry-notify`, { method: 'POST' });
      const d = await r.json();
      if (d.status === 'sent') toast.success('Email sent'); else if (d.status === 'skipped') toast.warning('Skipped: ' + (d.error || 'RESEND_API_KEY not set')); else toast.error('Failed: ' + (d.error || 'Unknown error'));
      load();
    } catch (e) { toast.error(e.message); } finally { setRetryingId(null); }
  };
  return (
    <div>
      {notifyCfg && (
        <div className={`mb-3 rounded-xl border p-3 text-sm flex items-start gap-3 ${notifyCfg.configured ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
          <div className={`w-2 h-2 rounded-full mt-1.5 ${notifyCfg.configured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          <div className="flex-1">{notifyCfg.configured ? (<><b>Email notifications: LIVE</b> · via Resend · sending to <b>{notifyCfg.to}</b></>) : (<><b>Email notifications: DISABLED</b> · Add <code className="bg-white/60 px-1 rounded">RESEND_API_KEY</code> to <code className="bg-white/60 px-1 rounded">.env</code> and restart.</>)}</div>
        </div>
      )}
      <div className="flex items-center justify-between mb-3">
        <div className="text-sm text-slate-500">{loading ? 'Loading…' : `${items.length} enquiries`}</div>
        <div className="flex items-center gap-2"><Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh</Button><a href="/api/admin/enquiries/export"><Button size="sm" className="bg-teal-600 hover:bg-teal-700"><Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV</Button></a></div>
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
                {(e.notification_status !== 'sent') && (<Button size="sm" variant="outline" disabled={retryingId === e.id} onClick={() => retry(e.id)} className="border-teal-300 text-teal-700 hover:bg-teal-50">{retryingId === e.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}<span className="ml-1.5">Notify</span></Button>)}
                <div className="text-[11px] text-slate-400 w-full sm:w-auto text-right">{new Date(e.created_at).toLocaleString()}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {(e.items || []).map((it, idx) => (<div key={idx} className="text-xs bg-slate-50 rounded-lg px-3 py-2 border border-slate-100"><div className="font-medium text-slate-900">{it.name} ×{it.qty}</div><div className="text-slate-500">{it.company} · {it.pack}</div>{it.firm && <div className="text-teal-700 text-[10px] mt-0.5">{it.firm}</div>}</div>))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotifyBadge({ status, err }) {
  const map = { sent: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Email sent' }, pending: { cls: 'bg-slate-50 text-slate-700 border-slate-200', label: 'Pending…' }, skipped: { cls: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Not configured' }, failed: { cls: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Failed' } };
  const s = map[status] || map.pending;
  return (<span title={err || ''} className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${s.cls}`}>{s.label}</span>);
}

// ============ Settings Tab (the big one) ============
function SettingsTab() {
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { fetch('/api/admin/settings').then(r => r.json()).then(setS); }, []);
  if (!s) return <div className="text-slate-500 flex items-center py-10"><Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading settings…</div>;
  const save = async (patch) => {
    setSaving(true);
    try {
      const r = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch || s) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Save failed');
      setS(d.settings); toast.success('Settings saved · Site updated live');
    } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };
  const set = (path, val) => {
    setS(prev => {
      const clone = JSON.parse(JSON.stringify(prev));
      const parts = path.split('.'); let cur = clone;
      for (let i = 0; i < parts.length - 1; i++) { if (cur[parts[i]] == null) cur[parts[i]] = {}; cur = cur[parts[i]]; }
      cur[parts[parts.length - 1]] = val;
      return clone;
    });
  };
  const SaveBtn = () => (<Button disabled={saving} onClick={() => save(s)} className="bg-teal-600 hover:bg-teal-700">{saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving…</> : <><Save className="w-4 h-4 mr-2" /> Save All Changes</>}</Button>);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between sticky top-16 z-10 bg-slate-50 py-2">
        <div className="text-slate-500 text-sm">Any change here reflects on the site immediately after saving.</div>
        <SaveBtn />
      </div>

      <Section title="Branding">
        <Grid2>
          <Field label="Website Name"><Input value={s.brand.name} onChange={e => set('brand.name', e.target.value)} /></Field>
          <Field label="Tagline (under logo)"><Input value={s.brand.tagline} onChange={e => set('brand.tagline', e.target.value)} /></Field>
          <Field label="Logo URL"><Input value={s.brand.logo_url} onChange={e => set('brand.logo_url', e.target.value)} placeholder="https://…" /></Field>
          <Field label="Favicon URL"><Input value={s.brand.favicon_url} onChange={e => set('brand.favicon_url', e.target.value)} placeholder="https://…" /></Field>
        </Grid2>
      </Section>

      <Section title="Hero Section">
        <Grid2>
          <Field label="Hero Badge Text" className="sm:col-span-2"><Input value={s.hero.badge_text} onChange={e => set('hero.badge_text', e.target.value)} /></Field>
          <Field label="Hero Title *"><Input value={s.hero.title} onChange={e => set('hero.title', e.target.value)} /></Field>
          <Field label="Hero Background Image URL"><Input value={s.hero.background_image_url} onChange={e => set('hero.background_image_url', e.target.value)} placeholder="Optional" /></Field>
          <Field label="Hero Subtitle" className="sm:col-span-2"><Textarea rows={2} value={s.hero.subtitle} onChange={e => set('hero.subtitle', e.target.value)} /></Field>
        </Grid2>
      </Section>

      <Section title="Announcement Banner">
        <label className="flex items-center gap-2 mb-3 text-sm"><input type="checkbox" checked={s.announcement.enabled} onChange={e => set('announcement.enabled', e.target.checked)} className="accent-teal-600" /> Show announcement bar at top of site</label>
        <Grid2>
          <Field label="Text" className="sm:col-span-2"><Input value={s.announcement.text} onChange={e => set('announcement.text', e.target.value)} placeholder="e.g. Free delivery in Indore for orders above ₹5000" /></Field>
          <Field label="CTA Button Text"><Input value={s.announcement.cta_text} onChange={e => set('announcement.cta_text', e.target.value)} /></Field>
          <Field label="CTA Link URL"><Input value={s.announcement.cta_href} onChange={e => set('announcement.cta_href', e.target.value)} placeholder="/contact" /></Field>
        </Grid2>
      </Section>

      <Section title="Trust Badges (5 shown on homepage)">
        <ArrayEditor items={s.trust_badges} onChange={(arr) => set('trust_badges', arr)} newItem={() => ({ icon: 'ShieldCheck', label: 'New badge' })} render={(item, upd) => (
          <>
            <select value={item.icon} onChange={e => upd({ ...item, icon: e.target.value })} className="text-sm rounded border border-slate-200 bg-white px-2 py-1.5">{ICON_CHOICES.map(i => <option key={i} value={i}>{i}</option>)}</select>
            <Input value={item.label} onChange={e => upd({ ...item, label: e.target.value })} className="flex-1" />
          </>
        )} />
      </Section>

      <Section title="Quick Navigation Cards">
        <ArrayEditor items={s.quick_links} onChange={(arr) => set('quick_links', arr)} newItem={() => ({ icon: 'Sparkles', label: '', hint: '', href: '/' })} render={(item, upd) => (
          <>
            <select value={item.icon} onChange={e => upd({ ...item, icon: e.target.value })} className="text-sm rounded border border-slate-200 bg-white px-2 py-1.5">{ICON_CHOICES.map(i => <option key={i} value={i}>{i}</option>)}</select>
            <Input placeholder="Label" value={item.label} onChange={e => upd({ ...item, label: e.target.value })} className="flex-1 min-w-[120px]" />
            <Input placeholder="Hint" value={item.hint} onChange={e => upd({ ...item, hint: e.target.value })} className="flex-1 min-w-[120px]" />
            <Input placeholder="/href" value={item.href} onChange={e => upd({ ...item, href: e.target.value })} className="w-32" />
          </>
        )} />
      </Section>

      <Section title="Contact Information">
        <Grid2>
          <Field label="Phone Number"><Input value={s.contact.phone} onChange={e => set('contact.phone', e.target.value)} placeholder="+91 …" /></Field>
          <Field label="WhatsApp Number"><Input value={s.contact.whatsapp} onChange={e => set('contact.whatsapp', e.target.value)} placeholder="+91 …" /></Field>
          <Field label="Email"><Input value={s.contact.email} onChange={e => set('contact.email', e.target.value)} /></Field>
          <Field label="Business Hours"><Input value={s.contact.hours} onChange={e => set('contact.hours', e.target.value)} /></Field>
          <Field label="Office Address" className="sm:col-span-2"><Textarea rows={2} value={s.contact.address} onChange={e => set('contact.address', e.target.value)} /></Field>
          <Field label="Google Maps Embed URL" className="sm:col-span-2"><Input value={s.contact.maps_embed_url} onChange={e => set('contact.maps_embed_url', e.target.value)} placeholder="https://www.google.com/maps?q=…&output=embed" /></Field>
        </Grid2>
      </Section>

      <Section title="Social Media Links">
        <Grid2>
          <Field label="Facebook URL"><Input value={s.social.facebook} onChange={e => set('social.facebook', e.target.value)} /></Field>
          <Field label="Instagram URL"><Input value={s.social.instagram} onChange={e => set('social.instagram', e.target.value)} /></Field>
          <Field label="Twitter / X URL"><Input value={s.social.twitter} onChange={e => set('social.twitter', e.target.value)} /></Field>
          <Field label="LinkedIn URL"><Input value={s.social.linkedin} onChange={e => set('social.linkedin', e.target.value)} /></Field>
          <Field label="YouTube URL" className="sm:col-span-2"><Input value={s.social.youtube} onChange={e => set('social.youtube', e.target.value)} /></Field>
        </Grid2>
      </Section>

      <Section title="Footer">
        <Grid2>
          <Field label="Footer Description" className="sm:col-span-2"><Textarea rows={2} value={s.footer_text} onChange={e => set('footer_text', e.target.value)} /></Field>
          <Field label="Copyright Text (leave blank for default)" className="sm:col-span-2"><Input value={s.copyright_text} onChange={e => set('copyright_text', e.target.value)} placeholder="© 2026 PRAKASH MEDS · B2B Only" /></Field>
        </Grid2>
      </Section>

      <Section title="SEO Manager">
        <Grid2>
          <Field label="Meta Title" className="sm:col-span-2"><Input value={s.seo.meta_title} onChange={e => set('seo.meta_title', e.target.value)} /></Field>
          <Field label="Meta Description" className="sm:col-span-2"><Textarea rows={2} value={s.seo.meta_description} onChange={e => set('seo.meta_description', e.target.value)} /></Field>
          <Field label="Meta Keywords (comma-separated)" className="sm:col-span-2"><Input value={s.seo.meta_keywords} onChange={e => set('seo.meta_keywords', e.target.value)} /></Field>
          <Field label="Open Graph Image URL"><Input value={s.seo.og_image_url} onChange={e => set('seo.og_image_url', e.target.value)} /></Field>
          <Field label="Canonical Base URL"><Input value={s.seo.canonical_base} onChange={e => set('seo.canonical_base', e.target.value)} placeholder="https://prakashmeds.com" /></Field>
          <Field label="Google Site Verification"><Input value={s.seo.google_verification} onChange={e => set('seo.google_verification', e.target.value)} placeholder="google-site-verification token" /></Field>
          <Field label="Google Analytics ID"><Input value={s.seo.google_analytics_id} onChange={e => set('seo.google_analytics_id', e.target.value)} placeholder="G-XXXXXXX" /></Field>
          <Field label="Google Search Console Token"><Input value={s.seo.google_search_console} onChange={e => set('seo.google_search_console', e.target.value)} /></Field>
          <Field label="Facebook Pixel ID (optional)"><Input value={s.seo.facebook_pixel_id} onChange={e => set('seo.facebook_pixel_id', e.target.value)} /></Field>
        </Grid2>
        <div className="mt-3 text-xs text-slate-500">
          <b>Auto-generated for you:</b> <a href="/sitemap.xml" target="_blank" className="text-teal-700 hover:underline">/sitemap.xml</a> · <a href="/robots.txt" target="_blank" className="text-teal-700 hover:underline">/robots.txt</a> · JSON-LD structured data on company & salt pages · OG/Twitter meta on every page.
        </div>
      </Section>

      <Section title="About Us">
        <Textarea rows={5} value={s.about} onChange={e => set('about', e.target.value)} />
      </Section>

      <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 py-3 flex justify-end"><SaveBtn /></div>
    </div>
  );
}

// ============ Audit Tab ============
function AuditTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch('/api/admin/audit-logs').then(r => r.json()).then(d => { setItems(d.results || []); setLoading(false); }); }, []);
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-600"><tr><th className="text-left px-4 py-3">When</th><th className="text-left px-4 py-3">Action</th><th className="text-left px-4 py-3">Target</th><th className="text-left px-4 py-3">Summary</th><th className="text-left px-4 py-3">IP</th></tr></thead>
        <tbody>
          {loading && (<tr><td colSpan={5} className="text-center py-8 text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Loading…</td></tr>)}
          {!loading && items.length === 0 && (<tr><td colSpan={5} className="text-center py-8 text-slate-400">No audit events yet</td></tr>)}
          {items.map(a => (
            <tr key={a.id} className="border-t border-slate-100">
              <td className="px-4 py-2.5 text-xs text-slate-500">{new Date(a.created_at).toLocaleString()}</td>
              <td className="px-4 py-2.5"><span className="text-[11px] font-mono bg-slate-100 px-1.5 py-0.5 rounded">{a.action}</span></td>
              <td className="px-4 py-2.5 text-xs text-slate-600 max-w-[220px] truncate">{a.target}</td>
              <td className="px-4 py-2.5">{a.summary}</td>
              <td className="px-4 py-2.5 text-xs text-slate-500 font-mono">{a.ip}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ============ small helpers ============
function Section({ title, children }) { return (<div className="bg-white border border-slate-200 rounded-xl p-5"><div className="font-semibold text-slate-900 mb-3">{title}</div>{children}</div>); }
function Grid2({ children }) { return (<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{children}</div>); }
function Field({ label, children, className = '' }) { return (<label className={`text-sm ${className}`}><div className="text-xs font-medium text-slate-600 mb-1">{label}</div>{children}</label>); }
function StatMini({ label, value, accent }) { return (<div className={`rounded-lg border p-3 ${accent ? 'bg-teal-50 border-teal-200' : 'bg-slate-50 border-slate-200'}`}><div className={`text-xl font-extrabold ${accent ? 'text-teal-700' : 'text-slate-900'}`}>{value}</div><div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div></div>); }
function ArrayEditor({ items = [], onChange, newItem, render }) {
  const upd = (idx, next) => onChange(items.map((it, i) => i === idx ? next : it));
  const rm = (idx) => onChange(items.filter((_, i) => i !== idx));
  const add = () => onChange([...items, newItem()]);
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2 flex-wrap p-2 rounded-lg border border-slate-200 bg-slate-50/60">
          {render(it, (next) => upd(i, next))}
          <Button size="sm" variant="ghost" onClick={() => rm(i)} className="text-rose-600 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></Button>
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={add}><Plus className="w-3.5 h-3.5 mr-1" /> Add</Button>
    </div>
  );
}
