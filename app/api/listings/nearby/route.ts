import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SAMPLE_LISTINGS } from '@/lib/data/sample-listings';
import { haversineDistanceKm } from '@/lib/location/privacy';
import { createClient } from '@/lib/supabase/server';
import type { BookListingCard } from '@/types/domain';

const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius_km: z.coerce.number().min(0.25).max(200).default(15),
  q: z.string().trim().max(120).optional(),
  type: z.enum(['all', 'sale', 'rent', 'swap', 'donate']).default('all'),
  category: z.string().trim().max(80).optional(),
  class_grade: z.string().trim().max(80).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = nearbyQuerySchema.safeParse({
    lat: searchParams.get('lat'),
    lng: searchParams.get('lng'),
    radius_km: searchParams.get('radius_km') ?? 15,
    q: searchParams.get('q') ?? undefined,
    type: searchParams.get('type') ?? 'all',
    category: searchParams.get('category') ?? undefined,
    class_grade: searchParams.get('class_grade') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid coordinates or search parameters.' },
      { status: 400 },
    );
  }

  const { lat, lng, radius_km, q, type, category, class_grade } = parsed.data;
  const supabase = await createClient();

  if (supabase) {
    const { data, error } = await supabase.rpc('search_nearby_listings', {
      p_lat: lat,
      p_lng: lng,
      p_radius_km: radius_km,
      p_query: q || null,
      p_listing_type: type === 'all' ? null : type,
      p_class_grade: class_grade || null,
      p_category: category || null,
      p_sort: 'nearest',
      p_limit: 40,
      p_offset: 0,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      listings: (data ?? []) as BookListingCard[],
      isPreview: false,
    });
  }

  const listings = SAMPLE_LISTINGS.map((item) => {
    const distance_km =
      item.lat != null && item.lng != null
        ? haversineDistanceKm(lat, lng, item.lat, item.lng)
        : item.distance_km;
    return { ...item, distance_km };
  })
    .filter((item) => {
      if (type !== 'all') {
        if (type === 'sale' || type === 'rent') {
          if (item.listing_type !== type && item.listing_type !== 'both') return false;
        } else if (item.listing_type !== type) {
          return false;
        }
      }
      if (category && (item.category ?? item.subject ?? '') !== category) {
        return false;
      }
      if (class_grade && (item.class_grade ?? '') !== class_grade) {
        return false;
      }
      if (q) {
        const needle = q.toLowerCase();
        const hay = `${item.title} ${item.author ?? ''} ${item.category ?? ''} ${item.subject ?? ''} ${item.isbn ?? ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return item.distance_km === null || item.distance_km <= radius_km;
    })
    .sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));

  return NextResponse.json({ listings, isPreview: true });
}
