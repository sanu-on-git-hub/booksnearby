'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Star } from 'lucide-react';
import {
  confirmOrderAction,
  submitReviewAction,
  updateRentalLifecycleAction,
} from '@/app/transactions/actions';
import { formatINR } from '@/lib/location/privacy';

export interface OrderItem {
  id: string;
  listing_id: string;
  listing_title: string;
  buyer_id: string;
  seller_id: string;
  other_name: string;
  agreed_price: number;
  status: string;
}

export interface RentalItem {
  id: string;
  listing_id: string;
  listing_title: string;
  renter_id: string;
  owner_id: string;
  other_name: string;
  start_date: string;
  due_date: string;
  rental_fee: number;
  deposit_amount: number;
  status: string;
  damage_notes: string | null;
}

interface Props {
  currentUserId: string;
  orders: OrderItem[];
  rentals: RentalItem[];
}

export function TransactionDashboardSection({
  currentUserId,
  orders: initialOrders,
  rentals: initialRentals,
}: Props) {
  const [orders, setOrders] = useState(initialOrders);
  const [rentals, setRentals] = useState(initialRentals);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<{
    revieweeId: string;
    listingId: string;
    label: string;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  async function handleOrder(orderId: string, action: 'confirm' | 'cancel') {
    setBusyId(orderId);
    setMessage(null);
    const res = await confirmOrderAction(orderId, action);
    setBusyId(null);
    if (!res.ok) {
      setMessage(res.error ?? 'Could not update order.');
      return;
    }
    const next = action === 'cancel' ? 'cancelled' : res.status ?? 'confirmed';
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: next } : o)));
    setMessage(`Order updated to "${next.replace('_', ' ')}".`);
  }

  async function handleRental(
    rentalId: string,
    nextStatus: 'active' | 'return_pending' | 'returned' | 'overdue' | 'disputed' | 'cancelled',
  ) {
    setBusyId(rentalId);
    setMessage(null);
    const res = await updateRentalLifecycleAction(rentalId, nextStatus);
    setBusyId(null);
    if (!res.ok) {
      setMessage(res.error ?? 'Could not update rental.');
      return;
    }
    setRentals((prev) => prev.map((r) => (r.id === rentalId ? { ...r, status: nextStatus } : r)));
    setMessage(`Rental updated to "${nextStatus.replace('_', ' ')}".`);
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    setBusyId(reviewTarget.listingId);
    const res = await submitReviewAction({
      revieweeId: reviewTarget.revieweeId,
      listingId: reviewTarget.listingId,
      rating,
      comment,
    });
    setBusyId(null);
    if (!res.ok) {
      setMessage(res.error ?? 'Could not submit review.');
      return;
    }
    setMessage(`Review submitted for ${reviewTarget.label}!`);
    setReviewTarget(null);
    setComment('');
  }

  return (
    <div className="space-y-10">
      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-primary-soft/60 px-4 py-3 text-xs font-medium text-navy">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <span>{message}</span>
        </div>
      )}

      {/* Review Drawer */}
      {reviewTarget && (
        <form
          onSubmit={handleReviewSubmit}
          className="rounded-2xl border border-primary/30 bg-surface p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-navy">
            Rate your experience with {reviewTarget.label}
          </h3>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  rating >= n ? 'bg-amber-400 text-navy' : 'bg-slate-100 text-muted'
                }`}
              >
                ★ {n}
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was the book condition and meetup?"
            className="w-full rounded-xl border border-border bg-background p-3 text-sm text-navy"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
            >
              Submit Review
            </button>
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="rounded-xl border border-border px-4 py-2 text-xs text-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Orders */}
      <section>
        <h2 className="text-xl font-bold text-navy">Sale Reservations &amp; Orders ({orders.length})</h2>
        {orders.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-muted">
            No purchase reservations yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {orders.map((o) => {
              const isBuyer = o.buyer_id === currentUserId;
              const otherId = isBuyer ? o.seller_id : o.buyer_id;
              return (
                <div key={o.id} className="rounded-2xl border border-border bg-surface p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-navy">
                      {o.status.replace('_', ' ')}
                    </span>
                    <span className="text-sm font-bold text-primary">
                      {formatINR(o.agreed_price)}
                    </span>
                  </div>
                  <Link
                    href={`/books/${o.listing_id}`}
                    className="mt-2 block font-semibold text-navy hover:text-primary"
                  >
                    {o.listing_title}
                  </Link>
                  <p className="mt-1 text-xs text-muted">
                    {isBuyer ? 'Seller' : 'Buyer'}: {o.other_name}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {o.status !== 'completed' && o.status !== 'cancelled' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === o.id}
                          onClick={() => handleOrder(o.id, 'confirm')}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                        >
                          {isBuyer ? 'Confirm Received' : 'Confirm Sold'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === o.id}
                          onClick={() => handleOrder(o.id, 'cancel')}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:text-red-600"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    {o.status === 'completed' && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({
                            revieweeId: otherId,
                            listingId: o.listing_id,
                            label: o.other_name,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Leave Review
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Rentals */}
      <section>
        <h2 className="text-xl font-bold text-navy">Rentals &amp; Due Dates ({rentals.length})</h2>
        {rentals.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-muted">
            No active or past rentals yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {rentals.map((r) => {
              const isOwner = r.owner_id === currentUserId;
              const otherId = isOwner ? r.renter_id : r.owner_id;
              return (
                <div key={r.id} className="rounded-2xl border border-border bg-surface p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        r.status === 'overdue' || r.status === 'disputed'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-primary-soft text-primary'
                      }`}
                    >
                      {r.status.replace('_', ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                      <Clock className="h-3.5 w-3.5" />
                      Due {r.due_date}
                    </span>
                  </div>

                  <Link
                    href={`/books/${r.listing_id}`}
                    className="mt-2 block font-semibold text-navy hover:text-primary"
                  >
                    {r.listing_title}
                  </Link>
                  <p className="mt-1 text-xs text-muted">
                    {isOwner ? 'Renter' : 'Owner'}: {r.other_name} · Fee {formatINR(r.rental_fee)} ·
                    Deposit {formatINR(r.deposit_amount)}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {isOwner && r.status === 'requested' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleRental(r.id, 'active')}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Approve &amp; Start Rental
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleRental(r.id, 'cancelled')}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted"
                        >
                          Decline
                        </button>
                      </>
                    )}

                    {!isOwner && r.status === 'active' && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleRental(r.id, 'return_pending')}
                        className="rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Mark Ready to Return
                      </button>
                    )}

                    {isOwner && (r.status === 'active' || r.status === 'return_pending' || r.status === 'overdue') && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleRental(r.id, 'returned')}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Confirm Returned
                        </button>
                        {r.status !== 'overdue' && (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleRental(r.id, 'overdue')}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Mark Overdue
                          </button>
                        )}
                      </>
                    )}

                    {r.status !== 'returned' && r.status !== 'cancelled' && r.status !== 'disputed' && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleRental(r.id, 'disputed')}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-600"
                      >
                        Flag Dispute
                      </button>
                    )}

                    {r.status === 'returned' && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({
                            revieweeId: otherId,
                            listingId: r.listing_id,
                            label: r.other_name,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Leave Review
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
