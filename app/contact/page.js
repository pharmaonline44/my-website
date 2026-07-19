export const metadata = {
  title: "Contact",
};

export default function ContactPage() {
  return <h1>Contact</h1>;
}

/*
import { Phone, Mail, MapPin, MessageCircle, Clock, Building2, ShieldCheck } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import StructuredData from '@/components/structured-data';
import { getSettings } from '@/lib/settings';

export async function generateMetadata() {
  const s = await getSettings().catch(() => null);
  const brand = s?.brand?.name || 'PRAKASH MEDS';
  return {
    title: `Contact ${brand} — B2B Pharmaceutical Distribution`,
    description: `Get in touch with ${brand} for pharmaceutical distribution enquiries. Phone, WhatsApp, Email and office address.`,
    alternates: { canonical: '/contact' },
  };
}

const FIRMS = ['PRAKASH DISTRIBUTORS', 'PRAKASH MEDICAL AGENCY', 'NEW PRAKASH MEDICAL AGENCY'];

export default async function ContactPage() {
  const s = await getSettings();
  const c = s?.contact || {};
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <StructuredData type="organization" />
      <section className="hero-gradient border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-14 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-teal-200 shadow-sm text-xs text-teal-800 font-medium mb-4"><ShieldCheck className="w-3.5 h-3.5" /> B2B enquiries only</div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900">Get in <span className="text-teal-700">Touch</span></h1>
          <p className="mt-3 text-slate-600 max-w-2xl mx-auto">{s?.footer_text || '35+ Years of trusted pharmaceutical distribution.'} Reach out to any of our three firms.</p>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-10 grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 card-shadow">
          <div className="font-semibold text-slate-900 text-lg mb-4">Reach us directly</div>
          <div className="space-y-4 text-sm">
            <ContactItem icon={Phone} label="Phone" value={c.phone || 'Not set · configure in admin'} href={c.phone ? `tel:${c.phone}` : undefined} />
            <ContactItem icon={MessageCircle} label="WhatsApp" value={c.whatsapp || 'Not set · configure in admin'} href={c.whatsapp ? `https://wa.me/${c.whatsapp.replace(/\D/g,'')}` : undefined} green />
            <ContactItem icon={Mail} label="Email" value={c.email || 'contact@prakashmeds.in'} href={c.email ? `mailto:${c.email}` : undefined} />
            <ContactItem icon={MapPin} label="Office Address" value={c.address || 'Not set · configure in admin → Site Settings'} />
            <ContactItem icon={Clock} label="Business Hours" value={c.hours || 'Mon – Sat: 9:30 AM – 8:00 PM'} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 card-shadow">
          <div className="font-semibold text-slate-900 text-lg mb-4">Our Three Firms</div>
          <div className="space-y-3">
            {FIRMS.map((f, i) => (
              <div key={f} className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/60">
                <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center flex-shrink-0"><Building2 className="w-5 h-5 text-teal-700" /></div>
                <div>
                  <div className="font-semibold text-slate-900">{f}{i === 0 && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full bg-teal-600 text-white uppercase tracking-wider">Main</span>}</div>
                  <div className="text-xs text-slate-500 mt-0.5">Authorized stockists & semi-wholesale operations</div>
                </div>
              </div>
            ))}
          </div>

          {c.maps_embed_url && (
            <div className="mt-6 rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100">
              <iframe title="Location" src={c.maps_embed_url} width="100%" height="100%" style={{ border: 0 }} loading="lazy" referrerPolicy="no-referrer-when-downgrade"></iframe>
            </div>
          )}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function ContactItem({ icon: Icon, label, value, href, green }) {
  const cls = `w-10 h-10 rounded-lg ${green ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-teal-50 border-teal-100 text-teal-700'} border flex items-center justify-center flex-shrink-0`;
  const inner = (<><div className={cls}><Icon className="w-5 h-5" /></div><div><div className="text-[11px] uppercase tracking-wider text-slate-500">{label}</div><div className="font-medium text-slate-900">{value}</div></div></>);
  return href ? <a href={href} className="flex items-start gap-3 group hover:text-teal-700">{inner}</a> : <div className="flex items-start gap-3">{inner}</div>;
}
*/
