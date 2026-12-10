import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, MapPin, Repeat, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About BooksNearbyMe',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <span className="text-xs font-semibold uppercase tracking-wider text-primary">
        About BooksNearbyMe
      </span>
      <h1 className="mt-2 text-3xl font-bold text-navy">
        Every book deserves another reader.
      </h1>
      <p className="mt-3 text-base leading-relaxed text-navy-soft">
        BooksNearbyMe is a local book marketplace and discovery platform built for all readers—whether
        you read fiction, biographies, technical manuals, children&apos;s picture books, or
        academic textbooks.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <BookOpen className="h-6 w-6 text-primary" />
          <h2 className="mt-3 text-base font-bold text-navy">All Genres, All Readers</h2>
          <p className="mt-1.5 text-sm text-muted">
            Pass along novels you finished, rent a reference volume, swap paperbacks with a neighbor,
            or donate children&apos;s books locally.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <MapPin className="h-6 w-6 text-primary" />
          <h2 className="mt-3 text-base font-bold text-navy">Hyperlocal &amp; Privacy-Safe</h2>
          <p className="mt-1.5 text-sm text-muted">
            Avoid shipping fees and wait times by meeting nearby—while keeping exact home addresses
            private through coordinate fuzzing and EXIF GPS stripping.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <Repeat className="h-6 w-6 text-primary" />
          <h2 className="mt-3 text-base font-bold text-navy">Wanted Book Requests</h2>
          <p className="mt-1.5 text-sm text-muted">
            Looking for a specific edition or title? Post a wanted request so local owners can
            reach out when they have a copy.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h2 className="mt-3 text-base font-bold text-navy">Honest Peer-to-Peer Model</h2>
          <p className="mt-1.5 text-sm text-muted">
            No hidden fees and no fake verification claims—readers inspect books in person before
            completing any purchase, rental, or swap.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/marketplace"
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Browse Books
        </Link>
        <Link
          href="/sell"
          className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-navy hover:border-primary"
        >
          List a Book
        </Link>
      </div>
    </div>
  );
}
