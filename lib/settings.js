// Site-wide settings. Single-doc pattern for atomic reads + fast cache.
import { getDb } from './db';

const CACHE_TTL_MS = 30 * 1000;
let _cache = { doc: null, at: 0 };

export const DEFAULT_SETTINGS = {
  _id: 'singleton',
  brand: {
    name: 'PRAKASH MEDS',
    tagline: 'Pharma Distribution',
    logo_url: '',
    favicon_url: '',
  },
  hero: {
    badge_text: 'B2B Only · Retail Stores · Hospitals · Nursing Homes · Clinics',
    title: 'PRAKASH MEDS',
    subtitle: 'Trusted Pharmaceutical Distribution Since 35+ Years — Discover our complete product portfolio and send enquiries in seconds.',
    background_image_url: '',
  },
  trust_badges: [
    { icon: 'ShieldCheck', label: '35+ Years of Trust' },
    { icon: 'Layers',      label: 'Thousands of Products' },
    { icon: 'Building2',   label: 'Three Distribution Firms' },
    { icon: 'Truck',       label: 'Nationwide Reach' },
    { icon: 'Sparkles',    label: 'Trusted by Pharmacies' },
  ],
  quick_links: [
    { icon: 'Building2',   label: 'Browse Companies', hint: 'Abbott, Torrent, Mankind…', href: '/companies' },
    { icon: 'Layers',      label: 'Browse Salts',     hint: 'Paracetamol, Cefixime…',    href: '/salts' },
    { icon: 'Sparkles',    label: 'New Arrivals',     hint: 'Latest additions',          href: '#results' },
    { icon: 'TrendingUp',  label: 'Fast Moving',      hint: 'Top pharmacy picks',        href: '#results' },
  ],
  announcement: {
    enabled: false,
    text: '',
    cta_text: '',
    cta_href: '',
  },
  featured_companies: [], // list of company names to highlight
  featured_salts: [],     // list of salt names to highlight
  about: 'PRAKASH MEDS is a pharmaceutical distribution business with 35+ years of trusted service, operating three independent firms. We supply Retail Medical Stores, Hospitals, Nursing Homes and Clinics with thousands of authentic products.',
  contact: {
    phone: '',
    whatsapp: '',
    email: 'contact@prakashmeds.in',
    address: '',
    hours: 'Mon – Sat: 9:30 AM – 8:00 PM · Sunday: Closed',
    maps_embed_url: 'https://www.google.com/maps?q=Indore%2C%20India&output=embed',
  },
  social: {
    facebook: '',
    instagram: '',
    twitter: '',
    linkedin: '',
    youtube: '',
  },
  footer_text: '35+ Years of Trusted Pharmaceutical Distribution across three firms.',
  copyright_text: '',
  seo: {
    meta_title: 'PRAKASH MEDS | Trusted Pharmaceutical Distribution Since 35+ Years',
    meta_description: 'B2B Pharmaceutical Product Discovery Platform. Search thousands of medicines, brands, companies and salts. For Retail Medical Stores, Hospitals, Clinics and Healthcare Buyers.',
    meta_keywords: 'pharmaceutical distribution, medicine wholesale, pharma stockist, B2B pharma, medical store supplies, medicine search India',
    og_image_url: '',
    canonical_base: '', // e.g. https://prakashmeds.com — used for sitemap
    google_verification: '',
    google_analytics_id: '',
    google_search_console: '',
    facebook_pixel_id: '',
  },
  updated_at: null,
};

function deepMerge(base, patch) {
  if (patch == null || typeof patch !== 'object') return patch;
  if (Array.isArray(patch)) return patch.slice();
  const out = { ...(base || {}) };
  for (const k of Object.keys(patch)) {
    const bv = base?.[k]; const pv = patch[k];
    if (bv && typeof bv === 'object' && !Array.isArray(bv) && pv && typeof pv === 'object' && !Array.isArray(pv)) {
      out[k] = deepMerge(bv, pv);
    } else {
      out[k] = pv;
    }
  }
  return out;
}

export async function getSettings({ bustCache = false } = {}) {
  const now = Date.now();
  if (!bustCache && _cache.doc && now - _cache.at < CACHE_TTL_MS) return _cache.doc;
  const db = await getDb();
  const stored = await db.collection('settings').findOne({ _id: 'singleton' });
  const merged = deepMerge(DEFAULT_SETTINGS, stored || {});
  delete merged._id;
  _cache = { doc: merged, at: now };
  return merged;
}

export async function updateSettings(patch) {
  const db = await getDb();
  const current = (await db.collection('settings').findOne({ _id: 'singleton' })) || {};
  const merged = deepMerge(deepMerge(DEFAULT_SETTINGS, current), patch || {});
  merged._id = 'singleton';
  merged.updated_at = new Date();
  await db.collection('settings').updateOne(
    { _id: 'singleton' },
    { $set: merged },
    { upsert: true }
  );
  _cache = { doc: null, at: 0 };
  return getSettings({ bustCache: true });
}

export function bustSettingsCache() { _cache = { doc: null, at: 0 }; }
