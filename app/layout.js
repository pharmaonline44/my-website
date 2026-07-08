import Script from 'next/script';
import './globals.css'
import { Toaster } from 'sonner'
import { getSettings } from '@/lib/settings'

export async function generateMetadata() {
  const s = await getSettings().catch(() => null);
  const seo = s?.seo || {};
  const brand = s?.brand?.name || 'PRAKASH MEDS';
  const title = seo.meta_title || `${brand} | Trusted Pharmaceutical Distribution Since 35+ Years`;
  const description = seo.meta_description || 'B2B Pharmaceutical Product Discovery Platform.';
  const canonical = seo.canonical_base || undefined;
  const og = seo.og_image_url ? [{ url: seo.og_image_url }] : undefined;
  const meta = {
    title,
    description,
    keywords: seo.meta_keywords,
    openGraph: { title, description, images: og, siteName: brand, type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images: og },
    icons: s?.brand?.favicon_url ? { icon: s.brand.favicon_url } : undefined,
    verification: {
      google: seo.google_verification || undefined,
      other: seo.google_search_console ? { 'google-site-verification': seo.google_search_console } : undefined,
    },
    metadataBase: canonical ? new URL(canonical) : undefined,
  };
  return meta;
}

export default async function RootLayout({ children }) {
  const s = await getSettings().catch(() => null);
  const gaId = s?.seo?.google_analytics_id;
  const fbPixel = s?.seo?.facebook_pixel_id;
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        <Toaster position="top-center" richColors />
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${gaId}');`}</Script>
          </>
        )}
        {fbPixel && (
          <Script id="fb-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init', '${fbPixel}');fbq('track', 'PageView');`}</Script>
        )}
      </body>
    </html>
  )
}
