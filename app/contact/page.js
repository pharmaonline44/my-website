import { Phone, Mail, MapPin, MessageCircle, Clock, Building2, ShieldCheck } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';

export const metadata = {
  title: 'Contact PRAKASH MEDS — B2B Pharmaceutical Distribution',
  description: 'Get in touch with PRAKASH MEDS for pharmaceutical distribution enquiries. Phone, WhatsApp, Email and office address.',
  alternates: { canonical: '/contact' },
};

const FIRMS = ['PRAKASH DISTRIBUTORS', 'PRAKASH MEDICAL AGENCY', 'NEW PRAKASH MEDICAL AGENCY'];

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <section className="hero-gradient border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-14 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-teal-200 shadow-sm text-xs text-teal-800 font-medium mb-4">
            <ShieldCheck className="w-3.5 h-3.5" /> B2B enquiries only
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900">Get in <span className="text-teal-700">Touch</span></h1>
          <p className="mt-3 text-slate-600 max-w-2xl mx-auto">35+ Years of trusted pharmaceutical distribution. Reach out to any of our three firms.</p>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-10 grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 card-shadow">
          <div className="font-semibold text-slate-900 text-lg mb-4">Reach us directly</div>
          <div className="space-y-4 text-sm">
            <ContactItem icon={Phone} label="Phone" value="+91 — Update in admin" href="tel:+91" />
            <ContactItem icon={MessageCircle} label="WhatsApp" value="+91 — Update in admin" href="https://wa.me/91" green />
            <ContactItem icon={Mail} label="Email" value="contact@prakashmeds.in" href="mailto:contact@prakashmeds.in" />
            <ContactItem icon={MapPin} label="Office Address" value="To be updated · Set from Admin → Contact settings" />
            <ContactItem icon={Clock} label="Business Hours" value={<div>Mon – Sat: <b>9:30 AM – 8:00 PM</b><br/>Sunday: Closed</div>} />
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

          <div className="mt-6 rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100">
            <iframe title="PRAKASH MEDS Location" src="https://www.google.com/maps?q=Indore%2C%20India&output=embed" width="100%" height="100%" style={{ border: 0 }} loading="lazy" referrerPolicy="no-referrer-when-downgrade"></iframe>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Update this map to your exact office coordinates from the Admin dashboard in a later phase.</p>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function ContactItem({ icon: Icon, label, value, href, green }) {
  const cls = `w-10 h-10 rounded-lg ${green ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-teal-50 border-teal-100 text-teal-700'} border flex items-center justify-center flex-shrink-0`;
  const inner = (
    <>
      <div className={cls}><Icon className="w-5 h-5" /></div>
      <div>
        <div className="text-[11px] uppercase tracking-wider text-slate-500">{label}</div>
        <div className="font-medium text-slate-900">{value}</div>
      </div>
    </>
  );
  return href ? <a href={href} className="flex items-start gap-3 group hover:text-teal-700">{inner}</a> : <div className="flex items-start gap-3">{inner}</div>;
}
