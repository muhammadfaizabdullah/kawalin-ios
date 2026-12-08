const EARTH_RADIUS_M = 6_371_008.8; // mean Earth radius (IUGG)

const toRad = (deg: number) => (deg * Math.PI) / 180;

export interface LatLng {
  lat: number;
  lng: number;
}

/**
 * Jarak great-circle antar dua titik GPS dalam meter (rumus Haversine).
 * Akurat < 0,5% untuk jarak kota — lebih dari cukup untuk geofence radius 500 m.
 */
export function haversineDistance(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  // atan2 lebih stabil secara numerik daripada asin untuk h mendekati 1.
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_M * c;
}

/** Format jarak untuk tampilan besar: { value: "4,2", unit: "km" } atau { value: "850", unit: "m" }. */
export function formatDistanceParts(meters: number | null): { value: string; unit: string } {
  if (meters == null || !Number.isFinite(meters)) return { value: '—', unit: '' };
  if (meters < 1000) {
    // Bulatkan ke 10 m agar angka tidak bergetar karena noise GPS.
    return { value: String(Math.max(0, Math.round(meters / 10) * 10)), unit: 'm' };
  }
  const km = meters / 1000;
  const fixed = km >= 100 ? km.toFixed(0) : km.toFixed(1);
  return { value: fixed.replace('.', ','), unit: 'km' };
}

export function formatDistance(meters: number | null): string {
  const { value, unit } = formatDistanceParts(meters);
  return unit ? `${value} ${unit}` : value;
}

export function formatRadius(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toString().replace('.', ',')} km` : `${meters} m`;
}
