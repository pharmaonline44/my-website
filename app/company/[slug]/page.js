import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Building2, ArrowLeft } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import StructuredData from '@/components/structured-data';
import { getDb } from '@/lib/db';
import { slugify } from '@/lib/seedData';
import { AvailabilityPill } from '@/components/product-card';

export const dynamic = 'force-dynamic';

async function loadCompany(slug) {
  const db = await getDb();
  const all = await db.collection('products').find({}, { projection: { _id: 0, search_blob: 0 } }).toArray();
  const results = all.filter(p => slugify(p.company) === slug);
  if (!results.length) return null;
  results.sort((a, b) => a.name.localeCompare(b.name));
  return { name: results[0].company, results };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await loadCompany(slug);
  if (!data) return { title: 'Company | PRAKASH MEDS' };
  return {
    title: `${data.name} Products — PRAKASH MEDS Distributor`,
    description: `Explore ${data.results.length} products from ${data.name} distributed by PRAKASH MEDS. Send B2B enquiry in seconds.`,
    alternates: { canonical: `/company/${slug}` },
    openGraph: { title: `${data.name} · PRAKASH MEDS`, description: `${data.results.length} products from ${data.name}` },
  };
}

export default async function CompanyPage({ params }) {
  const { slug } = await params;
  const data = await loadCompany(slug);
  if (!data) return notFound();
  const available = data.results.filter(p => p.available).length;
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <StructuredData type="company" params={{ slug }} />
      <section className="hero-gradient border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-10">
          <Link href="/companies" className="text-sm text-teal-700 hover:underline flex items-center gap-1 mb-3"><ArrowLeft className="w-3.5 h-3.5" /> All companies</Link>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-white border border-teal-200 flex items-center justify-center shadow-sm"><Building2 className="w-7 h-7 text-teal-700" /></div>
            <div>
              <h1 className="text-2xl md:text-4xl font-extrabold text-slate-900">{data.name}</h1>
              <div className="text-sm text-slate-600 mt-1">{data.results.length} products · {available} currently available · Distributed by PRAKASH MEDS</div>
            </div>
          </div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3">Product</th>
                  <th className="text-left px-4 py-3">Salt</th>
                  <th className="text-left px-4 py-3">Pack</th>
                  <th className="text-left px-4 py-3">Form</th>
                  <th className="text-left px-4 py-3">Supplied By</th>
                  <th className="text-left px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.results.map(p => (
                  <tr key={p.id} className="border-t border-slate-100">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{p.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{p.salt}</td>
                    <td className="px-4 py-2.5">{p.pack}</td>
                    <td className="px-4 py-2.5">{p.dosage_form}</td>
                    <td className="px-4 py-2.5 text-[12px] text-teal-800">{p.firm}</td>
                    <td className="px-4 py-2.5"><AvailabilityPill available={p.available} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="mt-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-teal-700 hover:underline">Search or add these products to an enquiry →</Link>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
