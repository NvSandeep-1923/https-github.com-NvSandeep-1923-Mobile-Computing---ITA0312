import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  Clock,
  Navigation,
  Route as RouteIcon,
  ShieldAlert,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../components/layout/AppShell';
import { TrafficMap } from '../components/map/TrafficMap';
import { PlaceSearchInput } from '../components/routes/PlaceSearchInput';
import { useAuth } from '../contexts/AuthContext';
import { useTraffic } from '../contexts/TrafficContext';
import { useGoogleRoutes } from '../hooks/useGoogleRoutes';
import { requestAiTrafficBrief } from '../services/apiClient';
import type { ComputedRouteOption, TravelMode } from '../types/traffic';
import { formatDistance, formatDuration } from '../utils/geo';

const BACKDROP_IMAGE_URL = '/src/assets/images/highway_network_backdrop_1796053002023.jpg';

const TRAVEL_MODES: Array<{ id: TravelMode; label: string }> = [
  { id: 'DRIVING', label: 'Car' },
  { id: 'TWO_WHEELER', label: 'Two-Wheeler' },
  { id: 'TRANSIT', label: 'Transit' },
  { id: 'WALKING', label: 'Walk' },
  { id: 'BICYCLING', label: 'Cycle' },
];

function tierLabel(cat: ComputedRouteOption['category']): string {
  if (cat === 'recommended') return 'Recommended';
  if (cat === 'alternative_1') return 'Alternative 1';
  return 'Alternative 2';
}

function shortTierLabel(cat: ComputedRouteOption['category']): string {
  if (cat === 'recommended') return 'Recommended';
  if (cat === 'alternative_1') return 'Alt Route 1';
  return 'Alt Route 2';
}

function conditionMeta(cond: ComputedRouteOption['trafficCondition']): {
  label: string;
  textClass: string;
  barColor: string;
} {
  if (cond === 'smooth') {
    return {
      label: 'Smooth Flow',
      textClass: 'text-[#16A34A]',
      barColor: '#16A34A',
    };
  }
  if (cond === 'moderate') {
    return {
      label: 'Slow-Moving',
      textClass: 'text-[#F59E0B]',
      barColor: '#F59E0B',
    };
  }
  return {
    label: 'Heavy Congestion',
    textClass: 'text-[#DC2626]',
    barColor: '#DC2626',
  };
}

interface RouteChartRow {
  id: string;
  label: string;
  routeName: string;
  durationMin: number;
  staticDurationMin: number;
  deltaVsFastestMin: number;
  trafficDelayMin: number;
  distanceKm: number;
  congestionLabel: string;
  barColor: string;
}

const GLASS_CARD = 'glass-card';

export const RoutePlannerPage: React.FC = () => {
  const { preferences } = useAuth();
  const {
    origin,
    destination,
    setOrigin,
    setDestination,
    travelMode,
    setTravelMode,
    avoidTolls,
    setAvoidTolls,
    avoidHighways,
    setAvoidHighways,
    computedRoutes,
    selectedRouteId,
    setSelectedRouteId,
    routingProviderLabel,
    routingIsDemo,
    routingLimitationNote,
    isComputingRoutes,
    routeError,
    requestSinglePosition,
    gpsState,
    activeJourney,
    startNavigation,
    endNavigation,
    setMapViewport,
  } = useTraffic();

  const { calculateRoutes } = useGoogleRoutes();
  const unit = preferences.mapSettings.distanceUnit || 'km';

  const [navLoading, setNavLoading] = useState(false);
  const [navNotice, setNavNotice] = useState<string | null>(null);
  const [aiComparison, setAiComparison] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [chartView, setChartView] = useState<'duration' | 'delta'>('duration');

  const selectedRoute = useMemo(
    () =>
      computedRoutes.find((r) => r.id === selectedRouteId) ??
      computedRoutes[0] ??
      null,
    [computedRoutes, selectedRouteId]
  );

  const comparisonMetrics = useMemo(() => {
    if (computedRoutes.length === 0) {
      return {
        fastestMin: 0,
        slowestMin: 0,
        maxSavingsMin: 0,
        rows: [] as RouteChartRow[],
      };
    }

    const fastestMin = Math.min(...computedRoutes.map((r) => r.durationMin));
    const slowestMin = Math.max(...computedRoutes.map((r) => r.durationMin));

    const rows: RouteChartRow[] = computedRoutes.map((route) => {
      const meta = conditionMeta(route.trafficCondition);
      return {
        id: route.id,
        label: shortTierLabel(route.category),
        routeName: route.name,
        durationMin: route.durationMin,
        staticDurationMin: route.staticDurationMin,
        deltaVsFastestMin: Math.max(0, route.durationMin - fastestMin),
        trafficDelayMin: Math.max(0, route.durationMin - route.staticDurationMin),
        distanceKm: route.distanceKm,
        congestionLabel: meta.label,
        barColor: route.id === selectedRoute?.id ? '#2563EB' : meta.barColor,
      };
    });

    return {
      fastestMin,
      slowestMin,
      maxSavingsMin: Math.max(0, slowestMin - fastestMin),
      rows,
    };
  }, [computedRoutes, selectedRoute?.id]);

  const handleUseGpsOrigin = async () => {
    const pos = gpsState.currentPosition ?? (await requestSinglePosition());
    if (pos) {
      setOrigin({
        label:
          gpsState.manualLabel ||
          `Current GPS (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})`,
        coords: pos,
      });
    }
  };

  const handleSwapEndpoints = () => {
    const prevOrigin = origin;
    setOrigin(destination);
    setDestination(prevOrigin);
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setNavNotice(null);
    await calculateRoutes();
    setMapViewport(origin.coords, 13);
  };

  const handleStartNav = async () => {
    if (!selectedRoute) return;
    setNavLoading(true);
    setNavNotice(null);
    try {
      await startNavigation(selectedRoute);
      setNavNotice(
        `Navigation started on ${selectedRoute.name}. Trip logged in Firestore.`
      );
    } catch (err) {
      setNavNotice(
        err instanceof Error ? err.message : 'Could not start navigation.'
      );
    } finally {
      setNavLoading(false);
    }
  };

  const handleEndNav = async () => {
    setNavLoading(true);
    try {
      await endNavigation('completed');
      setNavNotice('Journey marked completed in Journey History.');
    } finally {
      setNavLoading(false);
    }
  };

  const handleAiCompare = async () => {
    if (computedRoutes.length === 0) return;
    setAiLoading(true);
    try {
      const res = await requestAiTrafficBrief({
        mode: 'route_comparison',
        contextData: {
          origin: origin.label,
          destination: destination.label,
          travelMode,
          routes: computedRoutes.map((r) => ({
            name: r.name,
            category: r.category,
            distanceKm: r.distanceKm,
            durationMin: r.durationMin,
            trafficCondition: r.trafficCondition,
          })),
        },
      });
      setAiComparison(res.summary);
    } catch {
      setAiComparison('Unable to generate route comparison right now.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <AppShell title="Route Planner & Alternative Routes">
      <div className="relative rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
        {/* Atmospheric Highway Network Backdrop with Measured Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none overflow-hidden bg-gradient-to-br from-slate-200 via-blue-50 to-cyan-50 dark:from-[#0B1220] dark:via-[#123B67]/30 dark:to-[#0B1220]"
        >
          {!backdropFailed && (
            <img
              src={BACKDROP_IMAGE_URL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
              className="w-full h-full object-cover opacity-30 dark:opacity-25 scale-105"
            />
          )}
          <div className="absolute inset-0 bg-[#F5F7FB]/82 dark:bg-[#0B1220]/82 backdrop-blur-[2px]" />
        </div>

        <div className="relative z-10 p-4 sm:p-6 space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white tracking-tight text-balance">
                Route Assistance &amp; Alternative Routes
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Provider:{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {routingProviderLabel}
                </span>{' '}
                <span aria-hidden="true">·</span>{' '}
                <span>
                  {routingIsDemo ? 'Demo Fallback Mode' : 'Live Google Routes'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeJourney ? (
                <button
                  type="button"
                  onClick={() => void handleEndNav()}
                  disabled={navLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-green-700 text-white text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5" />
                  End Active Journey
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStartNav()}
                  disabled={navLoading || !selectedRoute}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B67] hover:bg-[#0E2E52] text-white text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Start Navigation
                </button>
              )}
            </div>
          </div>

          {routingLimitationNote && (
            <div className="p-3 rounded-xl border border-blue-200/80 dark:border-blue-900/80 bg-blue-50/85 dark:bg-blue-950/50 backdrop-blur-md text-xs text-blue-900 dark:text-blue-200">
              {routingLimitationNote}
            </div>
          )}

          {navNotice && (
            <div className="p-3 rounded-xl border border-green-200/80 dark:border-green-900/80 bg-green-50/85 dark:bg-green-950/50 backdrop-blur-md text-xs text-green-900 dark:text-green-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{navNotice}</span>
            </div>
          )}

          {routeError && (
            <div className="p-3 rounded-xl border border-red-200/80 dark:border-red-900/80 bg-red-50/85 dark:bg-red-950/50 backdrop-blur-md text-xs text-red-700 dark:text-red-300">
              {routeError}
            </div>
          )}

          {/* Top Split: Controls + Interactive Map */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Controls + Quick Route Cards */}
            <div className="xl:col-span-5 space-y-5">
              <form
                onSubmit={(e) => void handleCalculate(e)}
                className={`${GLASS_CARD} p-5 space-y-4`}
              >
                <PlaceSearchInput
                  label="Starting Point"
                  value={origin.label}
                  placeholder="Enter origin or use GPS..."
                  showCurrentLocationButton
                  onUseCurrentLocation={() => void handleUseGpsOrigin()}
                  onSelect={setOrigin}
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSwapEndpoints}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    Swap origin &amp; destination
                  </button>
                </div>

                <PlaceSearchInput
                  label="Destination"
                  value={destination.label}
                  placeholder="Search destination address or hub..."
                  onSelect={setDestination}
                />

                {/* Travel Mode */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Travel Mode
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                    {TRAVEL_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setTravelMode(m.id)}
                        className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                          travelMode === m.id
                            ? 'bg-[#123B67] text-white border-[#123B67]'
                            : 'bg-white/70 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Modifiers */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={avoidTolls}
                      onChange={(e) => setAvoidTolls(e.target.checked)}
                      className="rounded border-slate-300 text-[#2563EB]"
                    />
                    Avoid tolls
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={avoidHighways}
                      onChange={(e) => setAvoidHighways(e.target.checked)}
                      className="rounded border-slate-300 text-[#2563EB]"
                    />
                    Avoid highways
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isComputingRoutes}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <RouteIcon className="w-4 h-4" />
                  {isComputingRoutes ? 'Calculating Routes...' : 'Find & Compare Routes'}
                </button>
              </form>

              {/* Route Selection Cards */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Route Options ({computedRoutes.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => void handleAiCompare()}
                    disabled={aiLoading || computedRoutes.length === 0}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] hover:underline disabled:opacity-50 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiLoading ? 'Comparing...' : 'AI Trade-off Brief'}
                  </button>
                </div>

                {aiComparison && (
                  <div className="p-3 rounded-xl border border-blue-200/80 dark:border-blue-900/80 bg-blue-50/85 dark:bg-blue-950/50 backdrop-blur-md text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    {aiComparison}
                  </div>
                )}

                {computedRoutes.map((route) => {
                  const isSelected = route.id === selectedRoute?.id;
                  const cond = conditionMeta(route.trafficCondition);
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => setSelectedRouteId(route.id)}
                      className={`w-full text-left p-4 transition-colors ${
                        isSelected
                          ? 'glass-card border-[#2563EB] ring-1 ring-[#2563EB]'
                          : 'glass-card-interactive'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#2563EB] dark:text-[#06B6D4]">
                          {tierLabel(route.category)}
                        </span>
                        <span className={`font-semibold ${cond.textClass}`}>
                          {cond.label}
                        </span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {route.name}
                        </span>
                        <span className="text-base font-mono tabular-nums font-bold text-[#123B67] dark:text-white shrink-0">
                          {formatDuration(route.durationMin)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{formatDistance(route.distanceKm, unit)}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          No-traffic: {formatDuration(route.staticDurationMin)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                        {route.recommendationReason}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Interactive Map + Turn-by-Turn Guidance */}
            <div className="xl:col-span-7 space-y-5">
              <div className={`${GLASS_CARD} p-1.5`}>
                <TrafficMap heightClass="h-[460px] lg:h-[520px]" showRoutePolylines />
              </div>

              {selectedRoute && (
                <div className={`${GLASS_CARD} p-5`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Turn-by-Turn Route Summary: {selectedRoute.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {formatDistance(selectedRoute.distanceKm, unit)}{' '}
                        <span aria-hidden="true">·</span>{' '}
                        {formatDuration(selectedRoute.durationMin)}{' '}
                        <span aria-hidden="true">·</span>{' '}
                        {selectedRoute.isDemo ? 'Simulated Guidance' : 'Google Routes API'}
                      </p>
                    </div>
                  </div>

                  {selectedRoute.warnings.length > 0 && (
                    <div className="mb-3 p-2.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{selectedRoute.warnings.join(' · ')}</span>
                    </div>
                  )}

                  <ol className="space-y-2.5">
                    {selectedRoute.steps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start justify-between gap-3 py-2 border-b last:border-b-0 border-slate-200/70 dark:border-slate-700/60 text-xs"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono tabular-nums font-semibold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-slate-700 dark:text-slate-200 leading-relaxed">
                            {step.instruction}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {step.distanceMeters >= 1000
                            ? `${(step.distanceMeters / 1000).toFixed(1)} km`
                            : `${step.distanceMeters} m`}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </div>

          {/* Alternative Routes Comparison Table & Recharts Time Difference Visualization */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
            {/* Comparison Table (7 cols) */}
            <div className={`${GLASS_CARD} xl:col-span-7 p-5 flex flex-col`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Alternative Routes Comparison Table
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Side-by-side comparison of travel time, distance, and traffic congestion across computed corridors
                  </p>
                </div>
                {comparisonMetrics.rows.length > 1 && (
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#16A34A]">
                    Up to {comparisonMetrics.maxSavingsMin} min faster than slowest option
                  </span>
                )}
              </div>

              {isComputingRoutes ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Calculating alternative route metrics...
                </div>
              ) : computedRoutes.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Enter an origin and destination above and click Find &amp; Compare Routes to populate the table.
                </div>
              ) : (
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200/80 dark:border-slate-700/70 text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 pr-3 font-medium">Route</th>
                        <th className="py-2.5 pr-3 font-medium text-right">Travel Time</th>
                        <th className="py-2.5 pr-3 font-medium text-right">Time Diff</th>
                        <th className="py-2.5 pr-3 font-medium text-right">Distance</th>
                        <th className="py-2.5 pr-3 font-medium">Congestion</th>
                        <th className="py-2.5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/70">
                      {computedRoutes.map((route) => {
                        const isSelected = route.id === selectedRoute?.id;
                        const delta = Math.max(
                          0,
                          route.durationMin - comparisonMetrics.fastestMin
                        );
                        const cond = conditionMeta(route.trafficCondition);

                        return (
                          <tr
                            key={route.id}
                            onClick={() => setSelectedRouteId(route.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50/75 dark:bg-blue-950/35'
                                : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="py-3 pr-3">
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {route.name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {tierLabel(route.category)} · Baseline{' '}
                                <span className="font-mono tabular-nums">
                                  {formatDuration(route.staticDurationMin)}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 pr-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white whitespace-nowrap">
                              {formatDuration(route.durationMin)}
                            </td>
                            <td className="py-3 pr-3 text-right font-mono tabular-nums whitespace-nowrap">
                              {delta === 0 ? (
                                <span className="font-semibold text-[#16A34A]">
                                  Fastest
                                </span>
                              ) : (
                                <span className="font-semibold text-[#F59E0B]">
                                  +{delta} min
                                </span>
                              )}
                            </td>
                            <td className="py-3 pr-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {formatDistance(route.distanceKm, unit)}
                            </td>
                            <td className="py-3 pr-3 whitespace-nowrap">
                              <span className={`font-semibold ${cond.textClass}`}>
                                {cond.label}
                              </span>
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRouteId(route.id);
                                }}
                                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                                  isSelected
                                    ? 'bg-[#123B67] text-white border-[#123B67]'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                                }`}
                              >
                                {isSelected ? 'Selected' : 'Select'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recharts Travel Time Difference Chart (5 cols) */}
            <div className={`${GLASS_CARD} xl:col-span-5 p-5 flex flex-col`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#2563EB] dark:text-[#06B6D4]" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Travel Time Difference Chart
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {chartView === 'duration'
                        ? 'Estimated travel time vs no-traffic baseline (min)'
                        : 'Extra minutes compared to fastest route (+min)'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100/90 dark:bg-slate-900/90">
                  <button
                    type="button"
                    onClick={() => setChartView('duration')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      chartView === 'duration'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Total vs Free-Flow
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartView('delta')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      chartView === 'delta'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Time Delta
                  </button>
                </div>
              </div>

              {comparisonMetrics.rows.length === 0 ? (
                <div className="h-60 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  Calculate routes to visualize travel time differences.
                </div>
              ) : (
                <div className="h-64 w-full flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    {chartView === 'duration' ? (
                      <BarChart
                        data={comparisonMetrics.rows}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#94a3b8"
                          strokeOpacity={0.28}
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#64748b' }}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          unit="m"
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#1e293b',
                            borderRadius: '8px',
                            color: '#f8fafc',
                            fontSize: '12px',
                          }}
                          formatter={(value, name) => [`${value} min`, String(name)]}
                          labelFormatter={(_label, payload) => {
                            const row = payload?.[0]?.payload as RouteChartRow | undefined;
                            return row
                              ? `${row.routeName} (${row.congestionLabel})`
                              : '';
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Bar
                          dataKey="durationMin"
                          name="Estimated Time"
                          radius={[6, 6, 0, 0]}
                          onClick={(data) => {
                            const id = (data as unknown as RouteChartRow)?.id;
                            if (id) setSelectedRouteId(id);
                          }}
                          className="cursor-pointer"
                        >
                          {comparisonMetrics.rows.map((row) => (
                            <Cell key={row.id} fill={row.barColor} />
                          ))}
                        </Bar>
                        <Bar
                          dataKey="staticDurationMin"
                          name="No-Traffic Baseline"
                          fill="#94a3b8"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    ) : (
                      <BarChart
                        data={comparisonMetrics.rows}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#94a3b8"
                          strokeOpacity={0.28}
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#64748b' }}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          unit="m"
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#1e293b',
                            borderRadius: '8px',
                            color: '#f8fafc',
                            fontSize: '12px',
                          }}
                          formatter={(value, name) => [`+${value} min`, String(name)]}
                          labelFormatter={(_label, payload) => {
                            const row = payload?.[0]?.payload as RouteChartRow | undefined;
                            return row
                              ? `${row.routeName} (${row.durationMin} min total)`
                              : '';
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Bar
                          dataKey="deltaVsFastestMin"
                          name="Extra Time vs Fastest"
                          fill="#F59E0B"
                          radius={[6, 6, 0, 0]}
                        />
                        <Bar
                          dataKey="trafficDelayMin"
                          name="Traffic Delay"
                          fill="#DC2626"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
