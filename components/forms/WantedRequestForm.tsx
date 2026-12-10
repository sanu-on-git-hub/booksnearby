'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Plus } from 'lucide-react';
import { createWantedRequestAction } from '@/app/wanted/actions';
import type { GeocodePlace } from '@/app/api/geocode/route';
import { LocationSearchInput } from '@/components/maps/LocationSearchInput';
import {
  BOOK_CATEGORIES,
  CITY_COORDINATES,
  LANGUAGE_OPTIONS,
} from '@/lib/validation/listing';

interface WantedRequestFormProps {
  isConfigured: boolean;
  isAuthenticated: boolean;
}

export function WantedRequestForm({
  isConfigured,
  isAuthenticated,
}: WantedRequestFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] = useState<string>(BOOK_CATEGORIES[0]);
  const [language, setLanguage] = useState<string>(LANGUAGE_OPTIONS[0]);
  const [edition, setEdition] = useState('');
  const [pref, setPref] = useState<'buy' | 'rent' | 'swap' | 'any'>('buy');
  const [budget, setBudget] = useState('');
  const [city, setCity] = useState('Pune');
  const [pickupArea, setPickupArea] = useState('');
  const [lat, setLat] = useState(CITY_COORDINATES.Pune.lat);
  const [lng, setLng] = useState(CITY_COORDINATES.Pune.lng);
  const [radiusKm, setRadiusKm] = useState('15');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isConfigured || !isAuthenticated) {
      setError(
        !isConfigured
          ? 'Wanted request posting is temporarily unavailable. Please try again shortly.'
          : 'Please log in to post a wanted book request.',
      );
      return;
    }

    setSubmitting(true);
    const res = await createWantedRequestAction({
      title,
      author,
      isbn: isbn.replace(/[-\s]/g, ''),
      category,
      language,
      edition_preference: edition,
      transaction_preference: pref,
      budget: budget ? Number(budget) : null,
      pickup_area: pickupArea,
      city,
      lat,
      lng,
      radius_km: Number(radiusKm) || 15,
      notes,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not post wanted request.');
      return;
    }

    setTitle('');
    setAuthor('');
    setIsbn('');
    setEdition('');
    setBudget('');
    setPickupArea('');
    setNotes('');
    setOpen(false);
    setSuccess('Your wanted book request is now live!');
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          {open ? 'Hide Request Form' : 'Post a Wanted Book'}
        </button>
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-primary-soft/60 px-4 py-3 text-xs font-medium text-navy">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <span>{success}</span>
        </div>
      )}

      {open && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-border bg-surface p-6"
        >
          <h2 className="text-lg font-bold text-navy">Request a Book You&apos;re Looking For</h2>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="w-title" className="block text-xs font-semibold text-navy">
                Book Title or Topic *
              </label>
              <input
                id="w-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Dune, Atomic Habits, or Class 12 NCERT Chemistry"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              />
            </div>

            <div>
              <label htmlFor="w-author" className="block text-xs font-semibold text-navy">
                Author (optional)
              </label>
              <input
                id="w-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              />
            </div>

            <div>
              <label htmlFor="w-isbn" className="block text-xs font-semibold text-navy">
                ISBN (optional)
              </label>
              <input
                id="w-isbn"
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              />
            </div>

            <div>
              <label htmlFor="w-category" className="block text-xs font-semibold text-navy">
                Category
              </label>
              <select
                id="w-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              >
                {BOOK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="w-lang" className="block text-xs font-semibold text-navy">
                Language
              </label>
              <select
                id="w-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="w-pref" className="block text-xs font-semibold text-navy">
                Preferred Transaction
              </label>
              <select
                id="w-pref"
                value={pref}
                onChange={(e) => setPref(e.target.value as 'buy' | 'rent' | 'swap' | 'any')}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              >
                <option value="buy">Buy</option>
                <option value="rent">Rent</option>
                <option value="swap">Swap</option>
                <option value="any">Any (Buy / Rent / Swap)</option>
              </select>
            </div>

            <div>
              <label htmlFor="w-budget" className="block text-xs font-semibold text-navy">
                Target Budget (₹, optional)
              </label>
              <input
                id="w-budget"
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-navy">
                Find Area on Map (optional)
              </label>
              <LocationSearchInput
                onSelect={(place: GeocodePlace) => {
                  setCity(place.city);
                  setPickupArea(place.area);
                  setLat(place.lat);
                  setLng(place.lng);
                }}
                placeholder="Search any city, area, or PIN code..."
                className="mt-1"
              />
            </div>

            <div>
              <label htmlFor="w-city" className="block text-xs font-semibold text-navy">
                City *
              </label>
              <input
                id="w-city"
                type="text"
                required
                list="wanted-cities"
                value={city}
                onChange={(e) => {
                  const next = e.target.value;
                  setCity(next);
                  const preset = CITY_COORDINATES[next];
                  if (preset) {
                    setLat(preset.lat);
                    setLng(preset.lng);
                  }
                }}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              />
              <datalist id="wanted-cities">
                {Object.keys(CITY_COORDINATES).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="w-area" className="block text-xs font-semibold text-navy">
                Locality / Neighborhood *
              </label>
              <input
                id="w-area"
                type="text"
                required
                value={pickupArea}
                onChange={(e) => setPickupArea(e.target.value)}
                placeholder="e.g. Koramangala / Kothrud"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              />
            </div>

            <div>
              <label htmlFor="w-edition" className="block text-xs font-semibold text-navy">
                Edition Preference (optional)
              </label>
              <input
                id="w-edition"
                type="text"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder="e.g. Paperback, 2023+"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              />
            </div>

            <div>
              <label htmlFor="w-radius" className="block text-xs font-semibold text-navy">
                Search Radius (km)
              </label>
              <input
                id="w-radius"
                type="number"
                min={1}
                max={200}
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="w-notes" className="block text-xs font-semibold text-navy">
                Notes
              </label>
              <textarea
                id="w-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Condition expectations, books you can swap, or meetup preferences..."
                className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-sm text-navy"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Publish Wanted Request
          </button>
        </form>
      )}
    </div>
  );
}
