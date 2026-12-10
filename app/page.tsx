import Link from 'next/link';
import { Suspense } from 'react';
import {
  ArrowRight,
  BookCopy,
  BookMarked,
  BookOpen,
  Compass,
  Gift,
  GraduationCap,
  MapPin,
  MessageSquare,
  Repeat,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { BookCard } from '@/components/books/BookCard';
import { TrendingSection } from '@/components/books/TrendingSection';
import { AdSlot } from '@/components/ads/AdSlot';
import { ADSENSE_SLOT_HOME } from '@/lib/config/site';
import { SAMPLE_LISTINGS, SAMPLE_WANTED_REQUESTS } from '@/lib/data/sample-listings';
import { getTrendingListings } from '@/lib/data/trending';

const FEATURED_CATEGORY_CARDS = [
  {
    title: 'Fiction & Novels',
    subtitle: 'Drama, mystery, sci-fi & classics',
    href: '/marketplace?category=Fiction+%26+Novels',
    icon: BookOpen,
    badgeClass: 'bg-sky-50 text-sky-700 group-hover:bg-sky-600 group-hover:text-white',
  },
  {
    title: 'Non-Fiction & Self-Help',
    subtitle: 'Habits, biographies & business',
    href: '/marketplace?category=Non-Fiction+%26+Self-Help',
    icon: Sparkles,
    badgeClass: 'bg-red-50 text-primary group-hover:bg-primary group-hover:text-white',
  },
  {
    title: 'School (Class 1–12)',
    subtitle: 'CBSE, ICSE & State Boards',
    href: '/marketplace?class=Class+11%E2%80%9312+(Senior+Secondary)',
    icon: GraduationCap,
    badgeClass: 'bg-indigo-50 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
  },
  {
    title: 'JEE, NEET & UPSC',
    subtitle: 'Reference sets & exam prep',
    href: '/marketplace?category=Competitive+Exams',
    icon: Compass,
    badgeClass: 'bg-amber-50 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
  },
  {
    title: 'Tech & Engineering',
    subtitle: 'Coding, college & manuals',
    href: '/marketplace?category=Science+%26+Technology',
    icon: BookCopy,
    badgeClass: 'bg-slate-100 text-navy group-hover:bg-navy group-hover:text-white',
  },
  {
    title: 'Children & Teens',
    subtitle: 'Storybooks, YA & illustrated',
    href: '/marketplace?category=Children+%26+Young+Adult',
    icon: Gift,
    badgeClass: 'bg-pink-50 text-pink-700 group-hover:bg-pink-600 group-hover:text-white',
  },
  {
    title: 'Swap Books',
    subtitle: 'Trade finished reads locally',
    href: '/marketplace?type=swap',
    icon: Repeat,
    badgeClass: 'bg-red-50 text-primary group-hover:bg-primary group-hover:text-white',
  },
  {
    title: 'Rent Books',
    subtitle: 'Borrow textbooks & reads monthly',
    href: '/marketplace?type=rent',
    icon: BookCopy,
    badgeClass: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
  },
];

const QUICK_PILLS = [
  { label: 'Class 9–10', href: '/marketplace?class=Class+9%E2%80%9310+(Secondary)' },
  { label: 'Class 11–12', href: '/marketplace?class=Class+11%E2%80%9312+(Senior+Secondary)' },
  { label: 'CBSE / NCERT', href: '/marketplace?board=CBSE+%2F+NCERT' },
  { label: 'Hindi Books', href: '/marketplace?language=Hindi' },
  { label: 'For Rent', href: '/marketplace?type=rent' },
  { label: 'All Categories →', href: '/categories' },
];

async function HomeTrendingBlock() {
  const { listings, isPreview } = await getTrendingListings(4);
  if (listings.length === 0) return null;
  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-12 sm:px-6">
      <TrendingSection listings={listings} isPreview={isPreview} columns={4} />
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-red-50/75 via-rose-50/25 to-background">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-200/80 bg-white/90 px-4 py-1.5 text-xs font-semibold text-primary shadow-xs backdrop-blur-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand-logo.png?v=3"
                alt=""
                aria-hidden="true"
                className="h-4 w-4 object-contain"
              />
              BooksNearbyMe · Every book deserves another reader
            </span>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-navy sm:text-5xl sm:leading-[1.12]">
              Find your next read.{' '}
              <span className="text-primary">Give your old books a new home.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Discover books to buy, rent, or swap near you—across fiction, self-help,
              school classes, competitive exams, children&apos;s stories, and technical guides.
            </p>

            {/* Primary Search Box */}
            <form
              action="/marketplace"
              method="GET"
              className="mt-8 flex flex-col gap-2 rounded-2xl border border-red-200/70 bg-surface p-2 shadow-lg shadow-red-950/[0.04] sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search title, author, ISBN, class, or subject..."
                  className="h-12 w-full rounded-xl bg-transparent pl-10 pr-3 text-sm text-navy placeholder:text-muted focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="h-12 flex-1 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover sm:flex-none"
                >
                  Browse Books
                </button>
                <Link
                  href="/nearby"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary"
                >
                  <MapPin className="h-4 w-4 text-primary" />
                  Near me
                </Link>
              </div>
            </form>

            {/* Quick Pills */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {QUICK_PILLS.map((pill) => (
                <Link
                  key={pill.label}
                  href={pill.href}
                  className="rounded-full border border-border bg-surface/90 px-3.5 py-1.5 text-xs font-medium text-navy-soft transition-colors hover:border-primary hover:text-primary"
                >
                  {pill.label}
                </Link>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Privacy-fuzzed pickup areas
              </span>
              <span>·</span>
              <span>EXIF GPS stripped from photos</span>
              <span>·</span>
              <Link href="/wanted" className="font-semibold text-primary hover:underline">
                Post a Wanted Book →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Right Now */}
      <Suspense
        fallback={
          <section className="mx-auto w-full max-w-7xl px-4 pt-12 sm:px-6">
            <div className="h-72 animate-pulse rounded-3xl border border-border bg-surface" />
          </section>
        }
      >
        <HomeTrendingBlock />
      </Suspense>

      {/* Browse by Category & Class Grid */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Explore Catalog
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
              Browse by Category &amp; Class
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            View all categories, classes &amp; boards
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <AdSlot slot={ADSENSE_SLOT_HOME} />

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_CATEGORY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                href={card.href}
                className="group flex items-start gap-3.5 rounded-2xl border border-border bg-surface p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${card.badgeClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-navy group-hover:text-primary">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs text-muted">{card.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Shelf */}
      <section className="border-y border-border bg-stone-50/70">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Featured Shelf
              </span>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
                Recently added books across genres &amp; classes
              </h2>
            </div>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1 text-sm font-semibold text-navy hover:text-primary"
            >
              Explore marketplace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SAMPLE_LISTINGS.slice(0, 8).map((listing) => (
              <BookCard key={listing.id} listing={listing} isPreview />
            ))}
          </div>
        </div>
      </section>

      {/* How BooksNearby Works */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Simple &amp; Local
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
              How BooksNearbyMe works
            </h2>
          </div>
          <Link
            href="/about"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            About us
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Photo & Grade',
              desc: 'Upload photos (EXIF GPS stripped automatically), pick a condition grade, and choose Sell, Rent, or Swap.',
              icon: Upload,
            },
            {
              step: '02',
              title: 'Search Nearby',
              desc: 'Filter by category, class, board, subject, language, and km radius without exposing exact home addresses.',
              icon: MapPin,
            },
            {
              step: '03',
              title: 'Chat & Meet',
              desc: 'Message readers safely in-app, inspect the book at a daylight public spot, and pay or swap directly.',
              icon: MessageSquare,
            },
            {
              step: '04',
              title: 'Wanted Requests',
              desc: 'Looking for a specific title or edition? Post a request so nearby owners can reach out to you.',
              icon: BookMarked,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-border bg-surface p-6 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-muted">{item.step}</span>
                </div>
                <h3 className="mt-4 text-base font-bold text-navy">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Books People Are Looking For */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-navy">
              Books people are looking for
            </h2>
            <p className="mt-1 text-sm text-muted">
              Have one of these on your shelf? List it in one click.
            </p>
          </div>
          <Link
            href="/wanted"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            View all wanted requests
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {SAMPLE_WANTED_REQUESTS.map((req) => (
            <div
              key={req.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-semibold uppercase text-primary">
                    Wanted · {req.transaction_preference}
                  </span>
                  <span className="text-muted">
                    {req.pickup_area}, {req.city}
                  </span>
                </div>
                <h3 className="mt-2 font-bold text-navy">{req.title}</h3>
                {req.author && <p className="text-xs text-muted">by {req.author}</p>}
              </div>
              <Link
                href={`/sell?title=${encodeURIComponent(req.title)}`}
                className="shrink-0 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-navy transition-colors hover:border-primary hover:text-primary"
              >
                I have this book
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Safety Banner */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6">
        <div className="flex flex-col justify-between gap-6 rounded-3xl bg-navy p-8 text-white shadow-md md:flex-row md:items-center md:p-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-300">
              <ShieldCheck className="h-4 w-4" />
              Trust, Safety &amp; Privacy
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Approximate pickup areas. Honest peer-to-peer exchange.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              BooksNearbyMe strips EXIF GPS data from photos, fuzzes map coordinates, and never
              publishes your exact address or phone number by default.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover"
            >
              <BookCopy className="h-4 w-4" />
              Get Started Free
            </Link>
            <Link
              href="/safety"
              className="inline-flex items-center rounded-xl border border-slate-600 px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-white hover:text-white"
            >
              Safety Guidelines
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
