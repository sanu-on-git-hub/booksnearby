import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BookMarked, Compass, MapPin, MessageSquare, Plus, Search, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { BrandLogo } from './BrandLogo';

async function signOutAction() {
  'use server';
  const supabase = await createClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect('/');
}

export async function Navbar() {
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/95 shadow-[0_1px_4px_rgba(11,36,71,0.04)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo showTagline />

        {/* Desktop inline search */}
        <form
          action="/marketplace"
          method="GET"
          className="hidden max-w-xs flex-1 items-center rounded-xl border border-border bg-background px-3 py-1.5 transition-colors focus-within:border-primary focus-within:bg-surface xl:flex"
        >
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            type="text"
            name="q"
            placeholder="Search books, author, ISBN..."
            className="ml-2 w-full bg-transparent text-xs text-navy placeholder:text-muted focus:outline-none"
          />
        </form>

        <nav className="hidden items-center gap-1 text-sm font-medium text-navy/80 md:flex">
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-stone-100 hover:text-navy"
          >
            Browse
          </Link>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-stone-100 hover:text-navy"
          >
            <Compass className="h-4 w-4 text-primary" />
            Categories
          </Link>
          <Link
            href="/nearby"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-stone-100 hover:text-navy"
          >
            <MapPin className="h-4 w-4 text-primary" />
            Nearby
          </Link>
          <Link
            href="/wanted"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-stone-100 hover:text-navy"
          >
            <BookMarked className="h-4 w-4 text-primary" />
            Wanted
          </Link>
          <Link
            href="/messages"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-stone-100 hover:text-navy"
          >
            <MessageSquare className="h-4 w-4 text-muted" />
            Messages
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/sell"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">List a Book</span>
            <span className="sm:hidden">List</span>
          </Link>

          {user ? (
            <>
              <Link
                href="/dashboard"
                className="hidden items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-navy transition-colors hover:border-primary sm:inline-flex"
              >
                <User className="h-4 w-4 text-primary" />
                <span className="max-w-[110px] truncate">Dashboard</span>
              </Link>
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted transition-colors hover:border-navy hover:text-navy"
                >
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-3 py-2 text-xs font-semibold text-navy transition-colors hover:bg-stone-100 sm:text-sm"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="hidden rounded-xl bg-navy px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-soft sm:inline-flex sm:text-sm"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile scrollable pill navigation */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-border/70 bg-background/80 px-4 py-2 text-xs font-medium text-navy-soft md:hidden">
        <Link
          href="/marketplace"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 hover:border-primary"
        >
          <Search className="h-3 w-3 text-primary" />
          Browse
        </Link>
        <Link
          href="/categories"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 hover:border-primary"
        >
          <Compass className="h-3 w-3 text-primary" />
          Categories
        </Link>
        <Link
          href="/nearby"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 hover:border-primary"
        >
          <MapPin className="h-3 w-3 text-primary" />
          Nearby
        </Link>
        <Link
          href="/wanted"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 hover:border-primary"
        >
          <BookMarked className="h-3 w-3 text-primary" />
          Wanted
        </Link>
        <Link
          href="/messages"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 hover:border-primary"
        >
          <MessageSquare className="h-3 w-3 text-primary" />
          Inbox
        </Link>
        {user && (
          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 hover:border-primary"
          >
            <User className="h-3 w-3 text-primary" />
            Dashboard
          </Link>
        )}
      </div>
    </header>
  );
}
