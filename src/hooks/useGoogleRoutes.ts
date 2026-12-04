import { useCallback } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { useTraffic } from '../contexts/TrafficContext';
import type { ComputedRouteOption, LatLng, LocationEndpoint, TrafficCondition } from '../types/traffic';

function classifyTrafficCondition(durationMin: number, staticDurationMin: number): TrafficCondition {
  if (staticDurationMin <= 0) return 'smooth';
  const ratio = durationMin / staticDurationMin;
  if (ratio >= 1.3) return 'heavy';
  if (ratio >= 1.12) return 'moderate';
  return 'smooth';
}

export function useGoogleRoutes() {
  const routesLib = useMapsLibrary('routes');
  const {
    origin,
    destination,
    travelMode,
    avoidTolls,
    avoidHighways,
    setComputedRoutesFromSdk,
    computeRoutesFallback,
  } = useTraffic();

  const calculateRoutes = useCallback(
    async (originOverride?: LocationEndpoint, destOverride?: LocationEndpoint) => {
      const start = originOverride ?? origin;
      const end = destOverride ?? destination;

      if (!routesLib) {
        await computeRoutesFallback(start, end);
        return;
      }

      const canTraffic = travelMode === 'DRIVING' || travelMode === 'TWO_WHEELER';

      try {
        const request: google.maps.routes.ComputeRoutesRequest = {
          origin: start.coords,
          destination: end.coords,
          travelMode: travelMode as google.maps.TravelModeString,
          computeAlternativeRoutes: true,
          fields: [
            'path',
            'distanceMeters',
            'durationMillis',
            'staticDurationMillis',
            'legs',
            'routeLabels',
            'warnings',
          ],
        };

        if (canTraffic) {
          request.routingPreference = 'TRAFFIC_AWARE';
          request.routeModifiers = {
            avoidTolls,
            avoidHighways,
          };
        }

        const response = await routesLib.Route.computeRoutes(request);
        const sdkRoutes = response.routes ?? [];

        if (sdkRoutes.length === 0) {
          await computeRoutesFallback(start, end);
          return;
        }

        const primaryDurationMin = Math.max(
          1,
          Math.round((sdkRoutes[0].durationMillis ?? 60000) / 60000)
        );

        const mapped: ComputedRouteOption[] = sdkRoutes.slice(0, 3).map((r, idx) => {
          const distanceKm = Number(((r.distanceMeters ?? 0) / 1000).toFixed(2));
          const durationMin = Math.max(1, Math.round((r.durationMillis ?? 60000) / 60000));
          const staticDurationMin = Math.max(
            1,
            Math.round((r.staticDurationMillis ?? r.durationMillis ?? 60000) / 60000)
          );
          const condition = classifyTrafficCondition(durationMin, staticDurationMin);

          const path: LatLng[] = (r.path ?? []).map((pt) => ({
            lat: pt.lat,
            lng: pt.lng,
          }));

          const legSteps = r.legs?.[0]?.steps ?? [];
          const steps = legSteps.slice(0, 15).map((s) => ({
            instruction: s.instructions || 'Continue along route',
            distanceMeters: s.distanceMeters ?? 0,
            durationSeconds: Math.round((s.staticDurationMillis ?? 0) / 1000),
            maneuver: s.maneuver ?? undefined,
          }));

          const category: ComputedRouteOption['category'] =
            idx === 0 ? 'recommended' : idx === 1 ? 'alternative_1' : 'alternative_2';

          return {
            id: `sdk-route-${idx}-${Date.now()}`,
            name:
              r.description ||
              (idx === 0 ? 'Recommended Primary Route' : `Alternative Route ${idx}`),
            category,
            distanceKm,
            durationMin,
            staticDurationMin,
            trafficCondition: condition,
            recommendationReason:
              idx === 0
                ? `Fastest ${canTraffic ? 'traffic-aware' : travelMode.toLowerCase()} corridor computed via Google Routes SDK.`
                : `Alternative route (+${Math.max(0, durationMin - primaryDurationMin)} min vs recommended).`,
            path: path.length > 1 ? path : [start.coords, end.coords],
            steps,
            warnings: r.warnings ?? [],
            source: 'Google Routes SDK',
            isDemo: false,
          };
        });

        setComputedRoutesFromSdk(
          mapped,
          'Google Routes SDK',
          false,
          !canTraffic
            ? `${travelMode} travel mode uses standard pathing without live vehicle traffic delays.`
            : undefined
        );
      } catch (err) {
        const msg = String(err);
        if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        await computeRoutesFallback(start, end);
      }
    },
    [
      avoidHighways,
      avoidTolls,
      computeRoutesFallback,
      destination,
      origin,
      routesLib,
      setComputedRoutesFromSdk,
      travelMode,
    ]
  );

  return { calculateRoutes };
}
