import { getDb } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { slugify } from '@/lib/seedData';

export default async function StructuredData({ type, params }) {
  const s = await getSettings().catch(() => null);
  const base = (s?.seo?.canonical_base || process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/$/, '');
  const brand = s?.brand?.name || 'PRAKASH MEDS';

  let json = null;
  if (type === 'organization') {
    json = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: brand,
      url: base || undefined,
      logo: s?.brand?.logo_url || undefined,
      description: s?.seo?.meta_description,
      contactPoint: s?.contact?.phone ? {
        '@type': 'ContactPoint',
        telephone: s.contact.phone,
        contactType: 'sales',
        email: s.contact.email || undefined,
      } : undefined,
      address: s?.contact?.address ? { '@type': 'PostalAddress', streetAddress: s.contact.address } : undefined,
      sameAs: Object.values(s?.social || {}).filter(Boolean),
    };
  } else if (type === 'company') {
    const db = await getDb();
    const items = await db.collection('products').find({ }, { projection: { _id:0 } }).toArray();
    const results = items.filter(p => slugify(p.company) === params.slug);
    if (!results.length) return null;
    json = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${results[0].company} products — ${brand}`,
      url: base ? `${base}/company/${params.slug}` : undefined,
      about: { '@type': 'Organization', name: results[0].company },
      hasPart: results.slice(0, 25).map(p => ({
        '@type': 'Product',
        name: p.name,
        brand: { '@type': 'Brand', name: p.company },
        description: `${p.salt || ''} · ${p.pack || ''} · ${p.dosage_form || ''}`,
        offers: { '@type': 'Offer', availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
      })),
    };
  } else if (type === 'salt') {
    const db = await getDb();
    const items = await db.collection('products').find({ }, { projection: { _id:0 } }).toArray();
    const results = items.filter(p => slugify(p.salt) === params.slug);
    if (!results.length) return null;
    json = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${results[0].salt} brands — ${brand}`,
      url: base ? `${base}/salt/${params.slug}` : undefined,
      hasPart: results.slice(0, 25).map(p => ({
        '@type': 'Product',
        name: p.name,
        brand: { '@type': 'Brand', name: p.company },
        description: `${p.salt || ''} · ${p.pack || ''} · ${p.dosage_form || ''}`,
        offers: { '@type': 'Offer', availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
      })),
    };
  }
  if (!json) return null;
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />
  );
}
