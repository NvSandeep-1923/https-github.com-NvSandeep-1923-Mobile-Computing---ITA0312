import type { LatLng } from '../utils/validation.ts';
import { haversineKm } from '../utils/validation.ts';

export type TrafficCondition = 'smooth' | 'moderate' | 'heavy';
export type IncidentType = 'Accident' | 'Roadwork' | 'Road Closure' | 'Heavy Congestion';
export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface TrafficSegment {
  id: string;
  roadName: string;
  corridor: string;
  condition: TrafficCondition;
  averageSpeedKmh: number;
  freeFlowSpeedKmh: number;
  congestionPct: number;
  approximateLocation: string;
  path: LatLng[];
  lastUpdated: string;
  source: string;
  isDemo: boolean;
}

export interface TrafficIncident {
  id: string;
  title: string;
  roadName: string;
  incidentType: IncidentType;
  condition: TrafficCondition;
  severity: IncidentSeverity;
  approximateLocation: string;
  description: string;
  position: LatLng;
  distanceKm?: number;
  lastUpdated: string;
  source: string;
  isDemo: boolean;
}

export interface HourlyTrafficPoint {
  hour: string;
  congestionIndex: number;
  avgSpeedKmh: number;
  incidents: number;
}

export interface TrafficSnapshot {
  center: LatLng;
  overallStatus: TrafficCondition;
  congestionScore: number;
  activeIncidentsCount: number;
  segments: TrafficSegment[];
  incidents: TrafficIncident[];
  hourlyTrend: HourlyTrafficPoint[];
  distribution: Array<{ name: string; value: number; color: string }>;
  source: string;
  isDemo: boolean;
  disclaimer: string;
  lastUpdated: string;
}

const DEFAULT_CENTER: LatLng = { lat: 37.7749, lng: -122.4194 };

export function getTrafficSnapshot(centerInput?: LatLng | null): TrafficSnapshot {
  const c = centerInput ?? DEFAULT_CENTER;
  const nowIso = new Date().toISOString();
  const sourceLabel = 'Simulated Demo Feed (No Live Incident API Key)';

  const segments: TrafficSegment[] = [
    {
      id: 'seg-1',
      roadName: 'Central Expressway Northbound',
      corridor: 'Exit 4B to Civic Junction',
      condition: 'heavy',
      averageSpeedKmh: 19,
      freeFlowSpeedKmh: 65,
      congestionPct: 78,
      approximateLocation: 'Midtown Interchange',
      path: [
        { lat: c.lat - 0.022, lng: c.lng - 0.028 },
        { lat: c.lat - 0.011, lng: c.lng - 0.014 },
        { lat: c.lat + 0.004, lng: c.lng - 0.002 },
        { lat: c.lat + 0.018, lng: c.lng + 0.012 },
      ],
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
    {
      id: 'seg-2',
      roadName: 'Harbor Arterial Boulevard',
      corridor: 'Pier District to West Gate',
      condition: 'moderate',
      averageSpeedKmh: 36,
      freeFlowSpeedKmh: 55,
      congestionPct: 44,
      approximateLocation: 'Waterfront Viaduct',
      path: [
        { lat: c.lat + 0.015, lng: c.lng - 0.032 },
        { lat: c.lat + 0.011, lng: c.lng - 0.012 },
        { lat: c.lat + 0.009, lng: c.lng + 0.015 },
        { lat: c.lat + 0.014, lng: c.lng + 0.033 },
      ],
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
    {
      id: 'seg-3',
      roadName: 'East Ring Bypass',
      corridor: 'Tech Park to University Loop',
      condition: 'smooth',
      averageSpeedKmh: 62,
      freeFlowSpeedKmh: 68,
      congestionPct: 14,
      approximateLocation: 'East Corridor',
      path: [
        { lat: c.lat - 0.024, lng: c.lng + 0.019 },
        { lat: c.lat - 0.008, lng: c.lng + 0.025 },
        { lat: c.lat + 0.012, lng: c.lng + 0.028 },
        { lat: c.lat + 0.028, lng: c.lng + 0.021 },
      ],
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
    {
      id: 'seg-4',
      roadName: 'University Avenue Corridor',
      corridor: 'Metro Station to South Plaza',
      condition: 'smooth',
      averageSpeedKmh: 48,
      freeFlowSpeedKmh: 52,
      congestionPct: 18,
      approximateLocation: 'Academic District',
      path: [
        { lat: c.lat - 0.014, lng: c.lng - 0.03 },
        { lat: c.lat - 0.016, lng: c.lng - 0.008 },
        { lat: c.lat - 0.018, lng: c.lng + 0.012 },
      ],
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
    {
      id: 'seg-5',
      roadName: 'Market Street Crosstown',
      corridor: 'Downtown Plaza to Transit Hub',
      condition: 'moderate',
      averageSpeedKmh: 28,
      freeFlowSpeedKmh: 45,
      congestionPct: 52,
      approximateLocation: 'Commercial Core',
      path: [
        { lat: c.lat - 0.004, lng: c.lng - 0.024 },
        { lat: c.lat + 0.001, lng: c.lng - 0.006 },
        { lat: c.lat + 0.005, lng: c.lng + 0.011 },
      ],
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
  ];

  const rawIncidents: TrafficIncident[] = [
    {
      id: 'inc-101',
      title: 'Multi-vehicle lane obstruction',
      roadName: 'Central Expressway Northbound',
      incidentType: 'Accident',
      condition: 'heavy',
      severity: 'critical',
      approximateLocation: 'Near Exit 4B Ramp',
      description: 'Right two lanes blocked following a fender collision. Expect 14–18 min delay.',
      position: { lat: c.lat - 0.006, lng: c.lng - 0.009 },
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
    {
      id: 'inc-102',
      title: 'Utility conduit resurfacing',
      roadName: 'Harbor Arterial Boulevard',
      incidentType: 'Roadwork',
      condition: 'moderate',
      severity: 'medium',
      approximateLocation: 'Between 5th and 8th Crossings',
      description: 'Scheduled daytime lane shift reducing westbound capacity to one lane.',
      position: { lat: c.lat + 0.011, lng: c.lng - 0.012 },
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
    {
      id: 'inc-103',
      title: 'Bridge deck maintenance closure',
      roadName: 'Old Wharf Connector',
      incidentType: 'Road Closure',
      condition: 'heavy',
      severity: 'high',
      approximateLocation: 'Canal Overpass',
      description: 'Full closure in effect until 19:00 local time. Detour via East Ring Bypass.',
      position: { lat: c.lat + 0.017, lng: c.lng + 0.006 },
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
    {
      id: 'inc-104',
      title: 'Peak commuter queue buildup',
      roadName: 'Market Street Crosstown',
      incidentType: 'Heavy Congestion',
      condition: 'moderate',
      severity: 'medium',
      approximateLocation: 'Transit Hub Signalized Junction',
      description: 'Signal synchronization lag causing 2-cycle waits at the central intersection.',
      position: { lat: c.lat + 0.001, lng: c.lng - 0.005 },
      lastUpdated: nowIso,
      source: sourceLabel,
      isDemo: true,
    },
  ];

  const incidents = rawIncidents.map((inc) => ({
    ...inc,
    distanceKm: haversineKm(c, inc.position),
  }));

  const smoothCount = segments.filter((s) => s.condition === 'smooth').length;
  const moderateCount = segments.filter((s) => s.condition === 'moderate').length;
  const heavyCount = segments.filter((s) => s.condition === 'heavy').length;

  const hourlyTrend: HourlyTrafficPoint[] = [
    { hour: '06:00', congestionIndex: 22, avgSpeedKmh: 58, incidents: 1 },
    { hour: '08:00', congestionIndex: 74, avgSpeedKmh: 26, incidents: 4 },
    { hour: '10:00', congestionIndex: 48, avgSpeedKmh: 41, incidents: 2 },
    { hour: '12:00', congestionIndex: 55, avgSpeedKmh: 37, incidents: 3 },
    { hour: '14:00', congestionIndex: 44, avgSpeedKmh: 44, incidents: 2 },
    { hour: '16:00', congestionIndex: 68, avgSpeedKmh: 30, incidents: 3 },
    { hour: '18:00', congestionIndex: 82, avgSpeedKmh: 21, incidents: 5 },
    { hour: '20:00', congestionIndex: 35, avgSpeedKmh: 50, incidents: 1 },
  ];

  return {
    center: c,
    overallStatus: 'moderate',
    congestionScore: 46,
    activeIncidentsCount: incidents.length,
    segments,
    incidents,
    hourlyTrend,
    distribution: [
      { name: 'Smooth', value: smoothCount, color: '#16A34A' },
      { name: 'Slow / Moderate', value: moderateCount, color: '#F59E0B' },
      { name: 'Heavy Congestion', value: heavyCount, color: '#DC2626' },
    ],
    source: sourceLabel,
    isDemo: true,
    disclaimer:
      'Simulated traffic corridors and incidents are shown for demonstration. Google Maps TrafficLayer overlays live road flow when available.',
    lastUpdated: nowIso,
  };
}
