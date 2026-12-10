import type { Metadata } from 'next';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Terms of Service',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-navy">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-navy-soft">
        <section>
          <h2 className="text-lg font-semibold text-navy">1. Intermediary Platform Role</h2>
          <p className="mt-2">
            BooksNearbyMe connects local readers to buy, sell, rent, swap, and donate physical books.
            BooksNearbyMe does not process payments, hold escrow, insure rental deposits, or
            guarantee any transaction or listing accuracy.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">2. Lawful Physical Books Only</h2>
          <p className="mt-2">
            You may list only physical books you lawfully own or are authorized to lend/sell.
            Pirated digital files, counterfeit prints, stolen goods, and deceptive donation
            listings are strictly prohibited.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">3. Safe Meetups &amp; Rentals</h2>
          <p className="mt-2">
            Readers are responsible for inspecting books in person at safe public venues before
            exchanging money or books. Rental duration, deposits, and return condition terms are
            agreed directly between the owner and renter.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">4. Support &amp; Grievance Contact</h2>
          <p className="mt-2">
            Questions, policy concerns, or takedown/appeal requests may be sent to{' '}
            <a href={SUPPORT_MAILTO} className="font-semibold text-primary hover:underline">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
