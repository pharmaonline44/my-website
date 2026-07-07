'use client';

import { Phone, Mail, MapPin, Building2, MessageCircle } from 'lucide-react';
import Link from 'next/link';

export function SiteHeader({ children }) {
  return (
    <header className="sticky top-0 z-40 backdrop-blur bg-white/85 border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold shadow-md">P</div>
          <div className="leading-tight">
            <div className="font-extrabold text-slate-900 tracking-tight text-lg">PRAKASH MEDS</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-widest">Pharma Distribution</div>
          </div>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600">
          <Link href="/" className="hover:text-teal-700 transition">Catalog</Link>
          <Link href="/companies" className="hover:text-teal-700 transition">Companies</Link>
          <Link href="/salts" className="hover:text-teal-700 transition">Salts</Link>
          <Link href="/contact" className="hover:text-teal-700 transition">Contact</Link>
        </nav>
        {children}
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 mt-16">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-10 grid md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold">P</div>
            <div className="font-bold text-slate-900">PRAKASH MEDS</div>
          </div>
          <p className="text-sm text-slate-600 max-w-xs">35+ Years of Trusted Pharmaceutical Distribution across three firms.</p>
        </div>
        <div className="text-sm text-slate-600">
          <div className="font-semibold text-slate-900 mb-2">Discover</div>
          <div className="space-y-1.5">
            <div><Link className="hover:text-teal-700" href="/companies">Browse Companies</Link></div>
            <div><Link className="hover:text-teal-700" href="/salts">Browse Salts</Link></div>
            <div><Link className="hover:text-teal-700" href="/">Product Search</Link></div>
          </div>
        </div>
        <div className="text-sm text-slate-600 space-y-2">
          <div className="font-semibold text-slate-900 mb-2">Contact</div>
          <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-teal-600" /> Set in admin</div>
          <div className="flex items-center gap-2"><MessageCircle className="w-4 h-4 text-teal-600" /> WhatsApp · Set in admin</div>
          <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-teal-600" /> contact@prakashmeds.in</div>
          <div className="flex items-start gap-2"><MapPin className="w-4 h-4 text-teal-600 mt-0.5" /> Office address · See Contact</div>
        </div>
        <div className="text-sm text-slate-600">
          <div className="font-semibold text-slate-900 mb-2">Our Firms</div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-teal-600" /> PRAKASH DISTRIBUTORS</div>
            <div className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-teal-600" /> PRAKASH MEDICAL AGENCY</div>
            <div className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-teal-600" /> NEW PRAKASH MEDICAL AGENCY</div>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} PRAKASH MEDS · B2B Only · Not an online pharmacy
      </div>
    </footer>
  );
}
