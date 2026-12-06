import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { MapPin } from 'lucide-react';
import { updateWantedStatusAction } from '@/app/wanted/actions';
import { WantedRequestForm } from '@/components/forms/WantedRequestForm';
import { SAMPLE_WANTED_REQUESTS } from '@/lib/data/sample-listings';
import { formatINR } from '@/lib/location/privacy';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import type { WantedRequestItem } from '@/types/domain';

export const metadata: Metadata = {
  title: 'Wanted Books',
};

async function markFulfilledAction(formData: FormData) {
  'use server';
  const id = String(formData.get('id') ?? '');
  if (id) {
    await updateWantedStatusAction(id, 'fulfilled');
  }
}

async function WantedBoardContent() {
  const { isConfigured } = getSupabaseConfig();
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  let requests: WantedRequestItem[] = [];
  let isPreview = false;

  if (supabase) {
    const { data } = await supabase
      .from('wanted_requests')
      .select(
        `
        id, user_id, title, author, isbn, category, language, edition_preference,
        transaction_preference, budget, pickup_area, city, radius_km, notes, status, created_at,
        requester:profiles!wanted_requests_user_id_fkey(display_name)
      `,
      )
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(30);

    requests = (data ?? []).map((row) => {
      const req = Array.isArray(row.requester) ? row.requester[0] : row.requester;
      return {
        ...row,
        requester_name: req?.display_name ?? 'Reader',
      } as WantedRequestItem;
    });
  } else {
    isPreview = true;
    requests = SAMPLE_WANTED_REQUESTS;
  }

  return (
    <div className="space-y-8">
      <WantedRequestForm isConfigured={isConfigured} isAuthenticated={Boolean(user)} />

      {isPreview && (
        <div className="rounded-xl border border-emerald-200 bg-primary-soft/60 px-4 py-3 text-xs text-navy">
          <strong>Preview mode:</strong> Showing sample wanted requests until Supabase is connected
          in <code className="rounded bg-white px-1 py-0.5">.env.local</code>.
        </div>
      )}

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-semibold text-navy">No open wanted requests yet</p>
          <p className="mt-1 text-sm text-muted">
            Post the first request above if you are searching for a hard-to-find book nearby.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {requests.map((req) => {
            const isMine = user?.id === req.user_id;
            return (
              <article
                key={req.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-semibold uppercase text-primary">
                      {req.transaction_preference}
                    </span>
                    <span className="text-muted">
                      {req.category ?? 'Books'} · {req.language}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-navy">{req.title}</h2>
                  {req.author && <p className="text-xs text-muted">by {req.author}</p>}
                  {req.notes && <p className="mt-2 text-sm text-navy-soft">{req.notes}</p>}

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {req.pickup_area}, {req.city} ({req.radius_km} km)
                    </span>
                    {req.budget !== null && (
                      <span className="font-semibold text-navy">
                        Budget: {formatINR(req.budget)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-xs text-muted">
                    Requested by {req.requester_name ?? 'Reader'}
                  </span>
                  {isMine ? (
                    <form action={markFulfilledAction}>
                      <input type="hidden" name="id" value={req.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:border-primary"
                      >
                        Mark Fulfilled
                      </button>
                    </form>
                  ) : (
                    <Link
                      href={`/sell?title=${encodeURIComponent(req.title)}`}
                      className="rounded-xl bg-navy px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-navy-soft"
                    >
                      I have this book
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function WantedPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Wanted Books</h1>
        <p className="mt-1 text-sm text-muted">
          See what books readers near you are looking to buy, rent, or swap—or post your own
          request.
        </p>
      </div>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <WantedBoardContent />
      </Suspense>
    </div>
  );
}
