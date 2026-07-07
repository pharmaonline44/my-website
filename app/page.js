'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Search, ShieldCheck, Truck, Building2, Layers, Sparkles, TrendingUp, ShoppingCart, X, Send, Loader2, CheckCircle2, XCircle, Phone, Mail, MapPin, Plus, Minus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';

const TRUST = [
  { icon: ShieldCheck, label: '35+ Years of Trust' },
  { icon: Layers, label: 'Thousands of Products' },
  { icon: Building2, label: 'Three Distribution Firms' },
  { icon: Truck, label: 'Authorized Stockists' },
  { icon: Sparkles, label: 'Semi Wholesale Network' },
];

const QUICK_LINKS = [
  { icon: Building2, label: 'Browse Companies', hint: 'Abbott, Torrent, Mankind...' },
  { icon: Layers, label: 'Browse Salts', hint: 'Paracetamol, Cefixime...' },
  { icon: Sparkles, label: 'New Arrivals', hint: 'Latest additions' },
  { icon: TrendingUp, label: 'Fast Moving', hint: 'Top pharmacy picks' },
];

function useDebounced(value, delay = 180) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

const Logo = () => (
  <div className="flex items-center gap-2">
    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold shadow-md">
      P
    </div>
    <div className="leading-tight">
      <div className="font-extrabold text-slate-900 tracking-tight text-lg">PRAKASH MEDS</div>
      <div className="text-[10px] text-slate-500 uppercase tracking-widest">Pharma Distribution</div>
    </div>
  </div>
);

const AvailabilityPill = ({ available }) =>
  available ? (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
      <CheckCircle2 className="w-3 h-3" /> Available
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
      <XCircle className="w-3 h-3" /> Currently Unavailable
    </span>
  );

const BusinessBadge = ({ type }) => (
  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${type === 'Authorized Stockist' ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
    {type}
  </span>
);

function ProductCard({ p, inCart, onAdd, onRemove }) {
  return (
    <Card className="card-shadow transition-all duration-200 border-slate-200/70 hover:border-teal-300 group fade-in-up">
      <div className="p-4 flex flex-col h-full">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="font-semibold text-slate-900 leading-snug group-hover:text-teal-700 transition-colors">
            {p.name}
          </div>
          <AvailabilityPill available={p.available} />
        </div>
        <div className="text-xs text-slate-500 mb-3">
          <span className="font-medium text-slate-700">{p.company}</span>
          <span className="mx-1.5">·</span>
          {p.dosage_form}
          <span className="mx-1.5">·</span>
          {p.pack}
        </div>
        <div className="text-[13px] text-slate-600 mb-3 flex-1">
          <span className="text-slate-400">Salt: </span>
          <span className="text-slate-700">{p.salt}</span>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          <BusinessBadge type={p.business_type} />
          <Badge variant="secondary" className="text-[10px] font-normal bg-slate-100 text-slate-600 hover:bg-slate-100">{p.firm}</Badge>
        </div>
        {p.available ? (
          inCart ? (
            <Button onClick={onRemove} variant="outline" size="sm" className="w-full border-teal-300 text-teal-700 hover:bg-teal-50">
              <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Remove from Enquiry
            </Button>
          ) : (
            <Button onClick={onAdd} size="sm" className="w-full bg-teal-600 hover:bg-teal-700">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add to Enquiry
            </Button>
          )
        ) : (
          <Button disabled size="sm" variant="outline" className="w-full opacity-60">
            Currently Unavailable
          </Button>
        )}
      </div>
    </Card>
  );
}

function App() {
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 180);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalMatching, setTotalMatching] = useState(0);
  const [stats, setStats] = useState(null);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', store_name: '', mobile: '', city: '', gst: '', remarks: '' });
  const searchRef = useRef(null);

  useEffect(() => {
    fetch('/api/stats').then(r => r.json()).then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const url = dq ? `/api/products/search?q=${encodeURIComponent(dq)}&limit=30` : `/api/products/search?limit=30`;
        const r = await fetch(url);
        const data = await r.json();
        if (!cancelled) {
          setResults(data.results || []);
          setTotalMatching(data.total_matching || 0);
        }
      } catch (e) {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [dq]);

  const cartIds = useMemo(() => new Set(cart.map(c => c.id)), [cart]);

  const addToCart = useCallback((p) => {
    setCart(prev => (prev.find(x => x.id === p.id) ? prev : [...prev, { ...p, qty: 1 }]));
    toast.success(`${p.name} added to enquiry`);
  }, []);

  const removeFromCart = useCallback((id) => {
    setCart(prev => prev.filter(x => x.id !== id));
  }, []);

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(x => x.id === id ? { ...x, qty: Math.max(1, (x.qty || 1) + delta) } : x));
  };

  const submitEnquiry = async () => {
    if (!form.name.trim() || !form.store_name.trim() || !form.mobile.trim() || !form.city.trim()) {
      toast.error('Please fill Name, Store, Mobile and City');
      return;
    }
    if (!/^[0-9+\-\s]{7,15}$/.test(form.mobile.trim())) {
      toast.error('Please enter a valid mobile number');
      return;
    }
    setSubmitting(true);
    try {
      const r = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, items: cart }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed');
      toast.success(data.message || 'Enquiry sent!');
      setCart([]);
      setForm({ name: '', store_name: '', mobile: '', city: '', gst: '', remarks: '' });
      setDialogOpen(false);
      setCartOpen(false);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToResults = () => {
    document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    searchRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Sticky Nav */}
      <header className="sticky top-0 z-40 backdrop-blur bg-white/85 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Logo />
          <div className="hidden md:flex items-center gap-6 text-sm text-slate-600">
            <a href="#results" className="hover:text-teal-700 transition">Catalog</a>
            <a href="#trust" className="hover:text-teal-700 transition">About</a>
            <a href="#contact" className="hover:text-teal-700 transition">Contact</a>
          </div>
          <Button onClick={() => setCartOpen(true)} variant="outline" className="border-teal-300 text-teal-700 hover:bg-teal-50 relative">
            <ShoppingCart className="w-4 h-4 mr-2" />
            Enquiry Cart
            {cart.length > 0 && (
              <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-teal-600 text-white text-xs font-semibold flex items-center justify-center">
                {cart.length}
              </span>
            )}
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="hero-gradient relative">
        <div className="medical-pattern absolute inset-0 opacity-60 pointer-events-none" />
        <div className="relative max-w-5xl mx-auto px-4 md:px-6 pt-16 md:pt-24 pb-14 md:pb-20 text-center">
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

          {/* Google-style search */}
          <div className="mt-8 max-w-3xl mx-auto fade-in-up">
            <div className="relative group">
              <div className="absolute inset-0 -m-1 rounded-2xl bg-gradient-to-r from-teal-400/30 to-emerald-400/30 blur-lg opacity-0 group-focus-within:opacity-100 transition" />
              <div className="relative flex items-center bg-white rounded-2xl border border-slate-200 shadow-lg shadow-teal-900/5 focus-within:border-teal-400 focus-within:shadow-teal-500/20 transition">
                <Search className="w-5 h-5 text-slate-400 ml-5" />
                <Input
                  ref={searchRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onFocus={scrollToResults}
                  placeholder="Search medicines, brands, companies or salts…"
                  className="border-0 bg-transparent h-14 md:h-16 text-base md:text-lg focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-slate-400"
                />
                {q && (
                  <button onClick={() => setQ('')} className="text-slate-400 hover:text-slate-600 mr-3">
                    <X className="w-5 h-5" />
                  </button>
                )}
                <Button onClick={scrollToResults} className="m-1.5 h-11 md:h-12 px-5 rounded-xl bg-teal-600 hover:bg-teal-700">
                  Search
                </Button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
              {['Paracetamol', 'Cefixime', 'Abbott', 'Pantoprazole', 'Mankind', 'Dolo 650'].map(s => (
                <button key={s} onClick={() => setQ(s)} className="px-3 py-1 rounded-full border border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700 transition">
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Quick nav cards */}
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto">
            {QUICK_LINKS.map((l, i) => (
              <button
                key={l.label}
                onClick={scrollToResults}
                className="group text-left p-4 rounded-xl bg-white border border-slate-200 hover:border-teal-300 card-shadow transition fade-in-up"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <l.icon className="w-5 h-5 text-teal-600 mb-2" />
                <div className="text-sm font-semibold text-slate-900">{l.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{l.hint}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Trust bar */}
        <div id="trust" className="relative border-t border-slate-200/70 bg-white/60 backdrop-blur">
          <div className="max-w-6xl mx-auto px-4 md:px-6 py-5 grid grid-cols-2 md:grid-cols-5 gap-4">
            {TRUST.map((t) => (
              <div key={t.label} className="flex items-center gap-2.5 text-slate-700">
                <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center">
                  <t.icon className="w-4 h-4 text-teal-700" />
                </div>
                <div className="text-[13px] font-medium">{t.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live stats strip */}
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

      {/* Results */}
      <section id="results" className="max-w-7xl mx-auto px-4 md:px-6 pb-20">
        <div className="flex items-end justify-between mb-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900">
              {dq ? `Results for “${dq}”` : 'Featured Catalog'}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {loading ? 'Searching…' : `${totalMatching} product${totalMatching === 1 ? '' : 's'} found · showing ${results.length}`}
            </p>
          </div>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-teal-600" />}
        </div>

        {results.length === 0 && !loading ? (
          <div className="text-center py-20 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <div className="text-slate-400 mb-2">No matches — try “Paracetamol” or “Abbott”</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {results.map((p) => (
              <ProductCard
                key={p.id}
                p={p}
                inCart={cartIds.has(p.id)}
                onAdd={() => addToCart(p)}
                onRemove={() => removeFromCart(p.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Contact strip */}
      <footer id="contact" className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-10 grid md:grid-cols-3 gap-8">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-slate-600 max-w-xs">
              35+ Years of Trusted Pharmaceutical Distribution across three independent firms.
            </p>
          </div>
          <div className="text-sm text-slate-600 space-y-2">
            <div className="font-semibold text-slate-900 mb-2">Get in touch</div>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-teal-600" /> +91 - Coming Soon</div>
            <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-teal-600" /> contact@prakashmeds.in</div>
            <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-teal-600" /> Office address · Set in Phase 2</div>
          </div>
          <div className="text-sm text-slate-600">
            <div className="font-semibold text-slate-900 mb-2">B2B Only</div>
            <p>This platform is for Retail Medical Stores, Semi-Wholesalers, Hospitals, Nursing Homes, Clinics and Healthcare Buyers. Not an online pharmacy.</p>
          </div>
        </div>
        <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} PRAKASH MEDS · All rights reserved
        </div>
      </footer>

      {/* Floating cart FAB (mobile) */}
      {cart.length > 0 && (
        <button
          onClick={() => setCartOpen(true)}
          className="md:hidden fixed bottom-5 right-5 bg-teal-600 text-white rounded-full h-14 w-14 shadow-xl flex items-center justify-center z-50"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 bg-white text-teal-700 text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center border-2 border-teal-600">{cart.length}</span>
        </button>
      )}

      {/* Cart Drawer */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent className="w-full sm:max-w-md flex flex-col">
          <SheetHeader>
            <SheetTitle>Enquiry Cart ({cart.length})</SheetTitle>
          </SheetHeader>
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
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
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
            <Button
              disabled={cart.length === 0}
              onClick={() => setDialogOpen(true)}
              className="w-full bg-teal-600 hover:bg-teal-700 h-11"
            >
              <Send className="w-4 h-4 mr-2" /> Send Enquiry
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Enquiry Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Enquiry ({cart.length} products)</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Your Name *">
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Ravi Sharma" />
            </Field>
            <Field label="Medical Store / Hospital *">
              <Input value={form.store_name} onChange={e => setForm(f => ({ ...f, store_name: e.target.value }))} placeholder="e.g. Sharma Medical" />
            </Field>
            <Field label="Mobile Number *">
              <Input value={form.mobile} onChange={e => setForm(f => ({ ...f, mobile: e.target.value }))} placeholder="10-digit mobile" inputMode="tel" />
            </Field>
            <Field label="City *">
              <Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="e.g. Indore" />
            </Field>
            <Field label="GST Number (optional)" className="sm:col-span-2">
              <Input value={form.gst} onChange={e => setForm(f => ({ ...f, gst: e.target.value }))} placeholder="15-digit GSTIN" />
            </Field>
            <Field label="Remarks (optional)" className="sm:col-span-2">
              <Textarea rows={3} value={form.remarks} onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))} placeholder="Any specific instructions..." />
            </Field>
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
  return (
    <label className={`text-sm ${className}`}>
      <div className="text-xs font-medium text-slate-600 mb-1">{label}</div>
      {children}
    </label>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className={`rounded-xl border p-4 ${accent ? 'bg-teal-50 border-teal-200' : 'bg-white border-slate-200'} card-shadow`}>
      <div className={`text-2xl font-extrabold ${accent ? 'text-teal-700' : 'text-slate-900'}`}>{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-slate-500 mt-1">{label}</div>
    </div>
  );
}

export default App;
