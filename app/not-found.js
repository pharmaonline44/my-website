import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="text-7xl font-extrabold text-teal-600">404</div>
        <div className="mt-3 text-slate-700 font-semibold text-xl">Not Found</div>
        <p className="text-slate-500 mt-2">This company / salt / product doesn’t exist in our catalog.</p>
        <Link href="/"><Button className="mt-6 bg-teal-600 hover:bg-teal-700">Back to Catalog</Button></Link>
      </div>
      <SiteFooter />
    </div>
  );
}
