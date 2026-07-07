import Link from 'next/link';
import { Layers, ArrowRight } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import { getDb } from '@/lib/db';
import { slugify } from '@/lib/seedData';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Browse Pharmaceutical Salts / Generic Compositions | PRAKASH MEDS',
  description: 'Browse medicines by generic salt / composition — Paracetamol, Pantoprazole, Cefixime, Amoxicillin, Rabeprazole and many more.',
  alternates: { canonical: '/salts' },
};

async function loadSalts() {
  const db = await getDb();
  const agg = await db.collection('products').aggregate([
    { $group: { _id: '$salt', product_count: { $sum: 1 }, available_count: { $sum: { $cond: ['$available', 1, 0] } } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  return agg.map(s => ({ name: s._id, slug: slugify(s._id), product_count: s.product_count, available_count: s.available_count })).filter(s => s.name);
}

export default async function SaltsPage() {
  const items = await loadSalts();
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <section className="hero-gradient border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-12 text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900">Browse <span className="text-teal-700">Salts</span></h1>
          <p className="mt-3 text-slate-600 max-w-2xl mx-auto">Discover medicines by their generic composition. Perfect when you know the salt but not the brand.</p>
          <div className="mt-4 text-sm text-slate-500">{items.length} unique salts</div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map(s => (
            <Link key={s.slug} href={`/salt/${s.slug}`} className="group flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-teal-300 bg-white card-shadow transition">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center flex-shrink-0"><Layers className="w-4 h-4 text-teal-700" /></div>
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate group-hover:text-teal-700">{s.name}</div>
                  <div className="text-[11px] text-slate-500">{s.product_count} products · {s.available_count} available</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-teal-600" />
            </Link>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
