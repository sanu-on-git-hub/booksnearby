import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, MapPin, ShieldCheck, Users } from 'lucide-react';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Safety Guidelines',
};

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-navy">Safety Guidelines</h1>
      <p className="mt-2 text-sm text-muted">
        Practical habits for safe local meetups and trustworthy book exchanges.
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-navy-soft">
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-navy">
            <MapPin className="h-5 w-5 text-primary" />
            1. Meet in Daylight Public Locations
          </h2>
          <p className="mt-2">
            Always arrange handoffs in busy, well-lit public places such as metro stations, public
            libraries, bookstores, cafés, or college gates. Avoid inviting strangers to your home
            or going to secluded spots.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-navy">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            2. Protect Your Money &amp; Personal Data
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Inspect book edition, binding, and pages in person before paying.</li>
            <li>Never share OTPs, bank PINs, passwords, or unnecessary ID documents.</li>
            <li>Avoid sending advance payments to unknown strangers before seeing the book.</li>
            <li>Keep communication inside BooksNearbyMe chat so block and report tools remain available.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-navy">
            <Users className="h-5 w-5 text-primary" />
            3. Younger Readers &amp; Guardians
          </h2>
          <p className="mt-2">
            If a reader is under 18, a parent or guardian should manage account communications and
            accompany them to any local book pickup or swap.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-navy">
            <ShieldCheck className="h-5 w-5 text-primary" />
            4. Report &amp; Block Controls
          </h2>
          <p className="mt-2">
            If someone requests suspicious advance transfers, posts pirated/counterfeit items, or
            sends abusive messages, use <strong>Block</strong> and <strong>Report</strong> on the
            listing or chat immediately. Moderators review reports against our{' '}
            <Link href="/community-standards" className="font-semibold text-primary hover:underline">
              Community Standards
            </Link>
            , or reach support directly at{' '}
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
