import React from 'react';
import Link from 'next/link';
import AventurLogo from './AventurLogo';
import { getDestinationsCatalog } from '@/src/lib/seo';

export default function SiteFooter() {
  const catalogGuides = getDestinationsCatalog();

  return (
    <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pb-10">
      <div className="bg-slate-950 text-slate-400 py-10 px-8 rounded-3xl border border-slate-800 text-xs space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 text-left">
          <div className="lg:col-span-4 space-y-3">
            <Link href="/" className="inline-flex items-center">
              <AventurLogo size="sm" light showTagline={true} />
            </Link>
            <p className="text-slate-400 leading-relaxed max-w-sm">
              AI trip planner creating day-by-day itineraries with estimated flight and hotel costs.
            </p>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            <p className="text-white font-bold uppercase tracking-wider text-[11px] font-mono">
              Planner
            </p>
            <ul className="space-y-1.5">
              <li><Link href="/#how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
              <li><Link href="/#features" className="hover:text-white transition-colors">Features</Link></li>
              <li><Link href="/itineraries/7-days-in-japan" className="hover:text-white transition-colors">7 Days in Japan Sample</Link></li>
              <li><Link href="/#faq" className="hover:text-white transition-colors">FAQ</Link></li>
              <li><Link href="/seasons" className="hover:text-white transition-colors">Seasonal Travel Hubs</Link></li>
              <li><Link href="/seasons/detty-december-lagos-accra" className="hover:text-white transition-colors">Detty December Guide</Link></li>
              <li><Link href="/visa" className="hover:text-white transition-colors">Passport &amp; Visa Explorer</Link></li>
              <li><Link href="/blog" className="hover:text-white transition-colors">Travel Blog</Link></li>
              <li><Link href="/destinations" className="hover:text-white transition-colors">Destination Guides</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-2.5">
            <p className="text-white font-bold uppercase tracking-wider text-[11px] font-mono">
              Destinations
            </p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              {catalogGuides.map((g) => (
                <li key={g.id}>
                  <Link href={`/destinations/${g.id}`} className="hover:text-white transition-colors">
                    {g.name}, {g.country}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-2.5">
            <p className="text-white font-bold uppercase tracking-wider text-[11px] font-mono">
              Company &amp; Legal
            </p>
            <ul className="space-y-1.5">
              <li><Link href="/about" className="hover:text-white transition-colors">About Aventtur</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Use</Link></li>
              <li><Link href="/affiliate-disclosure" className="hover:text-white transition-colors">Affiliate Disclosure</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>&copy; 2026 Aventtur. All rights reserved.</p>
          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-500">
            <a href="/sitemap.xml" className="hover:text-slate-300 transition-colors">Sitemap</a>
            <a href="/robots.txt" className="hover:text-slate-300 transition-colors">Robots</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
