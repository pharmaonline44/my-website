import { getDb } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { slugify } from '@/lib/seedData';

export default async function sitemap() {
  const s = await getSettings().catch(() => null);
  const base = (s?.seo?.canonical_base || process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/$/, '');
  if (!base) return [];
  const db = await getDb();
  const products = await db.collection('products').find({}, { projection: { company: 1, salt: 1, updated_at: 1, slug: 1 } }).toArray();

  const staticPages = [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${base}/companies`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/salts`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/contact`, changeFrequency: 'monthly', priority: 0.5 },
  ];
  const companies = Array.from(new Set(products.map(p => p.company).filter(Boolean)))
    .map(c => ({ url: `${base}/company/${slugify(c)}`, changeFrequency: 'weekly', priority: 0.7 }));
  const salts = Array.from(new Set(products.map(p => p.salt).filter(Boolean)))
    .map(sl => ({ url: `${base}/salt/${slugify(sl)}`, changeFrequency: 'weekly', priority: 0.6 }));
  return [...staticPages, ...companies, ...salts];
}
