import type { Metadata } from 'next';
import Link from 'next/link';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Help & FAQ',
};

const FAQS = [
  {
    q: 'Does BooksNearbyMe charge a listing fee or commission?',
    a: 'Listing books to buy, rent, swap, or donate is free. Payments and swaps happen directly between readers in person.',
  },
  {
    q: 'Does BooksNearbyMe hold rental deposits or escrow?',
    a: 'No. BooksNearbyMe does not hold money or guarantee transactions. Any rental fee or refundable deposit is agreed and settled directly between the owner and renter.',
  },
  {
    q: 'Is my home address visible to other users?',
    a: 'No. We automatically strip EXIF GPS data from uploaded photos during client-side compression and fuzz coordinates by ~400 meters so only your approximate neighborhood shows.',
  },
  {
    q: 'How do I edit or delete a listing?',
    a: 'Open your listing page (or go to your Dashboard) and click Edit Details, mark it Sold/Reserved, or click Delete listing.',
  },
  {
    q: 'How do I export or delete my account data?',
    a: 'Visit Profile & Account Settings (/profile) to download a JSON export of your data or permanently delete your account.',
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-navy">Help &amp; Frequently Asked Questions</h1>
      <p className="mt-2 text-sm text-muted">
        Answers on listing books, location privacy, swaps, rentals, and moderation support.
      </p>

      <div className="mt-8 space-y-4">
        {FAQS.map((item) => (
          <div key={item.q} className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-base font-bold text-navy">{item.q}</h2>
            <p className="mt-1.5 text-sm text-navy-soft">{item.a}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-2xl border border-border bg-background p-6 text-sm">
        <h2 className="font-bold text-navy">Need moderation help, support, or have a grievance?</h2>
        <p className="mt-1 text-muted">
          Use the <strong>Report</strong> button on any listing or conversation for fastest review,
          email{' '}
          <a href={SUPPORT_MAILTO} className="font-semibold text-primary hover:underline">
            {SUPPORT_EMAIL}
          </a>
          , or review our{' '}
          <Link href="/safety" className="font-semibold text-primary hover:underline">
            Safety Guidelines
          </Link>{' '}
          and{' '}
          <Link
            href="/community-standards"
            className="font-semibold text-primary hover:underline"
          >
            Community Standards
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
