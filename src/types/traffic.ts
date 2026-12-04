export interface LatLng {
  lat: number;
  lng: number;
}

export type VehicleType = 'car' | 'motorcycle' | 'ev' | 'transit' | 'fleet';
export type ThemeMode = 'light' | 'dark';
export type TravelMode = 'DRIVING' | 'TWO_WHEELER' | 'TRANSIT' | 'WALKING' | 'BICYCLING';
export type TrafficCondition = 'smooth' | 'moderate' | 'heavy';
export type JourneyStatus = 'active' | 'completed' | 'cancelled';
export type IncidentType = 'Accident' | 'Roadwork' | 'Road Closure' | 'Heavy Congestion';
export type AlertCategory =
  | 'Accident'
  | 'Heavy Traffic'
  | 'Road Construction'
  | 'Road Closure'
  | 'Route Change'
  | 'Congestion Warning';
export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  userNameMaxLength: 100,
  emailMaxLength: 254,
  phoneMaxLength: 30,
  locationMaxLength: 200,
  routeNameMaxLength: 120,
} as const;

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  vehicleType?: VehicleType;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationSettings {
  accidents: boolean;
  heavyTraffic: boolean;
  construction: boolean;
  closures: boolean;
  routeChanges: boolean;
  congestionWarnings: boolean;
  browserPush: boolean;
  soundEnabled: boolean;
}

export interface MapSettings {
  defaultZoom: number;
  showTrafficLayer: boolean;
  showIncidents: boolean;
  distanceUnit: 'km' | 'mi';
  mapStyle: 'roadmap' | 'satellite' | 'terrain' | 'hybrid';
  avoidTolls: boolean;
  avoidHighways: boolean;
}

export interface LocationSettings {
  autoTrackOnStart: boolean;
  highAccuracyGps: boolean;
  updateIntervalSec: number;
}

export interface UserPreferences {
  userId: string;
  theme: ThemeMode;
  notificationSettings: NotificationSettings;
  mapSettings: MapSettings;
  locationSettings: LocationSettings;
  updatedAt?: unknown;
}

export interface JourneyRecord {
  journeyId: string;
  userId: string;
  startLocation: string;
  destination: string;
  distanceKm: number;
  durationMin: number;
  selectedRoute: string;
  travelMode: TravelMode;
  trafficCondition: TrafficCondition;
  status: JourneyStatus;
  startLat?: number;
  startLng?: number;
  destLat?: number;
  destLng?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserAlertState {
  alertId: string;
  userId: string;
  read: boolean;
  dismissed: boolean;
  updatedAt?: unknown;
}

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
  severity: SeverityLevel;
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

export interface RouteStepSummary {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  maneuver?: string;
}

export interface ComputedRouteOption {
  id: string;
  name: string;
  category: 'recommended' | 'alternative_1' | 'alternative_2';
  distanceKm: number;
  durationMin: number;
  staticDurationMin: number;
  trafficCondition: TrafficCondition;
  recommendationReason: string;
  path: LatLng[];
  encodedPolyline?: string;
  steps: RouteStepSummary[];
  warnings: string[];
  source: string;
  isDemo: boolean;
}

export interface TrafficAlertItem {
  alertId: string;
  title: string;
  category: AlertCategory;
  roadName: string;
  location: string;
  description: string;
  severity: SeverityLevel;
  timestamp: string;
  position: LatLng;
  distanceKm?: number;
  source: string;
  isDemo: boolean;
}

export interface LocationEndpoint {
  label: string;
  coords: LatLng;
  placeId?: string;
}

export interface GpsTrackingState {
  isTracking: boolean;
  permissionState: 'prompt' | 'granted' | 'denied' | 'unavailable';
  currentPosition: LatLng | null;
  accuracyMeters: number | null;
  speedKmh: number | null;
  headingDeg: number | null;
  distanceTravelledKm: number;
  trail: LatLng[];
  lastFixTime: string | null;
  error: string | null;
  isManualLocation: boolean;
  manualLabel: string | null;
}
