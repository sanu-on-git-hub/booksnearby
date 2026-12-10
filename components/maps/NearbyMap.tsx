'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { formatDistanceKm, formatINR } from '@/lib/location/privacy';
import type { BookListingCard } from '@/types/domain';

interface NearbyMapProps {
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  listings: BookListingCard[];
  heightClass?: string;
  caption?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getPopupPriceLabel(item: BookListingCard): string {
  if (item.listing_type === 'donate') return 'Free (Donate)';
  if (item.listing_type === 'swap') return 'Swap / Trade';
  if (item.sale_price !== null) return formatINR(item.sale_price);
  if (item.rental_price !== null) return `${formatINR(item.rental_price)} / ${item.rental_period_days}d`;
  return 'Available nearby';
}

export function NearbyMap({
  centerLat,
  centerLng,
  radiusKm,
  listings,
  heightClass = 'h-[420px]',
  caption = 'Pins represent approximate neighborhoods (~400m fuzzed) to protect reader privacy.',
}: NearbyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // User search radius circle
    L.circle([centerLat, centerLng], {
      radius: radiusKm * 1000,
      color: '#dc2626',
      fillColor: '#dc2626',
      fillOpacity: 0.08,
      weight: 1.5,
      dashArray: '4 4',
    }).addTo(group);

    // Search origin pin
    L.circleMarker([centerLat, centerLng], {
      radius: 7,
      color: '#111827',
      fillColor: '#111827',
      fillOpacity: 1,
      weight: 2,
    })
      .bindPopup('<strong>Selected search area</strong>')
      .addTo(group);

    // Approximate book area markers (fuzzed coordinates)
    listings.forEach((item) => {
      if (item.lat == null || item.lng == null) return;
      const priceLabel = getPopupPriceLabel(item);

      const popupHtml = `
        <div style="min-width:170px;font-family:system-ui,sans-serif;">
          <div style="font-weight:700;color:#111827;font-size:13px;margin-bottom:4px;">${escapeHtml(item.title)}</div>
          <div style="color:#b91c1c;font-weight:700;font-size:13px;margin-bottom:4px;">${escapeHtml(priceLabel)}</div>
          <div style="color:#52525b;font-size:11px;margin-bottom:6px;">${escapeHtml(item.pickup_area)} · ${escapeHtml(formatDistanceKm(item.distance_km))}</div>
          <a href="/books/${encodeURIComponent(item.id)}" style="color:#dc2626;font-weight:600;font-size:12px;text-decoration:underline;">View Book →</a>
        </div>
      `;

      L.circleMarker([item.lat, item.lng], {
        radius: 9,
        color: '#ffffff',
        fillColor: '#dc2626',
        fillOpacity: 0.94,
        weight: 2,
      })
        .bindPopup(popupHtml)
        .addTo(group);
    });

    const zoom = radiusKm <= 2 ? 14 : radiusKm <= 5 ? 13 : radiusKm <= 15 ? 12 : radiusKm <= 35 ? 11 : 10;
    map.setView([centerLat, centerLng], zoom);
  }, [centerLat, centerLng, radiusKm, listings]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div ref={containerRef} className={`${heightClass} w-full z-0`} />
      <div className="border-t border-border bg-background px-4 py-2 text-[11px] text-muted">
        {caption}
      </div>
    </div>
  );
}
