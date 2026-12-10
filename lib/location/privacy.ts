/**
 * Applies a light ~30-40 meter neighborhood offset so listing pins stay
 * accurate for 500 m / 1 km distance searches without exposing exact house numbers.
 */
export function fuzzCoordinates(lat: number, lng: number): { lat: number; lng: number } {
  const latOffset = (Math.random() - 0.5) * 0.0006; // ~ +/- 33m
  const lngOffset = (Math.random() - 0.5) * 0.0006;
  return {
    lat: Number((lat + latOffset).toFixed(5)),
    lng: Number((lng + lngOffset).toFixed(5)),
  };
}

export function formatDistanceKm(km: number | null | undefined): string {
  if (km === null || km === undefined) return 'Nearby';
  if (km < 1) {
    return `${Math.max(50, Math.round(km * 1000))} m away`;
  }
  return `${km.toFixed(1)} km away`;
}

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}
