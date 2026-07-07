import Link from 'next/link';
import { Building2, ArrowRight } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import { getDb } from '@/lib/db';
import { slugify } from '@/lib/seedData';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Browse Pharmaceutical Companies | PRAKASH MEDS',
  description: 'Explore all pharmaceutical companies distributed by PRAKASH MEDS. Abbott, Torrent, Mankind, Aristo, Micro Labs, JB Chemicals, Alkem, Cipla, GSK and many more.',
  alternates: { canonical: '/companies' },
};

async function loadCompanies() {
  const db = await getDb();
  const agg = await db.collection('products').aggregate([
    { $group: { _id: '$company', product_count: { $sum: 1 }, available_count: { $sum: { $cond: ['$available', 1, 0] } } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  return agg.map(c => ({ name: c._id, slug: slugify(c._id), product_count: c.product_count, available_count: c.available_count })).filter(c => c.name);
}

function groupByLetter(items) {
  const map = {};
  for (const it of items) {
    const letter = (it.name?.[0] || '#').toUpperCase();
    const k = /[A-Z]/.test(letter) ? letter : '#';
    (map[k] = map[k] || []).push(it);
  }
  return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
}

export default async function CompaniesPage() {
  const items = await loadCompanies();
  const groups = groupByLetter(items);
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <section className="hero-gradient border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-12 text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900">Browse <span className="text-teal-700">Companies</span></h1>
          <p className="mt-3 text-slate-600 max-w-2xl mx-auto">Explore all pharmaceutical companies whose products we distribute across our 3 firms.</p>
          <div className="mt-4 text-sm text-slate-500">{items.length} companies</div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        <div className="flex flex-wrap gap-2 mb-6 justify-center">
          {groups.map(([letter]) => (
            <a key={letter} href={`#letter-${letter}`} className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-sm font-semibold flex items-center justify-center hover:border-teal-400 hover:text-teal-700">{letter}</a>
          ))}
        </div>
        {groups.map(([letter, list]) => (
          <div key={letter} id={`letter-${letter}`} className="scroll-mt-24 mb-8">
            <div className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1 mb-3">{letter}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {list.map(c => (
                <Link key={c.slug} href={`/company/${c.slug}`} className="group flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-teal-300 bg-white card-shadow transition">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center flex-shrink-0"><Building2 className="w-4 h-4 text-teal-700" /></div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate group-hover:text-teal-700">{c.name}</div>
                      <div className="text-[11px] text-slate-500">{c.product_count} products · {c.available_count} available</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-teal-600" />
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>
      <SiteFooter />
    </div>
  );
}
