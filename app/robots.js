import { getSettings } from '@/lib/settings';

export default async function robots() {
  const s = await getSettings().catch(() => null);
  const base = s?.seo?.canonical_base || process.env.NEXT_PUBLIC_BASE_URL || '';
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/api'] },
    ],
    sitemap: base ? `${base.replace(/\/$/, '')}/sitemap.xml` : undefined,
  };
}
