export interface LatLng {
  lat: number;
  lng: number;
}

export function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function parseCoordParam(
  latRaw: unknown,
  lngRaw: unknown
): LatLng | null {
  if (typeof latRaw !== 'string' || typeof lngRaw !== 'string') {
    return null;
  }
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (isValidCoordinate(lat, lng)) {
    return { lat, lng };
  }
  return null;
}

export function sanitizeText(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export const ALLOWED_TRAVEL_MODES = [
  'DRIVING',
  'TWO_WHEELER',
  'TRANSIT',
  'WALKING',
  'BICYCLING',
] as const;

export type TravelMode = (typeof ALLOWED_TRAVEL_MODES)[number];

export function isValidTravelMode(mode: unknown): mode is TravelMode {
  return (
    typeof mode === 'string' &&
    (ALLOWED_TRAVEL_MODES as readonly string[]).includes(mode)
  );
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Number((2 * R * Math.asin(Math.sqrt(h))).toFixed(2));
}
