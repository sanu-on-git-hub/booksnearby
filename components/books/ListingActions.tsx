'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Calendar, CheckCircle2, Flag, Heart, Loader2, MessageSquare, ShoppingBag, Trash2 } from 'lucide-react';
import {
  deleteListingAction,
  submitReportAction,
  toggleFavoriteAction,
  updateListingStatusAction,
} from '@/app/books/[id]/actions';
import {
  createOrderRequestAction,
  createRentalRequestAction,
} from '@/app/transactions/actions';
import type { ListingStatus, ListingType } from '@/types/domain';

interface ListingActionsProps {
  listingId: string;
  listingType?: ListingType;
  rentalPeriodDays?: number;
  isOwner: boolean;
  isAuthenticated: boolean;
  isPreview: boolean;
  initialFavorited: boolean;
  initialStatus: ListingStatus;
}

export function ListingActions({
  listingId,
  listingType = 'sale',
  rentalPeriodDays = 30,
  isOwner,
  isAuthenticated,
  isPreview,
  initialFavorited,
  initialStatus,
}: ListingActionsProps) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [status, setStatus] = useState<ListingStatus>(initialStatus);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [rentOpen, setRentOpen] = useState(false);
  const [startDate, setStartDate] = useState('2026-12-07');
  const [durationDays, setDurationDays] = useState(String(rentalPeriodDays));

  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('Misleading price or condition');
  const [details, setDetails] = useState('');

  async function handleFavorite() {
    if (isPreview) {
      setFeedback('Preview listing — connect Supabase to save favorites.');
      return;
    }
    if (!isAuthenticated) {
      setFeedback('Please log in to save books to your favorites.');
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await toggleFavoriteAction(listingId);
    setBusy(false);
    if (!res.ok) {
      setFeedback(res.error ?? 'Could not update favorite.');
      return;
    }
    setFavorited(Boolean(res.favorited));
  }

  async function handleStatusChange(nextStatus: ListingStatus) {
    setBusy(true);
    setFeedback(null);
    const res = await updateListingStatusAction(listingId, nextStatus);
    setBusy(false);
    if (!res.ok) {
      setFeedback(res.error ?? 'Could not update status.');
      return;
    }
    setStatus(nextStatus);
    setFeedback(`Listing status updated to "${nextStatus.replace('_', ' ')}".`);
  }

  async function handleDeleteListing() {
    setBusy(true);
    setFeedback(null);
    const res = await deleteListingAction(listingId);
    setBusy(false);
    if (!res.ok) {
      setFeedback(res.error ?? 'Could not delete listing.');
      return;
    }
    if (res.archived) {
      setStatus('archived');
      setConfirmDelete(false);
      setFeedback(res.message ?? 'Listing archived.');
      return;
    }
    router.push('/dashboard');
    router.refresh();
  }

  async function handleReservePurchase() {
    if (isPreview) {
      setFeedback('Preview listing — sign up and connect Supabase to reserve books.');
      return;
    }
    if (!isAuthenticated) {
      setFeedback('Please log in to reserve this book.');
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await createOrderRequestAction(listingId);
    setBusy(false);
    if (!res.ok) {
      setFeedback(res.error ?? 'Could not reserve listing.');
      return;
    }
    setFeedback('Purchase request sent! Track and confirm it in your Dashboard.');
  }

  async function handleRequestRental(e: React.FormEvent) {
    e.preventDefault();
    if (isPreview) {
      setFeedback('Preview listing — connect Supabase to request rentals.');
      setRentOpen(false);
      return;
    }
    if (!isAuthenticated) {
      setFeedback('Please log in to request a rental.');
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await createRentalRequestAction(
      listingId,
      startDate,
      Number(durationDays) || rentalPeriodDays,
    );
    setBusy(false);
    if (!res.ok) {
      setFeedback(res.error ?? 'Could not request rental.');
      return;
    }
    setRentOpen(false);
    setFeedback('Rental request sent! Track approval and due dates in your Dashboard.');
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPreview) {
      setFeedback('Preview listing — reporting works on live listings.');
      setReportOpen(false);
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await submitReportAction({
      targetType: 'listing',
      targetId: listingId,
      reason,
      details,
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback(res.error ?? 'Could not submit report.');
      return;
    }
    setReportOpen(false);
    setDetails('');
    setFeedback('Thank you. Your report has been submitted for moderator review.');
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-primary-soft/60 px-3.5 py-2.5 text-xs font-medium text-navy">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
          <span>{feedback}</span>
        </div>
      )}

      {isOwner ? (
        <div className="rounded-2xl border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Manage Your Listing
            </p>
            <Link
              href={`/books/${listingId}/edit`}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Edit Details
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                { id: 'active', label: 'Mark Active' },
                { id: 'reserved', label: 'Reserve' },
                { id: 'sold', label: 'Mark Sold' },
                { id: 'rented_out', label: 'Rented Out' },
                { id: 'archived', label: 'Archive' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={busy || status === btn.id}
                onClick={() => handleStatusChange(btn.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  status === btn.id
                    ? 'bg-navy text-white'
                    : 'border border-border bg-surface text-navy hover:border-primary disabled:opacity-50'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="mt-4 border-t border-border pt-3">
            {!confirmDelete ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete listing
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-red-700">Delete permanently?</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteListing}
                  className="rounded-lg bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-700"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-border px-2.5 py-1 text-muted"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-2.5">
            <Link
              href={
                isPreview
                  ? '/signup'
                  : isAuthenticated
                    ? `/messages?listing=${listingId}`
                    : '/login'
              }
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              <MessageSquare className="h-4 w-4" />
              {isPreview ? 'Sign Up to Contact Seller' : 'Contact Seller'}
            </Link>

            <button
              type="button"
              disabled={busy}
              onClick={handleFavorite}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                favorited
                  ? 'border-red-200 bg-red-50 text-red-600'
                  : 'border-border bg-surface text-navy hover:border-primary'
              }`}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Heart className={`h-4 w-4 ${favorited ? 'fill-red-500 text-red-500' : ''}`} />
              )}
              {favorited ? 'Saved' : 'Save'}
            </button>
          </div>

          {status === 'active' && (
            <div className="flex flex-wrap gap-2.5">
              {(listingType === 'sale' || listingType === 'both') && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleReservePurchase}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-navy bg-navy px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-soft disabled:opacity-60"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Request to Buy
                </button>
              )}

              {(listingType === 'rent' || listingType === 'both') && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRentOpen((v) => !v)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary bg-primary-soft/60 px-4 py-2.5 text-xs font-semibold text-primary hover:bg-primary-soft disabled:opacity-60"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Request Rental
                </button>
              )}
            </div>
          )}

          {rentOpen && (
            <form
              onSubmit={handleRequestRental}
              className="space-y-3 rounded-xl border border-border bg-background p-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rent-start" className="block text-xs font-semibold text-navy">
                    Start Date
                  </label>
                  <input
                    id="rent-start"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-navy"
                  />
                </div>
                <div>
                  <label htmlFor="rent-days" className="block text-xs font-semibold text-navy">
                    Duration (days)
                  </label>
                  <input
                    id="rent-days"
                    type="number"
                    min={1}
                    max={365}
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-navy"
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted">
                Rentals and refundable deposits are settled directly when you meet the owner.
              </p>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                >
                  Send Rental Request
                </button>
                <button
                  type="button"
                  onClick={() => setRentOpen(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {!isOwner && (
        <div>
          <button
            type="button"
            onClick={() => setReportOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-red-600"
          >
            <Flag className="h-3.5 w-3.5" />
            Report this listing
          </button>

          {reportOpen && (
            <form
              onSubmit={handleReportSubmit}
              className="mt-3 space-y-3 rounded-xl border border-border bg-background p-4"
            >
              <div>
                <label htmlFor="report-reason" className="block text-xs font-semibold text-navy">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-navy"
                >
                  <option value="Misleading price or condition">Misleading price or condition</option>
                  <option value="Suspected spam or duplicate">Suspected spam or duplicate</option>
                  <option value="Pirated PDF or prohibited item">Pirated PDF or prohibited item</option>
                  <option value="Inappropriate or unsafe content">Inappropriate or unsafe content</option>
                </select>
              </div>
              <div>
                <label htmlFor="report-details" className="block text-xs font-semibold text-navy">
                  Details (optional)
                </label>
                <textarea
                  id="report-details"
                  rows={2}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Share brief context for moderators..."
                  className="mt-1 w-full rounded-lg border border-border bg-surface p-2 text-xs text-navy"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Submit Report
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
