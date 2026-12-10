'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { List, Loader2, Map as MapIcon, MapPin, Navigation, Search } from 'lucide-react';
import { BookCard } from '@/components/books/BookCard';
import { LocationSearchInput } from '@/components/maps/LocationSearchInput';
import type { GeocodePlace } from '@/app/api/geocode/route';
import {
  BOOK_CATEGORIES,
  CITY_COORDINATES,
  EDUCATION_LEVEL_OPTIONS,
} from '@/lib/validation/listing';
import type { BookListingCard } from '@/types/domain';

const NearbyMap = dynamic(
  () => import('@/components/maps/NearbyMap').then((mod) => mod.NearbyMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[420px] items-center justify-center rounded-2xl border border-border bg-surface text-sm text-muted">
        Loading OpenStreetMap view...
      </div>
    ),
  },
);

const RADIUS_OPTIONS = [
  { label: 'Within 500 m', value: 0.5 },
  { label: 'Within 1 km', value: 1 },
  { label: 'Within 2 km', value: 2 },
  { label: 'Within 5 km', value: 5 },
  { label: 'Within 10 km', value: 10 },
  { label: 'Within 15 km', value: 15 },
  { label: 'Within 25 km', value: 25 },
  { label: 'Within 50 km', value: 50 },
  { label: 'Within 100 km', value: 100 },
];

function formatRadiusText(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km} km`;
}

export function NearbyExplorer({ initialQuery = '' }: { initialQuery?: string }) {
  const [selectedCity, setSelectedCity] = useState('Pune');
  const [lat, setLat] = useState(CITY_COORDINATES.Pune.lat);
  const [lng, setLng] = useState(CITY_COORDINATES.Pune.lng);
  const [radiusKm, setRadiusKm] = useState(15);
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<'all' | 'sale' | 'rent' | 'swap'>('all');
  const [category, setCategory] = useState('');
  const [classGrade, setClassGrade] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  const [listings, setListings] = useState<BookListingCard[]>([]);
  const [isPreview, setIsPreview] = useState(false);
  const [settledKey, setSettledKey] = useState('');
  const [locationNote, setLocationNote] = useState('Showing books near Pune');

  const requestKey = `${lat}|${lng}|${radiusKm}|${query.trim()}|${type}|${category}|${classGrade}`;
  const loading = settledKey !== requestKey;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      radius_km: String(radiusKm),
      type,
    });
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    if (classGrade) params.set('class_grade', classGrade);

    fetch(`/api/listings/nearby?${params.toString()}`)
      .then((res) => res.json())
      .then((json: { listings?: BookListingCard[]; isPreview?: boolean }) => {
        if (cancelled) return;
        setListings(json.listings ?? []);
        setIsPreview(Boolean(json.isPreview));
        setSettledKey(requestKey);
      })
      .catch(() => {
        if (!cancelled) setSettledKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [lat, lng, radiusKm, query, type, category, classGrade, requestKey]);

  function handleCitySelect(city: string) {
    setSelectedCity(city);
    const coords = CITY_COORDINATES[city];
    if (coords) {
      setLat(coords.lat);
      setLng(coords.lng);
      setLocationNote(`Showing books within ${formatRadiusText(radiusKm)} of ${city}`);
    }
  }

  function handlePlaceSelect(place: GeocodePlace) {
    setSelectedCity(place.city);
    setLat(place.lat);
    setLng(place.lng);
    setLocationNote(`Showing books within ${formatRadiusText(radiusKm)} of ${place.label}`);
  }

  async function handleMapPick(nextLat: number, nextLng: number) {
    setLat(nextLat);
    setLng(nextLng);
    setLocationNote(`Updating books within ${formatRadiusText(radiusKm)} of selected pin...`);
    try {
      const res = await fetch(`/api/geocode?lat=${nextLat}&lng=${nextLng}`);
      const json = (await res.json()) as { place?: GeocodePlace };
      if (json.place) {
        setSelectedCity(json.place.city);
        setLocationNote(`Showing books within ${formatRadiusText(radiusKm)} of ${json.place.label}`);
        return;
      }
    } catch {
      // Fallback label below
    }
    setLocationNote(
      `Showing books within ${formatRadiusText(radiusKm)} of pin (${nextLat.toFixed(4)}, ${nextLng.toFixed(4)})`,
    );
  }

  function detectGps() {
    if (!navigator.geolocation) {
      setLocationNote('Browser geolocation unavailable — search a neighborhood or click the map.');
      return;
    }
    setLocationNote('Getting precise GPS location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(5));
        const nextLng = Number(pos.coords.longitude.toFixed(5));
        setLat(nextLat);
        setLng(nextLng);
        try {
          const res = await fetch(`/api/geocode?lat=${nextLat}&lng=${nextLng}`);
          const json = (await res.json()) as { place?: GeocodePlace };
          if (json.place) {
            setSelectedCity(json.place.city);
            setLocationNote(
              `Showing books within ${formatRadiusText(radiusKm)} of ${json.place.label} (±${Math.round(pos.coords.accuracy)} m GPS)`,
            );
            return;
          }
        } catch {
          // Keep generic label below
        }
        setLocationNote(`Showing books within ${formatRadiusText(radiusKm)} of your GPS location`);
      },
      () => {
        setLocationNote('Location access denied — search an area, click the map, or pick a city.');
      },
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 },
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={detectGps}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              <Navigation className="h-3.5 w-3.5" />
              Use My Location
            </button>

            <select
              aria-label="Quick city preset"
              value={CITY_COORDINATES[selectedCity] ? selectedCity : ''}
              onChange={(e) => {
                if (e.target.value) handleCitySelect(e.target.value);
              }}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
            >
              <option value="" disabled>
                {selectedCity || 'Select city'}
              </option>
              {Object.keys(CITY_COORDINATES).map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            <LocationSearchInput
              onSelect={handlePlaceSelect}
              placeholder="Search city, area, or PIN..."
              className="w-full sm:w-64"
            />

            <select
              aria-label="Search radius"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
            >
              {RADIUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex rounded-xl border border-border bg-background p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'list' ? 'bg-navy text-white' : 'text-muted hover:text-navy'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'map' ? 'bg-navy text-white' : 'text-muted hover:text-navy'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Title, author, ISBN, subject..."
              className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-navy focus:border-primary focus:outline-none"
            />
          </div>

          <select
            aria-label="Listing type"
            value={type}
            onChange={(e) => setType(e.target.value as 'all' | 'sale' | 'rent' | 'swap')}
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
          >
            <option value="all">Buy, Rent &amp; Swap</option>
            <option value="sale">For Sale Only</option>
            <option value="rent">For Rent Only</option>
            <option value="swap">Swap / Exchange</option>
          </select>

          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
          >
            <option value="">All Categories</option>
            {BOOK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Class or Level"
            value={classGrade}
            onChange={(e) => setClassGrade(e.target.value)}
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
          >
            <option value="">All Classes &amp; Levels</option>
            {EDUCATION_LEVEL_OPTIONS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            {locationNote}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-border bg-surface py-16 text-sm text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />
          Searching nearby books...
        </div>
      ) : viewMode === 'map' ? (
        <NearbyMap
          centerLat={lat}
          centerLng={lng}
          radiusKm={radiusKm}
          listings={listings}
          onLocationPick={handleMapPick}
        />
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-semibold text-navy">
            No books found within {formatRadiusText(radiusKm)}
          </p>
          <p className="mt-1 text-sm text-muted">
            {radiusKm <= 1
              ? 'Seller pins are privacy-fuzzed (~400 m), so try expanding to 1 km or 2 km, clearing filters, or switching areas above.'
              : 'Try increasing the search radius, clearing filters, or switching areas above.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {listings.map((item) => (
            <BookCard key={item.id} listing={item} isPreview={isPreview} />
          ))}
        </div>
      )}
    </div>
  );
}
