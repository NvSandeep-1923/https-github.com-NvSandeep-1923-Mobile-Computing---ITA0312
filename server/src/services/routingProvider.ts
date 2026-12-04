import { env } from '../config/env.ts';
import type { LatLng, TravelMode } from '../utils/validation.ts';
import { haversineKm } from '../utils/validation.ts';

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
  trafficCondition: 'smooth' | 'moderate' | 'heavy';
  recommendationReason: string;
  path: LatLng[];
  encodedPolyline?: string;
  steps: RouteStepSummary[];
  warnings: string[];
  source: string;
  isDemo: boolean;
}

export interface RouteCalculationResponse {
  originLabel: string;
  destinationLabel: string;
  travelMode: TravelMode;
  routes: ComputedRouteOption[];
  provider: string;
  isDemo: boolean;
  limitationNote?: string;
}

function mapTravelModeToRest(mode: TravelMode): string {
  switch (mode) {
    case 'DRIVING':
      return 'DRIVE';
    case 'WALKING':
      return 'WALK';
    case 'BICYCLING':
      return 'BICYCLE';
    case 'TWO_WHEELER':
      return 'TWO_WHEELER';
    case 'TRANSIT':
      return 'TRANSIT';
  }
}

function parseDurationSeconds(durationStr?: string): number {
  if (!durationStr) return 0;
  const match = /^(\d+(?:\.\d+)?)s$/.exec(durationStr);
  return match ? Math.round(Number(match[1])) : 0;
}

function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

function classifyCondition(durationMin: number, staticDurationMin: number): 'smooth' | 'moderate' | 'heavy' {
  if (staticDurationMin <= 0) return 'smooth';
  const ratio = durationMin / staticDurationMin;
  if (ratio >= 1.3) return 'heavy';
  if (ratio >= 1.12) return 'moderate';
  return 'smooth';
}

function buildDemoRoutes(
  origin: LatLng,
  destination: LatLng,
  originLabel: string,
  destinationLabel: string,
  travelMode: TravelMode,
  limitationNote?: string
): RouteCalculationResponse {
  const directKm = Math.max(1.8, haversineKm(origin, destination));
  const speedFactor =
    travelMode === 'WALKING' ? 4.8 : travelMode === 'BICYCLING' ? 16 : travelMode === 'TRANSIT' ? 28 : 44;

  const midLat = (origin.lat + destination.lat) / 2;
  const midLng = (origin.lng + destination.lng) / 2;
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;
  const perpLat = -dLng * 0.18;
  const perpLng = dLat * 0.18;

  const recDistance = Number((directKm * 1.16).toFixed(2));
  const recDuration = Math.max(4, Math.round((recDistance / speedFactor) * 60));

  const alt1Distance = Number((directKm * 1.24).toFixed(2));
  const alt1Duration = Math.max(5, Math.round((alt1Distance / (speedFactor * 0.88)) * 60));

  const alt2Distance = Number((directKm * 1.09).toFixed(2));
  const alt2Duration = Math.max(6, Math.round((alt2Distance / (speedFactor * 0.7)) * 60));

  const source = 'Simulated Demo Routing Adapter';

  const routes: ComputedRouteOption[] = [
    {
      id: 'route-recommended',
      name: 'East Bypass & Express Corridor',
      category: 'recommended',
      distanceKm: recDistance,
      durationMin: recDuration,
      staticDurationMin: Math.max(3, Math.round(recDuration * 0.92)),
      trafficCondition: 'smooth',
      recommendationReason:
        'Fastest estimated arrival with minimal congestion and active incident avoidance.',
      path: [
        origin,
        { lat: origin.lat + dLat * 0.3 + perpLat * 0.5, lng: origin.lng + dLng * 0.3 + perpLng * 0.5 },
        { lat: midLat + perpLat * 0.7, lng: midLng + perpLng * 0.7 },
        { lat: origin.lat + dLat * 0.75 + perpLat * 0.35, lng: origin.lng + dLng * 0.75 + perpLng * 0.35 },
        destination,
      ],
      steps: [
        {
          instruction: `Head toward ${destinationLabel} via East Bypass connector`,
          distanceMeters: Math.round(recDistance * 320),
          durationSeconds: Math.round(recDuration * 18),
          maneuver: 'DEPART',
        },
        {
          instruction: 'Merge onto East Ring Bypass (free-flowing lane)',
          distanceMeters: Math.round(recDistance * 480),
          durationSeconds: Math.round(recDuration * 26),
          maneuver: 'MERGE',
        },
        {
          instruction: `Exit toward ${destinationLabel}`,
          distanceMeters: Math.round(recDistance * 200),
          durationSeconds: Math.round(recDuration * 16),
          maneuver: 'ARRIVE',
        },
      ],
      warnings: ['Simulated demo route shown because live server routing key is unavailable.'],
      source,
      isDemo: true,
    },
    {
      id: 'route-alt-1',
      name: 'Harbor Arterial Boulevard',
      category: 'alternative_1',
      distanceKm: alt1Distance,
      durationMin: alt1Duration,
      staticDurationMin: Math.max(4, Math.round(alt1Duration * 0.85)),
      trafficCondition: 'moderate',
      recommendationReason: 'Moderate signalized arterial traffic; avoids expressway merges.',
      path: [
        origin,
        { lat: origin.lat + dLat * 0.28 - perpLat * 0.45, lng: origin.lng + dLng * 0.28 - perpLng * 0.45 },
        { lat: midLat - perpLat * 0.65, lng: midLng - perpLng * 0.65 },
        { lat: origin.lat + dLat * 0.72 - perpLat * 0.4, lng: origin.lng + dLng * 0.72 - perpLng * 0.4 },
        destination,
      ],
      steps: [
        {
          instruction: `Depart ${originLabel} onto Harbor Arterial Boulevard`,
          distanceMeters: Math.round(alt1Distance * 400),
          durationSeconds: Math.round(alt1Duration * 24),
          maneuver: 'DEPART',
        },
        {
          instruction: 'Continue past Waterfront Viaduct (moderate traffic)',
          distanceMeters: Math.round(alt1Distance * 420),
          durationSeconds: Math.round(alt1Duration * 22),
          maneuver: 'STRAIGHT',
        },
        {
          instruction: `Turn right onto approach to ${destinationLabel}`,
          distanceMeters: Math.round(alt1Distance * 180),
          durationSeconds: Math.round(alt1Duration * 14),
          maneuver: 'TURN_RIGHT',
        },
      ],
      warnings: ['Simulated demo alternative route.'],
      source,
      isDemo: true,
    },
    {
      id: 'route-alt-2',
      name: 'Central Expressway Direct',
      category: 'alternative_2',
      distanceKm: alt2Distance,
      durationMin: alt2Duration,
      staticDurationMin: Math.max(4, Math.round(alt2Duration * 0.68)),
      trafficCondition: 'heavy',
      recommendationReason: 'Shortest distance, but impacted by simulated congestion near Exit 4B.',
      path: [
        origin,
        { lat: origin.lat + dLat * 0.35, lng: origin.lng + dLng * 0.35 },
        { lat: midLat, lng: midLng },
        { lat: origin.lat + dLat * 0.68, lng: origin.lng + dLng * 0.68 },
        destination,
      ],
      steps: [
        {
          instruction: `Enter Central Expressway from ${originLabel}`,
          distanceMeters: Math.round(alt2Distance * 350),
          durationSeconds: Math.round(alt2Duration * 20),
          maneuver: 'RAMP_LEFT',
        },
        {
          instruction: 'Expect slow-moving traffic through Midtown Interchange',
          distanceMeters: Math.round(alt2Distance * 450),
          durationSeconds: Math.round(alt2Duration * 28),
          maneuver: 'STRAIGHT',
        },
        {
          instruction: `Arrive at ${destinationLabel}`,
          distanceMeters: Math.round(alt2Distance * 200),
          durationSeconds: Math.round(alt2Duration * 12),
          maneuver: 'ARRIVE',
        },
      ],
      warnings: ['Heavy simulated congestion along Midtown segment.'],
      source,
      isDemo: true,
    },
  ];

  return {
    originLabel,
    destinationLabel,
    travelMode,
    routes,
    provider: source,
    isDemo: true,
    limitationNote,
  };
}

export async function calculateRoutesFromProvider(params: {
  origin: LatLng;
  destination: LatLng;
  originLabel: string;
  destinationLabel: string;
  travelMode: TravelMode;
  avoidTolls?: boolean;
  avoidHighways?: boolean;
}): Promise<RouteCalculationResponse> {
  const {
    origin,
    destination,
    originLabel,
    destinationLabel,
    travelMode,
    avoidTolls = false,
    avoidHighways = false,
  } = params;

  if (!env.googleMapsServerKey) {
    return buildDemoRoutes(
      origin,
      destination,
      originLabel,
      destinationLabel,
      travelMode,
      'Server-side Google Routes API key not configured; showing simulated demo alternatives (client Maps SDK used when available).'
    );
  }

  const restTravelMode = mapTravelModeToRest(travelMode);
  const canUseTrafficAware = restTravelMode === 'DRIVE' || restTravelMode === 'TWO_WHEELER';

  const body: Record<string, unknown> = {
    origin: {
      location: { latLng: { latitude: origin.lat, longitude: origin.lng } },
    },
    destination: {
      location: { latLng: { latitude: destination.lat, longitude: destination.lng } },
    },
    travelMode: restTravelMode,
    computeAlternativeRoutes: true,
  };

  if (canUseTrafficAware) {
    body.routingPreference = 'TRAFFIC_AWARE';
  }

  if (restTravelMode === 'DRIVE' || restTravelMode === 'TWO_WHEELER') {
    body.routeModifiers = {
      avoidTolls,
      avoidHighways,
    };
  }

  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': env.googleMapsServerKey,
        'X-Goog-FieldMask':
          'routes.distanceMeters,routes.duration,routes.staticDuration,routes.description,routes.routeLabels,routes.polyline.encodedPolyline,routes.warnings,routes.legs.steps.navigationInstruction,routes.legs.steps.distanceMeters,routes.legs.steps.staticDuration',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      return buildDemoRoutes(
        origin,
        destination,
        originLabel,
        destinationLabel,
        travelMode,
        `Google Routes API returned HTTP ${response.status}; falling back to simulated demo comparison.`
      );
    }

    const data = (await response.json()) as {
      routes?: Array<{
        distanceMeters?: number;
        duration?: string;
        staticDuration?: string;
        description?: string;
        routeLabels?: string[];
        warnings?: string[];
        polyline?: { encodedPolyline?: string };
        legs?: Array<{
          steps?: Array<{
            distanceMeters?: number;
            staticDuration?: string;
            navigationInstruction?: { instructions?: string; maneuver?: string };
          }>;
        }>;
      }>;
    };

    const apiRoutes = data.routes ?? [];
    if (apiRoutes.length === 0) {
      return buildDemoRoutes(
        origin,
        destination,
        originLabel,
        destinationLabel,
        travelMode,
        'No live routes returned for the selected waypoints/mode.'
      );
    }

    const mapped: ComputedRouteOption[] = apiRoutes.slice(0, 3).map((r, idx) => {
      const distanceKm = Number(((r.distanceMeters ?? 0) / 1000).toFixed(2));
      const durationMin = Math.max(1, Math.round(parseDurationSeconds(r.duration) / 60));
      const staticDurationMin = Math.max(
        1,
        Math.round(parseDurationSeconds(r.staticDuration) / 60) || durationMin
      );
      const condition = classifyCondition(durationMin, staticDurationMin);
      const encoded = r.polyline?.encodedPolyline;
      const path = encoded ? decodePolyline(encoded) : [origin, destination];
      const steps: RouteStepSummary[] = (r.legs?.[0]?.steps ?? []).slice(0, 15).map((s) => ({
        instruction: s.navigationInstruction?.instructions || 'Continue along route',
        distanceMeters: s.distanceMeters ?? 0,
        durationSeconds: parseDurationSeconds(s.staticDuration),
        maneuver: s.navigationInstruction?.maneuver,
      }));

      const category: ComputedRouteOption['category'] =
        idx === 0 ? 'recommended' : idx === 1 ? 'alternative_1' : 'alternative_2';

      return {
        id: `google-route-${idx}`,
        name: r.description || (idx === 0 ? 'Primary Recommended Route' : `Alternative Route ${idx}`),
        category,
        distanceKm,
        durationMin,
        staticDurationMin,
        trafficCondition: condition,
        recommendationReason:
          idx === 0
            ? `Optimal ${canUseTrafficAware ? 'traffic-aware' : travelMode.toLowerCase()} travel time via Google Routes API.`
            : `Alternative option (+${Math.max(0, durationMin - Math.round(parseDurationSeconds(apiRoutes[0].duration) / 60))} min vs primary).`,
        path,
        encodedPolyline: encoded,
        steps,
        warnings: r.warnings ?? [],
        source: 'Google Routes API v2',
        isDemo: false,
      };
    });

    return {
      originLabel,
      destinationLabel,
      travelMode,
      routes: mapped,
      provider: 'Google Routes API v2',
      isDemo: false,
      limitationNote: !canUseTrafficAware
        ? `${travelMode} mode does not include real-time vehicular traffic-aware routing.`
        : undefined,
    };
  } catch {
    return buildDemoRoutes(
      origin,
      destination,
      originLabel,
      destinationLabel,
      travelMode,
      'Network issue contacting Google Routes API; showing simulated demo comparison.'
    );
  }
}
