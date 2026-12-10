import type { Metadata } from 'next';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Community Standards',
};

export default function CommunityStandardsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-navy">Community Standards</h1>
      <p className="mt-2 text-sm text-muted">
        Rules that keep BooksNearbyMe safe, lawful, and helpful for all readers.
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-navy-soft">
        <section>
          <h2 className="text-lg font-semibold text-navy">Prohibited Listings &amp; Conduct</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Pirated PDFs, unauthorized digital copies, or photocopied textbooks.</li>
            <li>Counterfeit prints, stolen books, or items you do not lawfully own.</li>
            <li>Fake &ldquo;Free / Donate&rdquo; listings that secretly demand payment in chat.</li>
            <li>Spam, duplicate listings, misleading condition grades, or review manipulation.</li>
            <li>Harassment, hate speech, threats, or off-platform phishing links.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">Moderation &amp; Appeals</h2>
          <p className="mt-2">
            Reported listings and accounts are reviewed by moderators, who may dismiss reports,
            remove violating listings, or suspend repeat-offending accounts. All moderation actions
            are logged in an internal audit trail. Users who believe a listing was removed in
            error may email{' '}
            <a href={SUPPORT_MAILTO} className="font-semibold text-primary hover:underline">
              {SUPPORT_EMAIL}
            </a>{' '}
            referencing the listing ID.
          </p>
        </section>
      </div>
    </div>
  );
}
