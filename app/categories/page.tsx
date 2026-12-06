import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BookOpen,
  Compass,
  Gift,
  GraduationCap,
  Languages,
  Layers,
  Repeat,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  BOARD_OPTIONS,
  BOOK_CATEGORIES,
  EDUCATION_LEVEL_OPTIONS,
  LANGUAGE_OPTIONS,
  SUBJECT_OPTIONS,
} from '@/lib/validation/listing';

export const metadata: Metadata = {
  title: 'Browse Categories',
};

const TRANSACTION_CARDS = [
  {
    title: 'Buy Used & New',
    desc: 'Save 40–70% on pre-loved books near you',
    href: '/marketplace?type=sale',
    icon: ShoppingBag,
    tone: 'bg-emerald-50 border-emerald-200 text-primary',
  },
  {
    title: 'Rent / Borrow',
    desc: 'Affordable short-term reading & exam prep',
    href: '/marketplace?type=rent',
    icon: Sparkles,
    tone: 'bg-sky-50 border-sky-200 text-sky-700',
  },
  {
    title: 'Swap / Exchange',
    desc: 'Trade a finished novel for your next read',
    href: '/marketplace?type=swap',
    icon: Repeat,
    tone: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  {
    title: 'Free / Donate',
    desc: 'Community giveaways with zero cost',
    href: '/marketplace?type=donate',
    icon: Gift,
    tone: 'bg-purple-50 border-purple-200 text-purple-700',
  },
];

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
          <Compass className="h-4 w-4" />
          Explore Everything
        </span>
        <h1 className="mt-2 text-3xl font-bold text-navy">Browse Books by Category</h1>
        <p className="mt-2 text-sm text-muted">
          Jump straight into any reading genre, school class, board, exam, subject, or language.
        </p>
      </div>

      {/* Ways to get books */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-navy">Ways to Exchange</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRANSACTION_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                href={card.href}
                className="group rounded-2xl border border-border bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm"
              >
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${card.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-bold text-navy group-hover:text-primary">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs text-muted">{card.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Reading Genres & Categories */}
      <section className="mt-10">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-navy">
          <BookOpen className="h-5 w-5 text-primary" />
          Genres &amp; Book Categories
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {BOOK_CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/marketplace?category=${encodeURIComponent(cat)}`}
              className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-navy transition-colors hover:border-primary hover:bg-primary-soft/30 hover:text-primary"
            >
              <span className="truncate">{cat}</span>
              <span className="text-xs text-muted">→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Class / Audience / Exam Levels */}
      <section className="mt-10">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-navy">
          <GraduationCap className="h-5 w-5 text-primary" />
          By Class, Audience &amp; Exam Prep
        </h2>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {EDUCATION_LEVEL_OPTIONS.map((lvl) => (
            <Link
              key={lvl}
              href={`/marketplace?class=${encodeURIComponent(lvl)}`}
              className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-navy-soft transition-colors hover:border-primary hover:bg-primary-soft/40 hover:text-primary"
            >
              {lvl}
            </Link>
          ))}
        </div>
      </section>

      {/* Subjects & Topics */}
      <section className="mt-10">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-navy">
          <Layers className="h-5 w-5 text-primary" />
          By Subject &amp; Topic
        </h2>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {SUBJECT_OPTIONS.map((sub) => (
            <Link
              key={sub}
              href={`/marketplace?subject=${encodeURIComponent(sub)}`}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-navy-soft transition-colors hover:border-primary hover:text-primary"
            >
              {sub}
            </Link>
          ))}
        </div>
      </section>

      {/* Boards & Formats */}
      <section className="mt-10">
        <h2 className="text-lg font-bold text-navy">By Board, Curriculum &amp; Format</h2>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {BOARD_OPTIONS.map((board) => (
            <Link
              key={board}
              href={`/marketplace?board=${encodeURIComponent(board)}`}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-navy-soft transition-colors hover:border-primary hover:text-primary"
            >
              {board}
            </Link>
          ))}
        </div>
      </section>

      {/* Languages */}
      <section className="mt-10">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-navy">
          <Languages className="h-5 w-5 text-primary" />
          By Language
        </h2>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {LANGUAGE_OPTIONS.map((lang) => (
            <Link
              key={lang}
              href={`/marketplace?language=${encodeURIComponent(lang)}`}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-navy-soft transition-colors hover:border-primary hover:text-primary"
            >
              {lang}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
