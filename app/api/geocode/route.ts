import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SUPPORT_EMAIL } from '@/lib/config/site';
import { haversineDistanceKm } from '@/lib/location/privacy';
import { CITY_COORDINATES } from '@/lib/validation/listing';

export interface GeocodePlace {
  label: string;
  city: string;
  area: string;
  lat: number;
  lng: number;
  source: 'osm' | 'photon' | 'preset';
}

const forwardSchema = z.object({
  q: z.string().trim().min(2).max(120),
});

const reverseSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

const USER_AGENT = `BooksNearbyMe/1.0 (${SUPPORT_EMAIL})`;

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state_district?: string;
    state?: string;
    district?: string;
    suburb?: string;
    locality?: string;
    postcode?: string;
    country?: string;
  };
}

interface NominatimItem {
  lat?: string;
  lon?: string;
  display_name?: string;
  name?: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    city_district?: string;
    road?: string;
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state_district?: string;
    state?: string;
    postcode?: string;
  };
}

function matchPresetCities(q: string): GeocodePlace[] {
  const lower = q.toLowerCase();
  return Object.entries(CITY_COORDINATES)
    .filter(([city]) => city.toLowerCase().includes(lower))
    .map(([city, coords]) => ({
      label: `${city}, India`,
      city,
      area: `${city} Center`,
      lat: coords.lat,
      lng: coords.lng,
      source: 'preset' as const,
    }));
}

function nearestPresetCity(lat: number, lng: number): string {
  let best = 'Your Area';
  let bestDist = Infinity;
  for (const [city, coords] of Object.entries(CITY_COORDINATES)) {
    const d = haversineDistanceKm(lat, lng, coords.lat, coords.lng);
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  return bestDist <= 80 ? best : 'Your Area';
}

function formatPhotonFeature(f: PhotonFeature): GeocodePlace | null {
  const coords = f.geometry?.coordinates;
  if (!coords || coords.length < 2) return null;
  const [lng, lat] = coords;
  const p = f.properties ?? {};
  const city = p.city ?? p.town ?? p.village ?? p.state_district ?? p.county ?? p.name ?? '';
  const area =
    p.suburb ??
    p.locality ??
    p.district ??
    (p.name && p.name !== city ? p.name : '') ??
    city;
  const parts = [p.name, p.suburb ?? p.locality, city !== p.name ? city : '', p.state, p.postcode]
    .filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);
  const resolvedCity = (city || p.state || 'Local').trim();
  const resolvedArea = (area || resolvedCity).trim();

  return {
    label: parts.join(', ') || resolvedCity,
    city: resolvedCity,
    area: resolvedArea,
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    source: 'photon',
  };
}

function formatNominatimItem(item: NominatimItem): GeocodePlace | null {
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const addr = item.address ?? {};
  const city =
    addr.city ??
    addr.town ??
    addr.village ??
    addr.state_district ??
    addr.county ??
    item.name ??
    'Local';
  const area =
    addr.suburb ??
    addr.neighbourhood ??
    addr.quarter ??
    addr.city_district ??
    addr.road ??
    item.name ??
    city;

  const shortParts = [area, city !== area ? city : '', addr.state]
    .filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);

  return {
    label: shortParts.join(', ') || item.display_name || city,
    city: city.trim(),
    area: area.trim(),
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    source: 'osm',
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');
  const rawLat = searchParams.get('lat');
  const rawLng = searchParams.get('lng');

  // Reverse geocoding (lat + lng -> human-readable neighborhood + city)
  if (rawLat !== null && rawLng !== null) {
    const parsed = reverseSchema.safeParse({ lat: rawLat, lng: rawLng });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
    }
    const { lat, lng } = parsed.data;

    try {
      const osmUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`;
      const res = await fetch(osmUrl, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4500),
      });
      if (res.ok) {
        const data = (await res.json()) as NominatimItem;
        const formatted = formatNominatimItem(data);
        if (formatted) {
          return NextResponse.json(
            { place: formatted },
            { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
          );
        }
      }
    } catch {
      // Fallback below
    }

    try {
      const photonUrl = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`;
      const res = await fetch(photonUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(4500),
      });
      if (res.ok) {
        const json = (await res.json()) as { features?: PhotonFeature[] };
        const formatted = json.features?.[0] ? formatPhotonFeature(json.features[0]) : null;
        if (formatted) {
          return NextResponse.json(
            { place: formatted },
            { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
          );
        }
      }
    } catch {
      // Fallback below
    }

    const fallbackCity = nearestPresetCity(lat, lng);
    return NextResponse.json({
      place: {
        label: fallbackCity,
        city: fallbackCity,
        area: 'Nearby Landmark',
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
        source: 'preset',
      } satisfies GeocodePlace,
    });
  }

  // Forward geocoding (text query -> matching places)
  const parsed = forwardSchema.safeParse({ q: q ?? '' });
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter at least 2 characters to search.' }, { status: 400 });
  }
  const query = parsed.data.q;
  const presetMatches = matchPresetCities(query);

  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&lang=en`;
    const res = await fetch(photonUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const json = (await res.json()) as { features?: PhotonFeature[] };
      const places = (json.features ?? [])
        .map(formatPhotonFeature)
        .filter((x): x is GeocodePlace => x !== null);
      if (places.length > 0) {
        return NextResponse.json(
          { places },
          { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
        );
      }
    }
  } catch {
    // Fallback to Nominatim below
  }

  try {
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`;
    const res = await fetch(nominatimUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const items = (await res.json()) as NominatimItem[];
      const places = items
        .map(formatNominatimItem)
        .filter((x): x is GeocodePlace => x !== null);
      if (places.length > 0) {
        return NextResponse.json(
          { places },
          { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
        );
      }
    }
  } catch {
    // Fallback to presets
  }

  return NextResponse.json({ places: presetMatches });
}
