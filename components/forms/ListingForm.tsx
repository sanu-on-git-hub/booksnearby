'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  GraduationCap,
  ImagePlus,
  Loader2,
  MapPin,
  Trash2,
} from 'lucide-react';
import { createListingAction, updateListingAction } from '@/app/sell/actions';
import type { GeocodePlace } from '@/app/api/geocode/route';
import { BookCard } from '@/components/books/BookCard';
import { LocationSearchInput } from '@/components/maps/LocationSearchInput';
import { compressBookPhoto, type CompressedImageResult } from '@/lib/images/compress';
import { createClient } from '@/lib/supabase/client';
import {
  BOARD_OPTIONS,
  BOOK_CATEGORIES,
  CITY_COORDINATES,
  EDUCATION_LEVEL_OPTIONS,
  LANGUAGE_OPTIONS,
  PICKUP_DELIVERY_OPTIONS,
  SUBJECT_OPTIONS,
} from '@/lib/validation/listing';
import {
  CONDITION_DESCRIPTIONS,
  CONDITION_LABELS,
  PICKUP_DELIVERY_LABELS,
  type ListingCondition,
  type ListingType,
  type PickupDeliveryOption,
} from '@/types/domain';

export interface ListingFormInitialData {
  id: string;
  title: string;
  author: string;
  isbn: string;
  publisher: string;
  edition: string;
  category: string;
  language: string;
  class_grade: string;
  board: string;
  subject?: string;
  condition: ListingCondition;
  listing_type: ListingType;
  sale_price: number | null;
  rental_price: number | null;
  rental_period_days: number;
  deposit_amount: number;
  swap_preferences: string;
  pickup_delivery: PickupDeliveryOption;
  available_qty: number;
  description: string;
  city: string;
  pickup_area: string;
}

interface ListingFormProps {
  isConfigured: boolean;
  userId: string | null;
  defaultCity?: string;
  prefillTitle?: string;
  mode?: 'create' | 'edit';
  initialData?: ListingFormInitialData;
}

const TRANSACTION_CARDS: {
  id: ListingType;
  title: string;
  hint: string;
}[] = [
  { id: 'sale', title: 'Sell', hint: 'One-time cash or UPI sale' },
  { id: 'rent', title: 'Rent / Lend', hint: 'Monthly fee + optional deposit' },
  { id: 'both', title: 'Sell or Rent', hint: 'Give readers either choice' },
  { id: 'swap', title: 'Swap', hint: 'Trade for another book' },
  { id: 'donate', title: 'Donate (Free)', hint: 'Give away for ₹0' },
];

const ListingAreaMap = dynamic(
  () => import('@/components/maps/NearbyMap').then((mod) => mod.NearbyMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[220px] items-center justify-center rounded-2xl border border-border bg-background text-xs text-muted">
        Loading map preview...
      </div>
    ),
  },
);

export function ListingForm({
  isConfigured,
  userId,
  defaultCity = 'Pune',
  prefillTitle = '',
  mode = 'create',
  initialData,
}: ListingFormProps) {
  const router = useRouter();
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const cityName = initialData?.city ?? defaultCity;
  const initialCoords = CITY_COORDINATES[cityName] ?? CITY_COORDINATES.Pune;

  const [photos, setPhotos] = useState<CompressedImageResult[]>([]);
  const [compressing, setCompressing] = useState(false);

  const [title, setTitle] = useState(initialData?.title ?? prefillTitle);
  const [author, setAuthor] = useState(initialData?.author ?? '');
  const [isbn, setIsbn] = useState(initialData?.isbn ?? '');
  const [publisher, setPublisher] = useState(initialData?.publisher ?? '');
  const [edition, setEdition] = useState(initialData?.edition ?? '');
  const [category, setCategory] = useState<string>(initialData?.category ?? BOOK_CATEGORIES[0]);
  const [language, setLanguage] = useState<string>(initialData?.language ?? LANGUAGE_OPTIONS[0]);
  const [classGrade, setClassGrade] = useState<string>(
    initialData?.class_grade ?? EDUCATION_LEVEL_OPTIONS[0],
  );
  const [board, setBoard] = useState<string>(initialData?.board ?? BOARD_OPTIONS[0]);
  const [subject, setSubject] = useState<string>(initialData?.subject ?? SUBJECT_OPTIONS[0]);
  const [condition, setCondition] = useState<ListingCondition>(initialData?.condition ?? 'good');
  const [listingType, setListingType] = useState<ListingType>(
    initialData?.listing_type ?? 'sale',
  );

  const [salePrice, setSalePrice] = useState(
    initialData?.sale_price !== null && initialData?.sale_price !== undefined
      ? String(initialData.sale_price)
      : '250',
  );
  const [rentalPrice, setRentalPrice] = useState(
    initialData?.rental_price !== null && initialData?.rental_price !== undefined
      ? String(initialData.rental_price)
      : '80',
  );
  const [rentalDays, setRentalDays] = useState(String(initialData?.rental_period_days ?? 30));
  const [depositAmount, setDepositAmount] = useState(String(initialData?.deposit_amount ?? 200));
  const [swapPreferences, setSwapPreferences] = useState(initialData?.swap_preferences ?? '');
  const [pickupDelivery, setPickupDelivery] = useState<PickupDeliveryOption>(
    initialData?.pickup_delivery ?? 'pickup',
  );
  const [availableQty, setAvailableQty] = useState(String(initialData?.available_qty ?? 1));
  const [description, setDescription] = useState(initialData?.description ?? '');

  const [city, setCity] = useState(cityName);
  const [pickupArea, setPickupArea] = useState(initialData?.pickup_area ?? '');
  const [lat, setLat] = useState(initialCoords.lat);
  const [lng, setLng] = useState(initialCoords.lng);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const [showPreview, setShowPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAcademicCategory =
    category === 'Academic & Textbooks' ||
    category === 'Competitive Exams' ||
    category === 'Science & Technology';

  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const remaining = 4 - photos.length;
    if (remaining <= 0) {
      setError('You can upload a maximum of 4 photos per book listing.');
      return;
    }

    const selected = Array.from(fileList).slice(0, remaining);
    setCompressing(true);
    try {
      const compressed = await Promise.all(selected.map((f) => compressBookPhoto(f)));
      setPhotos((prev) => [...prev, ...compressed]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process photo.');
    } finally {
      setCompressing(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  }

  function removePhoto(idx: number) {
    setPhotos((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  }

  function handleCityChange(nextCity: string) {
    setCity(nextCity);
    const preset = CITY_COORDINATES[nextCity];
    if (preset) {
      setLat(preset.lat);
      setLng(preset.lng);
      setGpsStatus(`Approximate center set to ${nextCity} (fuzzed on save)`);
    }
  }

  function handlePlaceSelect(place: GeocodePlace) {
    setCity(place.city);
    setPickupArea(place.area);
    setLat(place.lat);
    setLng(place.lng);
    setGpsStatus(`Selected "${place.label}" — saved coordinates will be fuzzed (~400m) for privacy.`);
  }

  function detectLocation() {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported by your browser. Search your area below.');
      return;
    }
    setGpsStatus('Detecting approximate location...');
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
            setCity(json.place.city);
            setPickupArea(json.place.area);
            setGpsStatus(
              `Detected "${json.place.label}". Exact coordinates will be fuzzed (~400m) for privacy.`,
            );
            return;
          }
        } catch {
          // Keep coordinates only
        }
        setGpsStatus('Location captured. Exact coordinates will be fuzzed (~400m) for privacy.');
      },
      () => {
        setGpsStatus('Location permission denied. Search your neighborhood or enter your city below.');
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }

  async function handleSubmit(status: 'active' | 'draft') {
    setError(null);

    if (!isConfigured || !userId) {
      setError(
        !isConfigured
          ? 'Supabase is not configured yet. Connect .env.local to publish live listings.'
          : 'Please log in before publishing a listing.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const uploadedImages: { storage_path: string; public_url: string }[] = [];

      if (mode === 'create') {
        for (let i = 0; i < photos.length; i++) {
          const photo = photos[i];
          const ext = photo.file.type === 'image/webp' ? 'webp' : 'jpg';
          const storagePath = `${userId}/${Date.now()}-${i}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from('listing-photos')
            .upload(storagePath, photo.file, {
              cacheControl: '31536000',
              contentType: photo.file.type,
              upsert: false,
            });

          if (uploadError) {
            throw new Error(`Photo upload failed: ${uploadError.message}`);
          }

          const {
            data: { publicUrl },
          } = supabase.storage.from('listing-photos').getPublicUrl(storagePath);

          uploadedImages.push({ storage_path: storagePath, public_url: publicUrl });
        }
      }

      const payload = {
        title,
        author,
        isbn: isbn.replace(/[-\s]/g, ''),
        publisher,
        edition,
        category,
        language,
        class_grade: classGrade,
        board,
        subject,
        condition,
        listing_type: listingType,
        sale_price:
          listingType === 'donate'
            ? 0
            : listingType === 'sale' || listingType === 'both'
              ? Number(salePrice) || 0
              : null,
        rental_price:
          listingType === 'rent' || listingType === 'both' ? Number(rentalPrice) || 0 : null,
        rental_period_days: Number(rentalDays) || 30,
        deposit_amount:
          listingType === 'rent' || listingType === 'both' ? Number(depositAmount) || 0 : 0,
        swap_preferences: listingType === 'swap' ? swapPreferences : '',
        pickup_delivery: pickupDelivery,
        available_qty: Number(availableQty) || 1,
        description,
        pickup_area: pickupArea,
        city,
        lat,
        lng,
        status,
        images: uploadedImages,
      };

      const result =
        mode === 'edit' && initialData
          ? await updateListingAction(initialData.id, payload)
          : await createListingAction(payload);

      if (!result.ok || !result.listingId) {
        setError(result.error ?? 'Could not save listing.');
        return;
      }

      router.push(`/books/${result.listingId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error saving listing.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {!isConfigured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>Preview mode:</strong> Test photo compression (with EXIF GPS stripping),
            categories, classes, and card preview below. Add Supabase credentials in{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code> to publish live.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Photos */}
      {mode === 'create' && (
        <section className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-navy">1. Add Book Photos</h2>
              <p className="text-xs text-muted">
                Up to 4 clear photos (front, back, inside pages). EXIF GPS location is stripped
                automatically.
              </p>
            </div>
            <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
              {photos.length} / 4
            </span>
          </div>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={compressing || photos.length >= 4}
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-dashed border-primary/50 bg-primary-soft/40 px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft disabled:opacity-50"
            >
              {compressing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              Choose Photos
            </button>
            <button
              type="button"
              disabled={compressing || photos.length >= 4}
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-primary disabled:opacity-50"
            >
              <Camera className="h-4 w-4 text-primary" />
              Take Photo
            </button>
          </div>

          {photos.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {photos.map((photo, idx) => (
                <div
                  key={photo.previewUrl}
                  className="group relative overflow-hidden rounded-xl border border-border bg-background"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.previewUrl}
                    alt={`Book preview ${idx + 1}`}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="flex items-center justify-between px-2 py-1 text-[11px] text-muted">
                    <span>{(photo.compressedBytes / 1024).toFixed(0)} KB</span>
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      className="text-red-600 hover:text-red-800"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 2. Book Details */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold text-navy">2. About the Book</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="book-title" className="block text-sm font-medium text-navy">
              Book Title *
            </label>
            <input
              id="book-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Project Hail Mary, Atomic Habits, or Class 12 NCERT Physics"
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-author" className="block text-sm font-medium text-navy">
              Author(s)
            </label>
            <input
              id="book-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g. Andy Weir"
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-isbn" className="block text-sm font-medium text-navy">
              ISBN (optional)
            </label>
            <input
              id="book-isbn"
              type="text"
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              placeholder="10 or 13 digits"
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-category" className="block text-sm font-medium text-navy">
              Category / Genre *
            </label>
            <select
              id="book-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
            >
              {BOOK_CATEGORIES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="book-language" className="block text-sm font-medium text-navy">
              Language *
            </label>
            <select
              id="book-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Adaptive Academic / Class / Board / Subject / Edition section */}
        <details open={isAcademicCategory || mode === 'edit'} className="mt-5 rounded-xl border border-border bg-background p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-navy">
            <span className="inline-flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-primary" />
              Class, Board, Subject &amp; Edition Details (Recommended for textbooks &amp; exams)
            </span>
            <span className="text-xs font-medium text-primary">Toggle</span>
          </summary>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="book-class" className="block text-xs font-semibold text-navy">
                Class / Reader Level
              </label>
              <select
                id="book-class"
                value={classGrade}
                onChange={(e) => setClassGrade(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy"
              >
                {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="book-board" className="block text-xs font-semibold text-navy">
                Board / Format
              </label>
              <select
                id="book-board"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy"
              >
                {BOARD_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="book-subject" className="block text-xs font-semibold text-navy">
                Subject / Topic
              </label>
              <select
                id="book-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy"
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="book-edition" className="block text-xs font-semibold text-navy">
                Edition / Year
              </label>
              <input
                id="book-edition"
                type="text"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder="e.g. 2024 / 7th Edition"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="book-publisher" className="block text-xs font-semibold text-navy">
                Publisher
              </label>
              <input
                id="book-publisher"
                type="text"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="e.g. Penguin, NCERT, O'Reilly"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy"
              />
            </div>
          </div>
        </details>

        {/* Visual Condition Selector */}
        <div className="mt-5">
          <p className="text-sm font-medium text-navy">Condition Grade *</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-5">
            {(Object.keys(CONDITION_LABELS) as ListingCondition[]).map((key) => {
              const selected = condition === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCondition(key)}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    selected
                      ? 'border-primary bg-primary-soft/60 ring-1 ring-primary'
                      : 'border-border bg-background hover:border-primary/40'
                  }`}
                >
                  <p className="text-xs font-bold text-navy">{CONDITION_LABELS[key]}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted">
                    {CONDITION_DESCRIPTIONS[key]}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="book-description" className="block text-sm font-medium text-navy">
            Notes for Readers (optional)
          </label>
          <textarea
            id="book-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mention binding condition, highlights, bundle details, or why you enjoyed it..."
            className="mt-1.5 w-full rounded-xl border border-border bg-background p-3.5 text-sm text-navy focus:border-primary focus:outline-none"
          />
        </div>
      </section>

      {/* 3. Transaction Type & Terms */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold text-navy">3. How would you like to pass it on?</h2>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-5">
          {TRANSACTION_CARDS.map((card) => {
            const active = listingType === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setListingType(card.id)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-navy bg-navy text-white'
                    : 'border-border bg-background text-navy hover:border-primary'
                }`}
              >
                <p className="text-sm font-bold">{card.title}</p>
                <p className={`mt-0.5 text-[11px] ${active ? 'text-slate-300' : 'text-muted'}`}>
                  {card.hint}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(listingType === 'sale' || listingType === 'both') && (
            <div>
              <label htmlFor="sale-price" className="block text-sm font-medium text-navy">
                Selling Price (₹) *
              </label>
              <input
                id="sale-price"
                type="number"
                min={0}
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
              />
            </div>
          )}

          {(listingType === 'rent' || listingType === 'both') && (
            <>
              <div>
                <label htmlFor="rental-price" className="block text-sm font-medium text-navy">
                  Rental Fee (₹) *
                </label>
                <input
                  id="rental-price"
                  type="number"
                  min={0}
                  value={rentalPrice}
                  onChange={(e) => setRentalPrice(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="rental-days" className="block text-sm font-medium text-navy">
                  Duration (days)
                </label>
                <input
                  id="rental-days"
                  type="number"
                  min={1}
                  max={365}
                  value={rentalDays}
                  onChange={(e) => setRentalDays(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="deposit-amount" className="block text-sm font-medium text-navy">
                  Deposit (₹, optional)
                </label>
                <input
                  id="deposit-amount"
                  type="number"
                  min={0}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
                />
              </div>
            </>
          )}

          {listingType === 'swap' && (
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="swap-prefs" className="block text-sm font-medium text-navy">
                What would you like to swap for? (optional)
              </label>
              <input
                id="swap-prefs"
                type="text"
                value={swapPreferences}
                onChange={(e) => setSwapPreferences(e.target.value)}
                placeholder="e.g. Sci-fi novels, Agatha Christie mysteries, or open to offers"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
              />
            </div>
          )}

          {listingType === 'donate' && (
            <div className="sm:col-span-2 lg:col-span-3 flex items-center rounded-xl border border-emerald-200 bg-primary-soft/50 px-4 py-3 text-xs font-medium text-navy">
              Free Donation — no payment may be demanded for donation listings.
            </div>
          )}

          <div>
            <label htmlFor="qty" className="block text-sm font-medium text-navy">
              Copies Available
            </label>
            <input
              id="qty"
              type="number"
              min={1}
              max={50}
              value={availableQty}
              onChange={(e) => setAvailableQty(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 4. Approximate Location & Pickup */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-navy">4. Pickup Area &amp; Handoff</h2>
            <p className="text-xs text-muted">
              Never enter your exact home address. Coordinates are fuzzed (~400m) for safety.
            </p>
          </div>
          <button
            type="button"
            onClick={detectLocation}
            className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary-soft/60 px-3.5 py-2 text-xs font-semibold text-primary hover:bg-primary-soft"
          >
            <MapPin className="h-3.5 w-3.5" />
            Use My Location
          </button>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-navy">
            Search Area on Map (OpenStreetMap)
          </label>
          <LocationSearchInput
            onSelect={handlePlaceSelect}
            placeholder="Type your neighborhood, city, or PIN code (e.g. Koramangala, Indore, 400050)..."
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="city" className="block text-sm font-medium text-navy">
              City / Town *
            </label>
            <input
              id="city"
              type="text"
              required
              list="booksnearby-cities"
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              placeholder="e.g. Pune, Indore, Jaipur"
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
            />
            <datalist id="booksnearby-cities">
              {Object.keys(CITY_COORDINATES).map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="pickup-area" className="block text-sm font-medium text-navy">
              Locality / Public Landmark *
            </label>
            <input
              id="pickup-area"
              type="text"
              required
              value={pickupArea}
              onChange={(e) => setPickupArea(e.target.value)}
              placeholder="e.g. Indiranagar Metro / Library"
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pickup-delivery" className="block text-sm font-medium text-navy">
              Pickup / Delivery
            </label>
            <select
              id="pickup-delivery"
              value={pickupDelivery}
              onChange={(e) => setPickupDelivery(e.target.value as PickupDeliveryOption)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-navy focus:border-primary focus:outline-none"
            >
              {PICKUP_DELIVERY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {PICKUP_DELIVERY_LABELS[opt]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {gpsStatus && <p className="mt-2.5 text-xs text-primary">{gpsStatus}</p>}

        <div className="mt-4">
          <ListingAreaMap
            centerLat={lat}
            centerLng={lng}
            radiusKm={2}
            listings={[]}
            heightClass="h-[220px]"
            caption="Approximate pickup zone preview — your exact address is never published."
          />
        </div>
      </section>

      {/* Preview Toggle */}
      {showPreview && (
        <section className="rounded-2xl border border-primary/30 bg-primary-soft/30 p-6">
          <h3 className="text-sm font-bold text-navy">Listing Card Preview</h3>
          <div className="mt-4 max-w-xs">
            <BookCard
              isPreview
              listing={{
                id: initialData?.id ?? 'preview',
                owner_id: userId ?? 'preview',
                owner_name: 'You',
                owner_rating: 0,
                title: title || 'Untitled Book',
                author: author || null,
                isbn: isbn || null,
                edition: edition || null,
                category,
                language,
                class_grade: classGrade,
                board,
                subject,
                condition,
                listing_type: listingType,
                sale_price:
                  listingType === 'donate'
                    ? 0
                    : listingType === 'sale' || listingType === 'both'
                      ? Number(salePrice) || 0
                      : null,
                rental_price:
                  listingType === 'rent' || listingType === 'both'
                    ? Number(rentalPrice) || 0
                    : null,
                rental_period_days: Number(rentalDays) || 30,
                deposit_amount: Number(depositAmount) || 0,
                swap_preferences: swapPreferences || null,
                pickup_delivery: pickupDelivery,
                pickup_area: pickupArea || 'Neighborhood',
                city,
                distance_km: 0.4,
                primary_image_url: photos[0]?.previewUrl ?? null,
                created_at: '2026-12-01T00:00:00.000Z',
              }}
            />
          </div>
        </section>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-navy hover:border-primary"
        >
          <Eye className="h-4 w-4" />
          {showPreview ? 'Hide Preview' : 'Preview Listing'}
        </button>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('draft')}
            className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-navy hover:bg-background disabled:opacity-60"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('active')}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {mode === 'edit' ? 'Save Changes' : 'Publish Listing'}
          </button>
        </div>
      </div>
    </div>
  );
}
