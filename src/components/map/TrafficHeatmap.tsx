import React, { useEffect, useMemo, useRef } from 'react';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import type { Color, LayersList } from '@deck.gl/core';
import { GoogleMapsOverlay } from '@deck.gl/google-maps';
import { useMap } from '@vis.gl/react-google-maps';
import { useTraffic } from '../../contexts/TrafficContext';
import type {
  ComputedRouteOption,
  LatLng,
  TrafficIncident,
  TrafficSnapshot,
} from '../../types/traffic';

export interface TrafficDensityPoint {
  position: [number, number]; // [lng, lat]
  weight: number;
  roadName: string;
  congestionPct: number;
}

export interface TrafficHeatmapProps {
  visible?: boolean;
  radiusPixels?: number;
  intensity?: number;
  opacity?: number;
  onWebglUnavailable?: (unavailable: boolean) => void;
}

const TRAFFIC_HEATMAP_COLOR_RANGE: Color[] = [
  [22, 163, 74, 130],   // Smooth Green
  [6, 182, 212, 175],   // Light Flow Cyan
  [245, 158, 11, 205],  // Slow-Moving Amber
  [249, 115, 22, 225],  // Dense Orange
  [220, 38, 38, 245],   // Heavy Congestion Red
  [153, 27, 27, 255],   // Critical Bottleneck
];

function supportsWebGL2(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      typeof window !== 'undefined' &&
        'WebGL2RenderingContext' in window &&
        (canvas.getContext('webgl2') || canvas.getContext('experimental-webgl2'))
    );
  } catch {
    return false;
  }
}

function incidentSeverityWeight(severity: TrafficIncident['severity']): number {
  switch (severity) {
    case 'critical':
      return 1.2;
    case 'high':
      return 0.95;
    case 'medium':
      return 0.65;
    default:
      return 0.4;
  }
}

function incidentSeverityPct(severity: TrafficIncident['severity']): number {
  switch (severity) {
    case 'critical':
      return 92;
    case 'high':
      return 78;
    case 'medium':
      return 55;
    default:
      return 32;
  }
}

/**
 * Generates weighted [lng, lat] traffic density points from live/demo corridor
 * segments, active incidents, and computed routes for deck.gl HeatmapLayer.
 */
export function buildTrafficDensityPoints(
  snapshot: TrafficSnapshot | null,
  routes: ComputedRouteOption[]
): TrafficDensityPoint[] {
  const points: TrafficDensityPoint[] = [];

  if (snapshot) {
    for (const seg of snapshot.segments) {
      const baseWeight =
        seg.condition === 'heavy'
          ? Math.max(0.8, seg.congestionPct / 90)
          : seg.condition === 'moderate'
            ? Math.max(0.45, seg.congestionPct / 100)
            : Math.max(0.18, seg.congestionPct / 110);

      for (let i = 0; i < seg.path.length; i++) {
        const cur = seg.path[i];
        points.push({
          position: [cur.lng, cur.lat],
          weight: Number(baseWeight.toFixed(2)),
          roadName: seg.roadName,
          congestionPct: seg.congestionPct,
        });

        // Interpolate midpoints along each corridor segment for smooth thermal bands
        if (i < seg.path.length - 1) {
          const next = seg.path[i + 1];
          const steps = 3;
          for (let s = 1; s <= steps; s++) {
            const t = s / (steps + 1);
            points.push({
              position: [
                cur.lng + (next.lng - cur.lng) * t,
                cur.lat + (next.lat - cur.lat) * t,
              ],
              weight: Number((baseWeight * 0.92).toFixed(2)),
              roadName: seg.roadName,
              congestionPct: seg.congestionPct,
            });
          }
        }
      }
    }

    for (const inc of snapshot.incidents) {
      const weight = incidentSeverityWeight(inc.severity);
      const congestionPct = incidentSeverityPct(inc.severity);

      points.push({
        position: [inc.position.lng, inc.position.lat],
        weight,
        roadName: inc.roadName,
        congestionPct,
      });

      // Small dispersion ring around active incidents to emphasize bottleneck density
      const offsets: Array<[number, number]> = [
        [0.0016, 0.0011],
        [-0.0016, 0.0011],
        [0.0014, -0.0013],
        [-0.0014, -0.0013],
      ];
      for (const [dLng, dLat] of offsets) {
        points.push({
          position: [inc.position.lng + dLng, inc.position.lat + dLat],
          weight: Number((weight * 0.55).toFixed(2)),
          roadName: inc.roadName,
          congestionPct,
        });
      }
    }
  }

  for (const route of routes.slice(0, 2)) {
    const routeWeight =
      route.trafficCondition === 'heavy'
        ? 0.72
        : route.trafficCondition === 'moderate'
          ? 0.42
          : 0.2;
    const pct =
      route.trafficCondition === 'heavy'
        ? 75
        : route.trafficCondition === 'moderate'
          ? 45
          : 20;

    const stride = Math.max(1, Math.floor(route.path.length / 8));
    for (let i = 0; i < route.path.length; i += stride) {
      const pt = route.path[i];
      points.push({
        position: [pt.lng, pt.lat],
        weight: routeWeight,
        roadName: route.name,
        congestionPct: pct,
      });
    }
  }

  return points;
}

/**
 * Renders real-time traffic density over Google Maps using the modern deck.gl
 * HeatmapLayer + GoogleMapsOverlay pattern (replaces deprecated
 * google.maps.visualization.HeatmapLayer).
 */
export const TrafficHeatmap: React.FC<TrafficHeatmapProps> = ({
  visible = true,
  radiusPixels = 44,
  intensity = 1.35,
  opacity = 0.78,
  onWebglUnavailable,
}) => {
  const map = useMap();
  const { trafficSnapshot, computedRoutes, showHeatmap } = useTraffic();
  const isLayerVisible = visible && showHeatmap;

  const webglReady = useMemo(() => supportsWebGL2(), []);
  const overlayRef = useRef<GoogleMapsOverlay | null>(null);

  useEffect(() => {
    onWebglUnavailable?.(!webglReady);
  }, [onWebglUnavailable, webglReady]);

  const overlay = useMemo(() => {
    if (!webglReady) return null;
    try {
      return new GoogleMapsOverlay({ interleaved: true });
    } catch {
      return null;
    }
  }, [webglReady]);

  useEffect(() => {
    overlayRef.current = overlay;
    if (!map || !overlay) return;
    try {
      overlay.setMap(map);
    } catch {
      onWebglUnavailable?.(true);
    }
    return () => {
      try {
        overlay.setMap(null);
      } catch {
        // Ignore cleanup errors if map already unmounted
      }
    };
  }, [map, overlay, onWebglUnavailable]);

  useEffect(() => {
    return () => {
      if (overlayRef.current) {
        try {
          overlayRef.current.finalize();
        } catch {
          // Safe cleanup on unmount
        }
        overlayRef.current = null;
      }
    };
  }, []);

  const densityPoints = useMemo(
    () => buildTrafficDensityPoints(trafficSnapshot, computedRoutes),
    [trafficSnapshot, computedRoutes]
  );

  const layers: LayersList = useMemo(() => {
    if (!isLayerVisible || densityPoints.length === 0) return [];
    return [
      new HeatmapLayer<TrafficDensityPoint>({
        id: 'trafficconnect-density-heatmap',
        data: densityPoints,
        getPosition: (d) => d.position,
        getWeight: (d) => d.weight,
        radiusPixels,
        intensity,
        threshold: 0.05,
        aggregation: 'SUM',
        opacity,
        colorRange: TRAFFIC_HEATMAP_COLOR_RANGE,
        visible: isLayerVisible,
      }),
    ];
  }, [densityPoints, intensity, isLayerVisible, opacity, radiusPixels]);

  useEffect(() => {
    if (!overlay) return;
    try {
      overlay.setProps({ layers });
    } catch {
      onWebglUnavailable?.(true);
    }
  }, [layers, overlay, onWebglUnavailable]);

  return null;
};

/**
 * Lightweight SVG heatmap layer used inside the DemoVectorMap fallback so
 * traffic density heat zones remain visible even when Google Maps credentials
 * or WebGL2 are unavailable.
 */
export const DemoTrafficHeatmapSvg: React.FC<{
  points: TrafficDensityPoint[];
  project: (pt: LatLng) => { x: number; y: number };
}> = ({ points, project }) => {
  if (points.length === 0) return null;

  return (
    <g aria-label="Traffic density heatmap overlay" opacity="0.82">
      <defs>
        <radialGradient id="tc-heat-high" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#DC2626" stopOpacity="0.62" />
          <stop offset="45%" stopColor="#F97316" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tc-heat-mid" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.5" />
          <stop offset="55%" stopColor="#06B6D4" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#16A34A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tc-heat-low" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#16A34A" stopOpacity="0.36" />
          <stop offset="60%" stopColor="#06B6D4" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
        </radialGradient>
      </defs>
      {points.map((pt, idx) => {
        const projected = project({ lat: pt.position[1], lng: pt.position[0] });
        const gradientId =
          pt.weight >= 0.78
            ? 'url(#tc-heat-high)'
            : pt.weight >= 0.42
              ? 'url(#tc-heat-mid)'
              : 'url(#tc-heat-low)';
        const radius = pt.weight >= 0.78 ? 44 : pt.weight >= 0.42 ? 36 : 28;
        return (
          <circle
            key={`heat-${idx}-${pt.roadName}`}
            cx={projected.x}
            cy={projected.y}
            r={radius}
            fill={gradientId}
            pointerEvents="none"
          />
        );
      })}
    </g>
  );
};
