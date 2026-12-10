import Link from 'next/link';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/config/site';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <BrandLogo darkText={false} />
            <p className="mt-3 max-w-xs text-sm text-slate-400">
              Every book deserves another reader. A local marketplace to buy, sell, rent, swap,
              and donate books near you.
            </p>
          </div>

          <div className="text-sm">
            <h3 className="font-semibold text-white">Marketplace</h3>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/marketplace" className="hover:text-white">
                  Browse Books
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-white">
                  Browse by Categories
                </Link>
              </li>
              <li>
                <Link href="/nearby" className="hover:text-white">
                  Books Near You
                </Link>
              </li>
              <li>
                <Link href="/wanted" className="hover:text-white">
                  Wanted Requests
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-white">
                  List a Book
                </Link>
              </li>
            </ul>
          </div>

          <div className="text-sm">
            <h3 className="font-semibold text-white">Community</h3>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/about" className="hover:text-white">
                  About BooksNearbyMe
                </Link>
              </li>
              <li>
                <Link href="/safety" className="hover:text-white">
                  Safety Guidelines
                </Link>
              </li>
              <li>
                <Link href="/help" className="hover:text-white">
                  Help &amp; FAQ
                </Link>
              </li>
              <li>
                <Link href="/guides" className="hover:text-white">
                  Reader Guides
                </Link>
              </li>
            </ul>
          </div>

          <div className="text-sm">
            <h3 className="font-semibold text-white">Trust &amp; Legal</h3>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/community-standards" className="hover:text-white">
                  Community Standards
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white">
                  Terms of Service
                </Link>
              </li>
              <li>
                <a href={SUPPORT_MAILTO} className="hover:text-white">
                  Contact ({SUPPORT_EMAIL})
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© 2026 BooksNearbyMe (Working name). All readers welcome.</p>
          <p>
            Support:{' '}
            <a href={SUPPORT_MAILTO} className="text-slate-200 underline hover:text-white">
              {SUPPORT_EMAIL}
            </a>{' '}
            · Meet in safe public places and inspect books in person.
          </p>
        </div>
      </div>
    </footer>
  );
}
