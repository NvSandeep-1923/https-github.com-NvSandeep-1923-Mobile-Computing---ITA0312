import type { LatLng } from '../utils/validation.ts';
import { haversineKm } from '../utils/validation.ts';

export type AlertCategory =
  | 'Accident'
  | 'Heavy Traffic'
  | 'Road Construction'
  | 'Road Closure'
  | 'Route Change'
  | 'Congestion Warning';

export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface TrafficAlertItem {
  alertId: string;
  title: string;
  category: AlertCategory;
  roadName: string;
  location: string;
  description: string;
  severity: AlertSeverity;
  timestamp: string;
  position: LatLng;
  distanceKm?: number;
  source: string;
  isDemo: boolean;
}

const DEFAULT_CENTER: LatLng = { lat: 37.7749, lng: -122.4194 };

export function getTrafficAlerts(userLocation?: LatLng | null): TrafficAlertItem[] {
  const c = userLocation ?? DEFAULT_CENTER;
  const now = Date.now();
  const source = 'Simulated Demo Alert Stream';

  const baseAlerts: Omit<TrafficAlertItem, 'distanceKm'>[] = [
    {
      alertId: 'alert-accident-1',
      title: 'Two-Lane Collision Near Exit 4B',
      category: 'Accident',
      roadName: 'Central Expressway Northbound',
      location: 'Exit 4B / Midtown Interchange',
      description: 'Emergency responders on scene. Right two lanes blocked; delays estimated at 14–18 minutes.',
      severity: 'critical',
      timestamp: new Date(now - 6 * 60 * 1000).toISOString(),
      position: { lat: c.lat - 0.006, lng: c.lng - 0.009 },
      source,
      isDemo: true,
    },
    {
      alertId: 'alert-closure-2',
      title: 'Canal Overpass Maintenance Closure',
      category: 'Road Closure',
      roadName: 'Old Wharf Connector',
      location: 'Canal Overpass Span',
      description: 'Both directions closed for structural inspection until 19:00. Use East Ring Bypass.',
      severity: 'high',
      timestamp: new Date(now - 22 * 60 * 1000).toISOString(),
      position: { lat: c.lat + 0.017, lng: c.lng + 0.006 },
      source,
      isDemo: true,
    },
    {
      alertId: 'alert-construction-3',
      title: 'Utility Conduit Resurfacing',
      category: 'Road Construction',
      roadName: 'Harbor Arterial Boulevard',
      location: '5th to 8th Crossings',
      description: 'Single-lane westbound traffic pattern active with flaggers on site.',
      severity: 'medium',
      timestamp: new Date(now - 45 * 60 * 1000).toISOString(),
      position: { lat: c.lat + 0.011, lng: c.lng - 0.012 },
      source,
      isDemo: true,
    },
    {
      alertId: 'alert-heavy-4',
      title: 'Severe Commuter Queueing',
      category: 'Heavy Traffic',
      roadName: 'Market Street Crosstown',
      location: 'Transit Hub Signalized Junction',
      description: 'Average speeds dropped to 18 km/h across a 1.6 km stretch due to peak volume.',
      severity: 'high',
      timestamp: new Date(now - 14 * 60 * 1000).toISOString(),
      position: { lat: c.lat + 0.001, lng: c.lng - 0.005 },
      source,
      isDemo: true,
    },
    {
      alertId: 'alert-route-5',
      title: 'Faster Bypass Corridor Available',
      category: 'Route Change',
      roadName: 'East Ring Bypass',
      location: 'Tech Park Interchange',
      description: 'Switching via East Ring Bypass saves an estimated 9 minutes compared to Central Expressway.',
      severity: 'low',
      timestamp: new Date(now - 9 * 60 * 1000).toISOString(),
      position: { lat: c.lat + 0.012, lng: c.lng + 0.025 },
      source,
      isDemo: true,
    },
    {
      alertId: 'alert-congestion-6',
      title: 'Evening Peak Buildup Advisory',
      category: 'Congestion Warning',
      roadName: 'University Avenue Corridor',
      location: 'Metro Plaza Approach',
      description: 'Increasing outbound volume expected over the next 30 minutes.',
      severity: 'medium',
      timestamp: new Date(now - 31 * 60 * 1000).toISOString(),
      position: { lat: c.lat - 0.016, lng: c.lng - 0.008 },
      source,
      isDemo: true,
    },
  ];

  return baseAlerts.map((alert) => ({
    ...alert,
    distanceKm: userLocation ? haversineKm(userLocation, alert.position) : undefined,
  }));
}
