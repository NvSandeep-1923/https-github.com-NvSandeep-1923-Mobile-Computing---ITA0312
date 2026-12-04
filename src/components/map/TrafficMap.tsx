import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMapView,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Flame,
  Layers,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTraffic } from '../../contexts/TrafficContext';
import type { ComputedRouteOption, LatLng, TrafficIncident } from '../../types/traffic';
import {
  buildTrafficDensityPoints,
  DemoTrafficHeatmapSvg,
  TrafficHeatmap,
} from './TrafficHeatmap';

interface TrafficMapProps {
  heightClass?: string;
  showRoutePolylines?: boolean;
  enableHeatmap?: boolean;
  customRouteEndpoints?: {
    start?: LatLng;
    end?: LatLng;
    startLabel?: string;
    endLabel?: string;
  } | null;
  incidentFilter?: string;
}

function getRouteStrokeColor(
  route: ComputedRouteOption,
  isSelected: boolean
): string {
  if (isSelected) return '#2563EB';
  if (route.trafficCondition === 'smooth') return '#16A34A';
  if (route.trafficCondition === 'moderate') return '#F59E0B';
  return '#DC2626';
}

function getIncidentColor(severity: TrafficIncident['severity']): string {
  switch (severity) {
    case 'critical':
      return '#DC2626';
    case 'high':
      return '#EA580C';
    case 'medium':
      return '#F59E0B';
    default:
      return '#2563EB';
  }
}

function IncidentMarkerItem({
  incident,
  onSelect,
  isSelected,
  onClose,
}: {
  incident: TrafficIncident;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const color = getIncidentColor(incident.severity);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={incident.position}
        onClick={onSelect}
        title={incident.title}
      >
        <Pin
          background={color}
          borderColor="#ffffff"
          glyphColor="#ffffff"
          scale={1.05}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={260}>
          <div className="p-1 text-slate-900">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {incident.incidentType} · {incident.isDemo ? 'Demo Feed' : 'Live'}
            </div>
            <div className="text-sm font-semibold mt-0.5">{incident.title}</div>
            <div className="text-xs text-slate-600 mt-1">{incident.roadName}</div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {incident.description}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function GoogleMapOverlays({
  showRoutePolylines,
  enableHeatmap,
  incidentFilter,
  customRouteEndpoints,
}: {
  showRoutePolylines: boolean;
  enableHeatmap: boolean;
  incidentFilter?: string;
  customRouteEndpoints?: TrafficMapProps['customRouteEndpoints'];
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const {
    mapCenter,
    mapZoom,
    showTrafficLayer,
    showIncidents,
    trafficSnapshot,
    gpsState,
    origin,
    destination,
    computedRoutes,
    selectedRouteId,
  } = useTraffic();

  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  // Sync TrafficLayer
  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!trafficLayerRef.current) {
      trafficLayerRef.current = new mapsLib.TrafficLayer();
    }
    trafficLayerRef.current.setMap(showTrafficLayer ? map : null);
    return () => {
      trafficLayerRef.current?.setMap(null);
    };
  }, [map, mapsLib, showTrafficLayer]);

  // Sync camera center/zoom smoothly when context viewport changes
  useEffect(() => {
    if (!map) return;
    map.panTo(mapCenter);
  }, [map, mapCenter]);

  useEffect(() => {
    if (!map) return;
    map.setZoom(mapZoom);
  }, [map, mapZoom]);

  // Draw route polylines + GPS trail
  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    if (!map || !mapsLib) return;

    if (showRoutePolylines && computedRoutes.length > 0) {
      const ordered = [...computedRoutes].sort((a, b) =>
        a.id === selectedRouteId ? 1 : b.id === selectedRouteId ? -1 : 0
      );

      ordered.forEach((route) => {
        const isSelected = route.id === selectedRouteId;
        const poly = new mapsLib.Polyline({
          path: route.path,
          geodesic: true,
          strokeColor: getRouteStrokeColor(route, isSelected),
          strokeOpacity: isSelected ? 0.95 : 0.65,
          strokeWeight: isSelected ? 6 : 4,
          zIndex: isSelected ? 20 : 10,
          map,
        });
        polylinesRef.current.push(poly);
      });
    }

    if (gpsState.trail.length > 1) {
      const trailPoly = new mapsLib.Polyline({
        path: gpsState.trail,
        geodesic: true,
        strokeColor: '#06B6D4',
        strokeOpacity: 0.9,
        strokeWeight: 4,
        zIndex: 25,
        map,
      });
      polylinesRef.current.push(trailPoly);
    }

    if (customRouteEndpoints?.start && customRouteEndpoints?.end) {
      const customPoly = new mapsLib.Polyline({
        path: [customRouteEndpoints.start, customRouteEndpoints.end],
        geodesic: true,
        strokeColor: '#2563EB',
        strokeOpacity: 0.9,
        strokeWeight: 5,
        zIndex: 30,
        map,
      });
      polylinesRef.current.push(customPoly);
    }

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [
    computedRoutes,
    customRouteEndpoints,
    gpsState.trail,
    map,
    mapsLib,
    selectedRouteId,
    showRoutePolylines,
  ]);

  const incidents = useMemo(() => {
    const list = trafficSnapshot?.incidents ?? [];
    if (!incidentFilter || incidentFilter === 'all') return list;
    return list.filter(
      (i) => i.incidentType.toLowerCase() === incidentFilter.toLowerCase()
    );
  }, [incidentFilter, trafficSnapshot]);

  const startPos = customRouteEndpoints?.start ?? origin.coords;
  const endPos = customRouteEndpoints?.end ?? destination.coords;

  return (
    <>
      {gpsState.currentPosition && (
        <AdvancedMarker
          position={gpsState.currentPosition}
          title={
            gpsState.isManualLocation
              ? gpsState.manualLabel || 'Selected Location'
              : 'Your Current GPS Position'
          }
        >
          <div className="relative flex items-center justify-center">
            <span className="w-5 h-5 rounded-full bg-[#06B6D4] border-2 border-white shadow-md flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-white" />
            </span>
          </div>
        </AdvancedMarker>
      )}

      {(showRoutePolylines || customRouteEndpoints?.start) && (
        <>
          <AdvancedMarker
            position={startPos}
            title={customRouteEndpoints?.startLabel || origin.label}
          >
            <Pin background="#16A34A" borderColor="#ffffff" glyphColor="#ffffff" glyphText="A" />
          </AdvancedMarker>
          <AdvancedMarker
            position={endPos}
            title={customRouteEndpoints?.endLabel || destination.label}
          >
            <Pin background="#123B67" borderColor="#ffffff" glyphColor="#ffffff" glyphText="B" />
          </AdvancedMarker>
        </>
      )}

      {enableHeatmap && <TrafficHeatmap />}

      {showIncidents &&
        incidents.map((inc) => (
          <IncidentMarkerItem
            key={inc.id}
            incident={inc}
            isSelected={selectedIncidentId === inc.id}
            onSelect={() => setSelectedIncidentId(inc.id)}
            onClose={() => setSelectedIncidentId(null)}
          />
        ))}
    </>
  );
}

/**
 * Interactive SVG Vector Demo Map fallback used ONLY if Google Maps credentials
 * are unavailable or quota is exceeded, keeping full zoom/pan/markers/route interaction.
 */
function DemoVectorMap({
  showRoutePolylines,
  enableHeatmap,
  incidentFilter,
  customRouteEndpoints,
}: {
  showRoutePolylines: boolean;
  enableHeatmap: boolean;
  incidentFilter?: string;
  customRouteEndpoints?: TrafficMapProps['customRouteEndpoints'];
}) {
  const {
    mapCenter,
    mapZoom,
    showTrafficLayer,
    showHeatmap,
    showIncidents,
    trafficSnapshot,
    gpsState,
    origin,
    destination,
    computedRoutes,
    selectedRouteId,
  } = useTraffic();
  const [activePopup, setActivePopup] = useState<TrafficIncident | null>(null);

  const densityPoints = useMemo(
    () =>
      enableHeatmap && showHeatmap
        ? buildTrafficDensityPoints(trafficSnapshot, computedRoutes)
        : [],
    [computedRoutes, enableHeatmap, showHeatmap, trafficSnapshot]
  );

  const scale = Math.pow(1.35, mapZoom - 13) * 4200;

  const project = useCallback(
    (pt: LatLng): { x: number; y: number } => {
      const dx = (pt.lng - mapCenter.lng) * scale;
      const dy = -(pt.lat - mapCenter.lat) * scale;
      return { x: 400 + dx, y: 240 + dy };
    },
    [mapCenter, scale]
  );

  const incidents = useMemo(() => {
    const list = trafficSnapshot?.incidents ?? [];
    if (!incidentFilter || incidentFilter === 'all') return list;
    return list.filter(
      (i) => i.incidentType.toLowerCase() === incidentFilter.toLowerCase()
    );
  }, [incidentFilter, trafficSnapshot]);

  const toPointsAttr = (pts: LatLng[]) =>
    pts
      .map((p) => {
        const proj = project(p);
        return `${proj.x.toFixed(1)},${proj.y.toFixed(1)}`;
      })
      .join(' ');

  const startPt = project(customRouteEndpoints?.start ?? origin.coords);
  const endPt = project(customRouteEndpoints?.end ?? destination.coords);
  const gpsPt = gpsState.currentPosition ? project(gpsState.currentPosition) : null;

  return (
    <div className="relative w-full h-full bg-slate-100 dark:bg-slate-900 overflow-hidden select-none">
      <svg
        viewBox="0 0 800 480"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <pattern id="tc-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="currentColor"
              className="text-slate-200/80 dark:text-slate-800"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="800" height="480" fill="url(#tc-grid)" />

        {/* Urban arterial backdrop lines */}
        <g className="stroke-slate-300/70 dark:stroke-slate-700/60" strokeWidth="3" fill="none">
          <path d="M 0 120 L 800 140" />
          <path d="M 0 250 L 800 235" />
          <path d="M 0 370 L 800 390" />
          <path d="M 180 0 L 160 480" />
          <path d="M 410 0 L 425 480" />
          <path d="M 630 0 L 610 480" />
        </g>

        {/* Simulated traffic segments */}
        {showTrafficLayer &&
          trafficSnapshot?.segments.map((seg) => {
            const color =
              seg.condition === 'smooth'
                ? '#16A34A'
                : seg.condition === 'moderate'
                  ? '#F59E0B'
                  : '#DC2626';
            return (
              <polyline
                key={seg.id}
                points={toPointsAttr(seg.path)}
                fill="none"
                stroke={color}
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.82"
              />
            );
          })}

        {/* Traffic density heatmap overlay */}
        {enableHeatmap && showHeatmap && (
          <DemoTrafficHeatmapSvg points={densityPoints} project={project} />
        )}

        {/* Computed routes */}
        {showRoutePolylines &&
          computedRoutes.map((route) => {
            const isSelected = route.id === selectedRouteId;
            return (
              <polyline
                key={route.id}
                points={toPointsAttr(route.path)}
                fill="none"
                stroke={getRouteStrokeColor(route, isSelected)}
                strokeWidth={isSelected ? 6 : 3.5}
                strokeDasharray={isSelected ? undefined : '8 6'}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={isSelected ? 0.95 : 0.7}
              />
            );
          })}

        {/* GPS breadcrumb trail */}
        {gpsState.trail.length > 1 && (
          <polyline
            points={toPointsAttr(gpsState.trail)}
            fill="none"
            stroke="#06B6D4"
            strokeWidth="4"
            strokeLinecap="round"
          />
        )}

        {/* Start & End markers */}
        {(showRoutePolylines || customRouteEndpoints?.start) && (
          <>
            <g transform={`translate(${startPt.x}, ${startPt.y})`}>
              <circle r="11" fill="#16A34A" stroke="#fff" strokeWidth="2.5" />
              <text
                textAnchor="middle"
                dy="4"
                fill="#fff"
                fontSize="11"
                fontWeight="700"
              >
                A
              </text>
            </g>
            <g transform={`translate(${endPt.x}, ${endPt.y})`}>
              <circle r="11" fill="#123B67" stroke="#fff" strokeWidth="2.5" />
              <text
                textAnchor="middle"
                dy="4"
                fill="#fff"
                fontSize="11"
                fontWeight="700"
              >
                B
              </text>
            </g>
          </>
        )}

        {/* Incident Markers */}
        {showIncidents &&
          incidents.map((inc) => {
            const pt = project(inc.position);
            return (
              <g
                key={inc.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => setActivePopup(inc)}
                className="cursor-pointer"
              >
                <circle
                  r="11"
                  fill={getIncidentColor(inc.severity)}
                  stroke="#fff"
                  strokeWidth="2"
                />
                <text
                  textAnchor="middle"
                  dy="4"
                  fill="#fff"
                  fontSize="11"
                  fontWeight="700"
                >
                  !
                </text>
              </g>
            );
          })}

        {/* Current GPS Marker */}
        {gpsPt && (
          <g transform={`translate(${gpsPt.x}, ${gpsPt.y})`}>
            <circle r="13" fill="#06B6D4" opacity="0.25" />
            <circle r="7" fill="#06B6D4" stroke="#fff" strokeWidth="2.5" />
          </g>
        )}
      </svg>

      {activePopup && (
        <div className="absolute bottom-14 left-4 max-w-xs glass-panel rounded-xl p-3 z-20">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold uppercase text-amber-600 dark:text-amber-400">
                {activePopup.incidentType} · Simulated Demo
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activePopup.title}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActivePopup(null)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white px-1"
            >
              Close
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            {activePopup.roadName} — {activePopup.description}
          </p>
        </div>
      )}

      <div className="absolute top-3 left-3 glass-panel rounded-lg px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200">
        Interactive Demo Vector Map · Simulated Traffic Overlay
      </div>
    </div>
  );
}

export const TrafficMap: React.FC<TrafficMapProps> = ({
  heightClass = 'h-[480px]',
  showRoutePolylines = true,
  enableHeatmap = false,
  customRouteEndpoints = null,
  incidentFilter = 'all',
}) => {
  const { preferences } = useAuth();
  const {
    mapCenter,
    mapZoom,
    setMapViewport,
    showTrafficLayer,
    setShowTrafficLayer,
    showHeatmap,
    setShowHeatmap,
    showIncidents,
    setShowIncidents,
    gpsState,
    requestSinglePosition,
  } = useTraffic();

  const status = useApiLoadingStatus();
  const hasApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [quotaFallback, setQuotaFallback] = useState(false);

  useEffect(() => {
    const onQuota = () => setQuotaFallback(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const useDemoFallback =
    !hasApiKey ||
    quotaFallback ||
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE;

  const containerClasses = isFullscreen
    ? 'fixed inset-0 z-50 glass-canvas p-2'
    : `relative w-full ${heightClass} glass-card overflow-hidden`;

  return (
    <div className={containerClasses}>
      <div className="w-full h-full relative rounded-[11px] overflow-hidden">
        {useDemoFallback ? (
          <DemoVectorMap
            showRoutePolylines={showRoutePolylines}
            enableHeatmap={enableHeatmap}
            incidentFilter={incidentFilter}
            customRouteEndpoints={customRouteEndpoints}
          />
        ) : (
          <GoogleMapView
            defaultCenter={mapCenter}
            defaultZoom={mapZoom}
            mapId="DEMO_MAP_ID"
            mapTypeId={preferences.mapSettings.mapStyle || 'roadmap'}
            colorScheme={preferences.theme === 'dark' ? 'DARK' : 'LIGHT'}
            gestureHandling="greedy"
            disableDefaultUI
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <GoogleMapOverlays
              showRoutePolylines={showRoutePolylines}
              enableHeatmap={enableHeatmap}
              incidentFilter={incidentFilter}
              customRouteEndpoints={customRouteEndpoints}
            />
          </GoogleMapView>
        )}

        {/* Map Controls Overlay (Top-Right) */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            title="Zoom in"
            onClick={() => setMapViewport(mapCenter, Math.min(20, mapZoom + 1))}
            className="w-9 h-9 rounded-lg glass-panel flex items-center justify-center text-slate-700 dark:text-slate-200"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Zoom out"
            onClick={() => setMapViewport(mapCenter, Math.max(4, mapZoom - 1))}
            className="w-9 h-9 rounded-lg glass-panel flex items-center justify-center text-slate-700 dark:text-slate-200"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Center on current GPS location"
            onClick={() => {
              if (gpsState.currentPosition) {
                setMapViewport(gpsState.currentPosition, 14);
              } else {
                void requestSinglePosition();
              }
            }}
            className="w-9 h-9 rounded-lg glass-panel flex items-center justify-center text-[#2563EB] dark:text-[#06B6D4]"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
          <button
            type="button"
            title={showTrafficLayer ? 'Hide traffic layer' : 'Show traffic layer'}
            onClick={() => setShowTrafficLayer(!showTrafficLayer)}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center shadow-sm transition-colors ${
              showTrafficLayer
                ? 'bg-[#123B67] text-white border-[#123B67]'
                : 'glass-panel text-slate-700 dark:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
          </button>
          {enableHeatmap && (
            <button
              type="button"
              title={showHeatmap ? 'Hide traffic density heatmap' : 'Show traffic density heatmap'}
              aria-label={showHeatmap ? 'Hide traffic density heatmap' : 'Show traffic density heatmap'}
              onClick={() => setShowHeatmap(!showHeatmap)}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center shadow-sm transition-colors ${
                showHeatmap
                  ? 'bg-[#EA580C] text-white border-[#EA580C]'
                  : 'glass-panel text-slate-700 dark:text-slate-200'
              }`}
            >
              <Flame className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            title={showIncidents ? 'Hide incidents' : 'Show incidents'}
            onClick={() => setShowIncidents(!showIncidents)}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center shadow-sm transition-colors ${
              showIncidents
                ? 'bg-amber-600 text-white border-amber-600'
                : 'glass-panel text-slate-700 dark:text-slate-200'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </button>
          <button
            type="button"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            onClick={() => setIsFullscreen((f) => !f)}
            className="w-9 h-9 rounded-lg glass-panel flex items-center justify-center text-slate-700 dark:text-slate-200"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Map Legend (Bottom-Left) */}
        <div className="absolute bottom-3 left-3 z-20 glass-panel rounded-lg px-3 py-2 text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 dark:text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded-sm bg-[#16A34A]" /> Smooth
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded-sm bg-[#F59E0B]" /> Slow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded-sm bg-[#DC2626]" /> Heavy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded-sm bg-[#2563EB]" /> Selected Route
          </span>
          {enableHeatmap && showHeatmap && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-8 h-1.5 rounded-sm bg-gradient-to-r from-[#16A34A] via-[#F59E0B] to-[#DC2626]" />
              Density Heatmap
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Navigation className="w-3 h-3 text-[#06B6D4]" /> GPS
          </span>
        </div>
      </div>
    </div>
  );
};
