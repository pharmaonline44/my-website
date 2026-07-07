'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Search, ShieldCheck, Truck, Building2, Layers, Sparkles, TrendingUp, ShoppingCart, X, Send, Loader2, Phone, Mail, MapPin, Plus, Minus, Trash2, SlidersHorizontal, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import { ProductCard } from '@/components/product-card';

const TRUST = [
  { icon: ShieldCheck, label: '35+ Years of Trust' },
  { icon: Layers, label: 'Thousands of Products' },
  { icon: Building2, label: 'Three Distribution Firms' },
  { icon: Truck, label: 'Nationwide Reach' },
  { icon: Sparkles, label: 'Trusted by Pharmacies' },
];

const QUICK_LINKS = [
  { icon: Building2, label: 'Browse Companies', hint: 'Abbott, Torrent, Mankind…', href: '/companies' },
  { icon: Layers, label: 'Browse Salts', hint: 'Paracetamol, Cefixime…', href: '/salts' },
  { icon: Sparkles, label: 'New Arrivals', hint: 'Latest additions', href: '#results' },
  { icon: TrendingUp, label: 'Fast Moving', hint: 'Top pharmacy picks', href: '#results' },
];

function useDebounced(value, delay = 180) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}

function App() {
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 180);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalMatching, setTotalMatching] = useState(0);
  const [stats, setStats] = useState(null);
  const [facets, setFacets] = useState({ companies: [], salts: [], dosage_forms: [], firms: [] });
  const [filters, setFilters] = useState({ company: '', salt: '', dosage_form: '', firm: '', availability: '', sort: 'relevance' });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', store_name: '', mobile: '', city: '', gst: '', remarks: '' });
  const searchRef = useRef(null);

  useEffect(() => {
    fetch('/api/stats').then(r => r.json()).then(setStats).catch(() => {});
    fetch('/api/facets').then(r => r.json()).then(setFacets).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const p = new URLSearchParams();
        if (dq) p.set('q', dq);
        Object.entries(filters).forEach(([k, v]) => { if (v) p.set(k, v); });
        p.set('limit', '60');
        const r = await fetch(`/api/products/search?${p.toString()}`);
        const data = await r.json();
        if (!cancelled) { setResults(data.results || []); setTotalMatching(data.total_matching || 0); }
      } catch (e) { if (!cancelled) setResults([]); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [dq, filters]);

  const cartIds = useMemo(() => new Set(cart.map(c => c.id)), [cart]);
  const activeFilterCount = useMemo(() => Object.values(filters).filter(v => v && v !== 'relevance').length, [filters]);

  const addToCart = useCallback((p) => {
    setCart(prev => (prev.find(x => x.id === p.id) ? prev : [...prev, { ...p, qty: 1 }]));
    toast.success(`${p.name} added to enquiry`);
  }, []);
  const removeFromCart = useCallback((id) => setCart(prev => prev.filter(x => x.id !== id)), []);
  const updateQty = (id, delta) => setCart(prev => prev.map(x => x.id === id ? { ...x, qty: Math.max(1, (x.qty || 1) + delta) } : x));
  const resetFilters = () => setFilters({ company: '', salt: '', dosage_form: '', firm: '', availability: '', sort: 'relevance' });

  const submitEnquiry = async () => {
    if (!form.name.trim() || !form.store_name.trim() || !form.mobile.trim() || !form.city.trim()) {
      toast.error('Please fill Name, Store, Mobile and City'); return;
    }
    if (!/^[0-9+\-\s]{7,15}$/.test(form.mobile.trim())) { toast.error('Please enter a valid mobile number'); return; }
    setSubmitting(true);
    try {
      const r = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, items: cart }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed');
      toast.success(data.message || 'Enquiry sent!');
      setCart([]); setForm({ name: '', store_name: '', mobile: '', city: '', gst: '', remarks: '' });
      setDialogOpen(false); setCartOpen(false);
    } catch (e) { toast.error(e.message); } finally { setSubmitting(false); }
  };

  const scrollToResults = () => {
    document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    searchRef.current?.focus();
  };

  const CartButton = (
    <Button onClick={() => setCartOpen(true)} variant="outline" className="border-teal-300 text-teal-700 hover:bg-teal-50 relative">
      <ShoppingCart className="w-4 h-4 mr-2" />Enquiry Cart
      {cart.length > 0 && (
        <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-teal-600 text-white text-xs font-semibold flex items-center justify-center">{cart.length}</span>
      )}
    </Button>
  );

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader>{CartButton}</SiteHeader>

      {/* Hero */}
      <section className="hero-gradient relative">
        <div className="medical-pattern absolute inset-0 opacity-60 pointer-events-none" />
        <div className="relative max-w-5xl mx-auto px-4 md:px-6 pt-14 md:pt-20 pb-12 md:pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-teal-200 shadow-sm text-xs text-teal-800 font-medium mb-6 fade-in-up">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            B2B Only · Retail Stores · Hospitals · Nursing Homes · Clinics
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-900 fade-in-up">
            PRAKASH <span className="bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent">MEDS</span>
          </h1>
          <p className="mt-4 text-base md:text-lg text-slate-600 max-w-2xl mx-auto fade-in-up">
            Trusted Pharmaceutical Distribution Since 35+ Years — Discover our complete product portfolio and send enquiries in seconds.
          </p>

          <div className="mt-8 max-w-3xl mx-auto fade-in-up">
            <div className="relative group">
              <div className="absolute inset-0 -m-1 rounded-2xl bg-gradient-to-r from-teal-400/30 to-emerald-400/30 blur-lg opacity-0 group-focus-within:opacity-100 transition" />
              <div className="relative flex items-center bg-white rounded-2xl border border-slate-200 shadow-lg shadow-teal-900/5 focus-within:border-teal-400 transition">
                <Search className="w-5 h-5 text-slate-400 ml-5" />
                <Input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} onFocus={scrollToResults}
                  placeholder="Search medicines, brands, companies or salts…"
                  className="border-0 bg-transparent h-14 md:h-16 text-base md:text-lg focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-slate-400" />
                {q && (<button onClick={() => setQ('')} className="text-slate-400 hover:text-slate-600 mr-3"><X className="w-5 h-5" /></button>)}
                <Button onClick={scrollToResults} className="m-1.5 h-11 md:h-12 px-5 rounded-xl bg-teal-600 hover:bg-teal-700">Search</Button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
              {['Paracetamol', 'Cefixime', 'Abbott', 'Pantoprazole', 'Mankind', 'Dolo 650'].map(s => (
                <button key={s} onClick={() => setQ(s)} className="px-3 py-1 rounded-full border border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700 transition">{s}</button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto">
            {QUICK_LINKS.map((l, i) => (
              <Link key={l.label} href={l.href} className="group text-left p-4 rounded-xl bg-white border border-slate-200 hover:border-teal-300 card-shadow transition fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                <l.icon className="w-5 h-5 text-teal-600 mb-2" />
                <div className="text-sm font-semibold text-slate-900">{l.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{l.hint}</div>
              </Link>
            ))}
          </div>
        </div>

        <div className="relative border-t border-slate-200/70 bg-white/60 backdrop-blur">
          <div className="max-w-6xl mx-auto px-4 md:px-6 py-5 grid grid-cols-2 md:grid-cols-5 gap-4">
            {TRUST.map((t) => (
              <div key={t.label} className="flex items-center gap-2.5 text-slate-700">
                <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center"><t.icon className="w-4 h-4 text-teal-700" /></div>
                <div className="text-[13px] font-medium">{t.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {stats && (
        <section className="max-w-6xl mx-auto px-4 md:px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Total Products" value={stats.total_products} />
            <StatCard label="Currently Available" value={stats.available_products} accent />
            <StatCard label="Companies Dealt" value={stats.total_companies} />
            <StatCard label="Unique Salts" value={stats.total_salts} />
          </div>
        </section>
      )}

      {/* Results with Filter Sidebar */}
      <section id="results" className="max-w-7xl mx-auto px-4 md:px-6 pb-20">
        <div className="flex items-end justify-between mb-4 gap-3">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900">{dq ? `Results for “${dq}”` : 'Featured Catalog'}</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {loading ? 'Searching…' : `${totalMatching} product${totalMatching === 1 ? '' : 's'} found · showing ${results.length}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button className="lg:hidden inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-teal-300" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal className="w-4 h-4" />Filters
              {activeFilterCount > 0 && <span className="ml-1 bg-teal-600 text-white text-[10px] rounded-full px-1.5">{activeFilterCount}</span>}
            </button>
            <select value={filters.sort} onChange={(e) => setFilters(f => ({ ...f, sort: e.target.value }))}
              className="text-sm rounded-lg border border-slate-200 bg-white px-3 py-2 focus:outline-none focus:border-teal-400">
              <option value="relevance">Relevance</option>
              <option value="az">A – Z</option>
              <option value="za">Z – A</option>
            </select>
            {loading && <Loader2 className="w-4 h-4 animate-spin text-teal-600" />}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
          <FilterSidebar className="hidden lg:block" filters={filters} setFilters={setFilters} facets={facets} onReset={resetFilters} />

          {results.length === 0 && !loading ? (
            <div className="text-center py-20 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <div className="text-slate-400 mb-2">No matches — try clearing filters or “Paracetamol”</div>
              <Button variant="outline" size="sm" onClick={resetFilters}>Reset filters</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {results.map((p) => (
                <ProductCard key={p.id} p={p} inCart={cartIds.has(p.id)} onAdd={() => addToCart(p)} onRemove={() => removeFromCart(p.id)} />
              ))}
            </div>
          )}
        </div>
      </section>

      <SiteFooter />

      {/* Floating cart FAB (mobile) */}
      {cart.length > 0 && (
        <button onClick={() => setCartOpen(true)} className="md:hidden fixed bottom-5 right-5 bg-teal-600 text-white rounded-full h-14 w-14 shadow-xl flex items-center justify-center z-50">
          <ShoppingCart className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 bg-white text-teal-700 text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center border-2 border-teal-600">{cart.length}</span>
        </button>
      )}

      {/* Mobile filter drawer */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="left" className="w-full sm:max-w-sm">
          <SheetHeader><SheetTitle>Filters</SheetTitle></SheetHeader>
          <div className="mt-4">
            <FilterSidebar filters={filters} setFilters={setFilters} facets={facets} onReset={resetFilters} />
          </div>
        </SheetContent>
      </Sheet>

      {/* Cart Drawer */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent className="w-full sm:max-w-md flex flex-col">
          <SheetHeader><SheetTitle>Enquiry Cart ({cart.length})</SheetTitle></SheetHeader>
          <div className="flex-1 overflow-y-auto -mx-6 px-6 py-2 space-y-2">
            {cart.length === 0 ? (
              <div className="text-center py-16 text-sm text-slate-500">
                <ShoppingCart className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                Your enquiry cart is empty.
                <div className="mt-1 text-xs">Add products from the catalog to send an enquiry.</div>
              </div>
            ) : cart.map(item => (
              <div key={item.id} className="border border-slate-200 rounded-lg p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-slate-900 truncate">{item.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{item.company} · {item.pack}</div>
                    <div className="text-[10px] text-teal-700 mt-0.5">{item.firm}</div>
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1 border rounded-md">
                    <button onClick={() => updateQty(item.id, -1)} className="px-2 py-1 hover:bg-slate-100"><Minus className="w-3 h-3" /></button>
                    <span className="text-xs font-medium w-6 text-center">{item.qty}</span>
                    <button onClick={() => updateQty(item.id, +1)} className="px-2 py-1 hover:bg-slate-100"><Plus className="w-3 h-3" /></button>
                  </div>
                  <span className="text-[10px] text-slate-400">Qty (approx)</span>
                </div>
              </div>
            ))}
          </div>
          <SheetFooter className="pt-3 border-t">
            <Button disabled={cart.length === 0} onClick={() => setDialogOpen(true)} className="w-full bg-teal-600 hover:bg-teal-700 h-11">
              <Send className="w-4 h-4 mr-2" /> Send Enquiry
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Enquiry Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Send Enquiry ({cart.length} products)</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Your Name *"><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Ravi Sharma" /></Field>
            <Field label="Medical Store / Hospital *"><Input value={form.store_name} onChange={e => setForm(f => ({ ...f, store_name: e.target.value }))} placeholder="e.g. Sharma Medical" /></Field>
            <Field label="Mobile Number *"><Input value={form.mobile} onChange={e => setForm(f => ({ ...f, mobile: e.target.value }))} placeholder="10-digit mobile" inputMode="tel" /></Field>
            <Field label="City *"><Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="e.g. Indore" /></Field>
            <Field label="GST Number (optional)" className="sm:col-span-2"><Input value={form.gst} onChange={e => setForm(f => ({ ...f, gst: e.target.value }))} placeholder="15-digit GSTIN" /></Field>
            <Field label="Remarks (optional)" className="sm:col-span-2"><Textarea rows={3} value={form.remarks} onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))} placeholder="Any specific instructions..." /></Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button disabled={submitting} onClick={submitEnquiry} className="bg-teal-600 hover:bg-teal-700">
              {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting…</> : <><Send className="w-4 h-4 mr-2" /> Submit Enquiry</>}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children, className = '' }) {
  return (<label className={`text-sm ${className}`}><div className="text-xs font-medium text-slate-600 mb-1">{label}</div>{children}</label>);
}
function StatCard({ label, value, accent }) {
  return (
    <div className={`rounded-xl border p-4 ${accent ? 'bg-teal-50 border-teal-200' : 'bg-white border-slate-200'} card-shadow`}>
      <div className={`text-2xl font-extrabold ${accent ? 'text-teal-700' : 'text-slate-900'}`}>{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-slate-500 mt-1">{label}</div>
    </div>
  );
}

function FilterSidebar({ filters, setFilters, facets, onReset, className = '' }) {
  const set = (k, v) => setFilters(f => ({ ...f, [k]: v }));
  return (
    <aside className={`bg-white border border-slate-200 rounded-xl p-4 h-fit sticky top-20 ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="font-semibold text-slate-900 flex items-center gap-2"><Filter className="w-4 h-4 text-teal-600" /> Filters</div>
        <button onClick={onReset} className="text-xs text-teal-700 hover:underline">Reset</button>
      </div>
      <FilterRadio label="Availability" value={filters.availability} onChange={v => set('availability', v)}
        options={[{ v: '', l: 'All' }, { v: 'available', l: 'Available only' }, { v: 'unavailable', l: 'Unavailable' }]} />
      <FilterSelect label="Distribution Firm" value={filters.firm} onChange={v => set('firm', v)} options={facets.firms} />
      <FilterSelect label="Company" value={filters.company} onChange={v => set('company', v)} options={facets.companies} />
      <FilterSelect label="Salt / Composition" value={filters.salt} onChange={v => set('salt', v)} options={facets.salts} />
      <FilterSelect label="Dosage Form" value={filters.dosage_form} onChange={v => set('dosage_form', v)} options={facets.dosage_forms} />
    </aside>
  );
}
function FilterSelect({ label, value, onChange, options = [] }) {
  return (
    <div className="mb-3">
      <div className="text-xs font-medium text-slate-600 mb-1">{label}</div>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full text-sm rounded-lg border border-slate-200 bg-white px-2 py-2 focus:outline-none focus:border-teal-400">
        <option value="">All</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
function FilterRadio({ label, value, onChange, options }) {
  return (
    <div className="mb-3">
      <div className="text-xs font-medium text-slate-600 mb-1">{label}</div>
      <div className="flex flex-col gap-1">
        {options.map(o => (
          <label key={o.v} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="radio" checked={value === o.v} onChange={() => onChange(o.v)} className="accent-teal-600" />{o.l}
          </label>
        ))}
      </div>
    </div>
  );
}

export default App;
