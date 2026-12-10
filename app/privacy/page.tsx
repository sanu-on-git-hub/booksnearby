import type { Metadata } from 'next';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-navy">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-navy-soft">
        <section>
          <h2 className="text-lg font-semibold text-navy">1. Data We Collect &amp; Why</h2>
          <p className="mt-2">
            BooksNearbyMe collects only the minimum data needed to run the marketplace: your email
            address for authentication, public display name, optional coarse city/locality, book
            listings and photos, wanted requests, favorites, and private in-app messages. Optional
            phone numbers remain hidden unless you explicitly enable visibility.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">2. Location &amp; Photo Privacy</h2>
          <p className="mt-2">
            When you create a listing or wanted request, coordinates are lightly adjusted (~30–40
            meters) and public pickup landmarks are shown instead of exact door numbers. Uploaded
            book photos are re-encoded on your device to strip EXIF metadata (including GPS tags).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">3. Security Practices &amp; Limits</h2>
          <p className="mt-2">
            Database access is isolated with PostgreSQL Row Level Security (RLS), and passwords are
            handled by Supabase Auth. While we follow strong security practices, no online service
            can guarantee absolute security; never share sensitive financial credentials or OTPs in
            chat.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">4. Advertising &amp; Cookies (Google AdSense)</h2>
          <p className="mt-2">
            BooksNearbyMe may display advertising served by Google AdSense. Third-party vendors,
            including Google, use cookies to serve ads based on your prior visits to this website or
            other websites. You may opt out of personalized advertising by visiting{' '}
            <a
              href="https://www.google.com/settings/ads"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              Google Ads Settings
            </a>{' '}
            or{' '}
            <a
              href="https://www.aboutads.info/choices/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              aboutads.info
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">5. Your Rights: Export &amp; Deletion</h2>
          <p className="mt-2">
            You may export a JSON copy of your data or permanently delete your account, listings,
            and uploaded photos at any time from your Profile &amp; Account Settings page.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-navy">6. Contact &amp; Grievance Channel</h2>
          <p className="mt-2">
            For privacy inquiries, data deletion requests, or grievance concerns, email{' '}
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
