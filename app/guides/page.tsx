import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpenCheck, CheckSquare, ShieldCheck } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { ADSENSE_SLOT_FEED } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Reader Guides',
};

const GUIDES = [
  {
    title: 'How to Inspect a Used Textbook Before Buying',
    summary:
      'Check spine binding, missing index/appendix pages, syllabus year, and whether answer keys or practice sheets are intact.',
    points: [
      'Match the 13-digit ISBN and edition year against your syllabus.',
      'Flip through chapter endings for torn formula sheets or missing exercises.',
      'Light pencil notes are fine; avoid water-damaged or heavily inked workbooks.',
    ],
  },
  {
    title: 'Smart Book Rental & Swap Rules for Readers',
    summary:
      'Renting saves 60–75% on expensive reference books for a single semester or exam cycle—keep it smooth for both sides.',
    points: [
      'Agree on exact return date and deposit amount in BooksNearbyMe chat before meeting.',
      'Take quick photos of book condition at handoff and return.',
      'Keep books free of pen marks so you receive 100% of your refundable deposit back.',
    ],
  },
  {
    title: 'NCERT & Competitive Exam Edition Compatibility',
    summary:
      'Know when older editions work identically (HC Verma, standard math/physics) vs. when recent curriculum updates matter (Polity, NCERT rationalized chapters).',
    points: [
      'Physics/Math fundamentals rarely change; 1–3 year old copies offer huge savings.',
      'For UPSC Polity/Economy and current-affairs guides, prefer the latest 2 editions.',
      'Always verify CBSE rationalized syllabus chapters when buying pre-2023 NCERT copies.',
    ],
  },
];

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
          <BookOpenCheck className="h-4 w-4" />
          Reader Knowledge Hub
        </span>
        <h1 className="mt-2 text-3xl font-bold text-navy">
          Textbook Buying, Reuse &amp; Rental Guides
        </h1>
        <p className="mt-2 text-sm text-muted">
          Practical checklists to help readers save money and circulate books responsibly.
        </p>
      </div>

      <div className="space-y-6">
        {GUIDES.map((g) => (
          <article key={g.title} className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="text-xl font-bold text-navy">{g.title}</h2>
            <p className="mt-2 text-sm text-muted">{g.summary}</p>
            <ul className="mt-4 space-y-2">
              {g.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-sm text-navy-soft">
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-navy p-6 text-white">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-emerald-400" />
          <p className="text-sm">Ready to pass on last semester&apos;s books?</p>
        </div>
        <Link
          href="/sell"
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          List a Book
        </Link>
      </div>

      <AdSlot slot={ADSENSE_SLOT_FEED} />
    </div>
  );
}
