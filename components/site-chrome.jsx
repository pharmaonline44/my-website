'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin, Building2, MessageCircle, Facebook, Instagram, Twitter, Linkedin, Youtube } from 'lucide-react';

function useSettings() {
  const [s, setS] = useState(null);
  useEffect(() => {
    let cancel = false;
    fetch('/api/settings').then(r => r.json()).then(d => { if (!cancel) setS(d); }).catch(() => {});
    return () => { cancel = true; };
  }, []);
  return s;
}

export function SiteHeader({ children }) {
  const s = useSettings();
  const brand = s?.brand?.name || 'PRAKASH MEDS';
  const tagline = s?.brand?.tagline || 'Pharma Distribution';
  return (
    <>
      <AnnouncementBar settings={s} />
      <header className="sticky top-0 z-40 backdrop-blur bg-white/85 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            {s?.brand?.logo_url ? (
              <img src={s.brand.logo_url} alt={brand} className="w-10 h-10 rounded-xl object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold shadow-md">{brand.charAt(0)}</div>
            )}
            <div className="leading-tight">
              <div className="font-extrabold text-slate-900 tracking-tight text-lg">{brand}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest">{tagline}</div>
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
    </>
  );
}

function AnnouncementBar({ settings }) {
  const a = settings?.announcement;
  if (!a?.enabled || !a?.text) return null;
  return (
    <div className="bg-teal-600 text-white text-xs md:text-sm">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-center gap-3">
        <span>{a.text}</span>
        {a.cta_href && a.cta_text && (<Link href={a.cta_href} className="underline font-semibold">{a.cta_text} →</Link>)}
      </div>
    </div>
  );
}

export function SiteFooter() {
  const s = useSettings();
  const brand = s?.brand?.name || 'PRAKASH MEDS';
  const c = s?.contact || {};
  const social = s?.social || {};
  const socials = [
    { key: 'facebook',  icon: Facebook,  url: social.facebook },
    { key: 'instagram', icon: Instagram, url: social.instagram },
    { key: 'twitter',   icon: Twitter,   url: social.twitter },
    { key: 'linkedin',  icon: Linkedin,  url: social.linkedin },
    { key: 'youtube',   icon: Youtube,   url: social.youtube },
  ].filter(x => x.url);
  return (
    <footer className="border-t border-slate-200 bg-slate-50 mt-16">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-10 grid md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            {s?.brand?.logo_url ? (
              <img src={s.brand.logo_url} alt={brand} className="w-9 h-9 rounded-lg object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold">{brand.charAt(0)}</div>
            )}
            <div className="font-bold text-slate-900">{brand}</div>
          </div>
          <p className="text-sm text-slate-600 max-w-xs">{s?.footer_text || '35+ Years of Trusted Pharmaceutical Distribution across three firms.'}</p>
          {socials.length > 0 && (
            <div className="flex items-center gap-2 mt-3">
              {socials.map(({ key, icon: Icon, url }) => (
                <a key={key} href={url} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-teal-700 hover:border-teal-300 transition">
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="text-sm text-slate-600">
          <div className="font-semibold text-slate-900 mb-2">Discover</div>
          <div className="space-y-1.5">
            <div><Link className="hover:text-teal-700" href="/companies">Browse Companies</Link></div>
            <div><Link className="hover:text-teal-700" href="/salts">Browse Salts</Link></div>
            <div><Link className="hover:text-teal-700" href="/">Product Search</Link></div>
            <div><Link className="hover:text-teal-700" href="/contact">Contact</Link></div>
          </div>
        </div>
        <div className="text-sm text-slate-600 space-y-2">
          <div className="font-semibold text-slate-900 mb-2">Contact</div>
          {c.phone    && <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-teal-600" /> <a href={`tel:${c.phone}`} className="hover:text-teal-700">{c.phone}</a></div>}
          {c.whatsapp && <div className="flex items-center gap-2"><MessageCircle className="w-4 h-4 text-teal-600" /> <a href={`https://wa.me/${c.whatsapp.replace(/\D/g,'')}`} target="_blank" rel="noopener" className="hover:text-teal-700">{c.whatsapp}</a></div>}
          {c.email    && <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-teal-600" /> <a href={`mailto:${c.email}`} className="hover:text-teal-700">{c.email}</a></div>}
          {c.address  && <div className="flex items-start gap-2"><MapPin className="w-4 h-4 text-teal-600 mt-0.5" /> {c.address}</div>}
          {!c.phone && !c.whatsapp && !c.address && <div className="text-slate-400 text-xs">Contact info · configure in admin</div>}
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
        {s?.copyright_text || `© ${new Date().getFullYear()} ${brand} · B2B Only · Not an online pharmacy`}
      </div>
    </footer>
  );
}
