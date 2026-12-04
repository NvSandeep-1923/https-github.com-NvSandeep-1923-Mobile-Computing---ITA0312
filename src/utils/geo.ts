import type { LatLng } from '../types/traffic';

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

export function formatDistance(km: number, unit: 'km' | 'mi' = 'km'): string {
  if (!Number.isFinite(km)) return '0';
  if (unit === 'mi') {
    return `${(km * 0.621371).toFixed(1)} mi`;
  }
  return `${km.toFixed(1)} km`;
}

export function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0 min';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

export function formatRelativeTime(isoString: string): string {
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return 'Just now';
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(isoString).toLocaleDateString();
}

export interface PresetHub {
  id: string;
  label: string;
  subtitle: string;
  coords: LatLng;
}

export const PRESET_HUBS: PresetHub[] = [
  {
    id: 'sf-downtown',
    label: 'San Francisco Civic Center',
    subtitle: 'Market St & Van Ness Corridor',
    coords: { lat: 37.7793, lng: -122.4193 },
  },
  {
    id: 'sf-ferry',
    label: 'Embarcadero Ferry Terminal',
    subtitle: 'Waterfront Transit Hub',
    coords: { lat: 37.7955, lng: -122.3937 },
  },
  {
    id: 'sf-sfo',
    label: 'SFO International Airport',
    subtitle: 'US-101 South Corridor',
    coords: { lat: 37.6213, lng: -122.379 },
  },
  {
    id: 'nyc-midtown',
    label: 'Midtown Manhattan Terminal',
    subtitle: '42nd St & 8th Ave, New York',
    coords: { lat: 40.7573, lng: -73.9897 },
  },
  {
    id: 'blr-mgroad',
    label: 'Bengaluru MG Road Metro',
    subtitle: 'Central Business District',
    coords: { lat: 12.9756, lng: 77.6066 },
  },
  {
    id: 'ldn-kings',
    label: 'London King’s Cross Hub',
    subtitle: 'Euston Rd & Pancras Way',
    coords: { lat: 51.5308, lng: -0.1238 },
  },
];
