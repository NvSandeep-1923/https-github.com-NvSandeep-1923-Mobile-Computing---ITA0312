import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Compass,
  GitBranch,
  LocateFixed,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  Sparkles,
} from 'lucide-react';
import { TrafficCharts } from '../components/dashboard/TrafficCharts';
import { AppShell } from '../components/layout/AppShell';
import { TrafficMap } from '../components/map/TrafficMap';
import { useAuth } from '../contexts/AuthContext';
import { useTraffic } from '../contexts/TrafficContext';
import { requestAiTrafficBrief } from '../services/apiClient';
import { formatDistance, formatDuration, formatRelativeTime } from '../utils/geo';

function conditionLabel(cond: 'smooth' | 'moderate' | 'heavy'): string {
  if (cond === 'smooth') return 'Smooth Flow';
  if (cond === 'moderate') return 'Slow-Moving';
  return 'Heavy Congestion';
}

function conditionColorClass(cond: 'smooth' | 'moderate' | 'heavy'): string {
  if (cond === 'smooth') return 'text-[#16A34A]';
  if (cond === 'moderate') return 'text-[#F59E0B]';
  return 'text-[#DC2626]';
}

export const DashboardPage: React.FC = () => {
  const { preferences } = useAuth();
  const {
    trafficSnapshot,
    isLoadingTraffic,
    refreshTraffic,
    gpsState,
    requestSinglePosition,
    computedRoutes,
    selectedRouteId,
    setSelectedRouteId,
    activeJourney,
    estimatedEtaMin,
    alerts,
    markAlertRead,
    journeys,
    setMapViewport,
  } = useTraffic();

  const navigate = useNavigate();
  const unit = preferences.mapSettings.distanceUnit || 'km';
  const [aiBrief, setAiBrief] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const selectedRoute = useMemo(
    () =>
      computedRoutes.find((r) => r.id === selectedRouteId) ??
      computedRoutes[0] ??
      null,
    [computedRoutes, selectedRouteId]
  );

  const locationDisplay = useMemo(() => {
    if (gpsState.isManualLocation && gpsState.manualLabel) {
      return gpsState.manualLabel;
    }
    if (gpsState.currentPosition) {
      return `${gpsState.currentPosition.lat.toFixed(4)}, ${gpsState.currentPosition.lng.toFixed(4)}`;
    }
    return 'San Francisco Hub (Default)';
  }, [gpsState.currentPosition, gpsState.isManualLocation, gpsState.manualLabel]);

  const handleGenerateBrief = async () => {
    if (!trafficSnapshot) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await requestAiTrafficBrief({
        mode: 'traffic_summary',
        contextData: {
          overallStatus: trafficSnapshot.overallStatus,
          congestionScore: trafficSnapshot.congestionScore,
          incidents: trafficSnapshot.incidents.slice(0, 4).map((i) => ({
            roadName: i.roadName,
            type: i.incidentType,
            severity: i.severity,
          })),
          routes: computedRoutes.map((r) => ({
            name: r.name,
            durationMin: r.durationMin,
            distanceKm: r.distanceKm,
            condition: r.trafficCondition,
          })),
        },
      });
      setAiBrief(res.summary);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate brief.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <AppShell title="Operations Dashboard">
      <div className="space-y-6">
        {/* Top Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Traffic &amp; Route Intelligence Overview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {trafficSnapshot?.disclaimer ||
                'Combined live map overlays, GPS telemetry, and simulated corridor feeds.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void requestSinglePosition()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg glass-control text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#06B6D4]" />
              Update GPS
            </button>
            <button
              type="button"
              onClick={() => void refreshTraffic()}
              disabled={isLoadingTraffic}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg glass-control text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingTraffic ? 'animate-spin' : ''}`}
              />
              Refresh Feed
            </button>
            <Link
              to="/routes"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123B67] hover:bg-[#0E2E52] text-white text-xs font-semibold whitespace-nowrap"
            >
              <RouteIcon className="w-3.5 h-3.5" />
              Plan New Route
            </Link>
          </div>
        </div>

        {/* 6 Dashboard KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* 1. Current Location */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Current Location</span>
              <Compass className="w-4 h-4 text-[#06B6D4]" />
            </div>
            <div className="mt-2 text-base font-semibold text-slate-900 dark:text-white truncate font-mono tabular-nums">
              {locationDisplay}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>
                {gpsState.isTracking
                  ? 'Live Watch Active'
                  : gpsState.currentPosition
                    ? gpsState.isManualLocation
                      ? 'Manual Location'
                      : `Accuracy ~${gpsState.accuracyMeters ?? '--'}m`
                    : 'Click Update GPS for live fix'}
              </span>
              <Link
                to="/tracking"
                className="text-[#2563EB] dark:text-[#06B6D4] font-medium hover:underline"
              >
                GPS Panel
              </Link>
            </div>
          </div>

          {/* 2. Traffic Status */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Traffic Status</span>
              <Activity className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div
              className={`mt-2 text-base font-semibold ${conditionColorClass(
                trafficSnapshot?.overallStatus ?? 'moderate'
              )}`}
            >
              {trafficSnapshot
                ? conditionLabel(trafficSnapshot.overallStatus)
                : 'Loading...'}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between tabular-nums">
              <span>
                Congestion index: {trafficSnapshot?.congestionScore ?? '--'}%
              </span>
              <span className="text-[11px]">
                {trafficSnapshot?.isDemo ? 'Simulated Demo' : 'Live'}
              </span>
            </div>
          </div>

          {/* 3. Active Journey */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Active Journey</span>
              <Navigation className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div className="mt-2 text-base font-semibold text-slate-900 dark:text-white truncate">
              {activeJourney ? activeJourney.destination : 'No Active Trip'}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span className="truncate">
                {activeJourney
                  ? `${activeJourney.selectedRoute}`
                  : 'Start navigation from Route Planner'}
              </span>
              <Link
                to="/routes"
                className="text-[#2563EB] dark:text-[#06B6D4] font-medium hover:underline shrink-0 ml-2"
              >
                {activeJourney ? 'Track' : 'Start'}
              </Link>
            </div>
          </div>

          {/* 4. Nearby Traffic Incidents */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Nearby Traffic Incidents</span>
              <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="mt-2 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {trafficSnapshot?.activeIncidentsCount ?? 0}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Reported roadworks, closures &amp; slowdowns</span>
              <Link
                to="/traffic"
                className="text-[#2563EB] dark:text-[#06B6D4] font-medium hover:underline"
              >
                Inspect
              </Link>
            </div>
          </div>

          {/* 5. Available Alternative Routes */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Available Alternative Routes</span>
              <GitBranch className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div className="mt-2 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {computedRoutes.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span className="truncate">
                {selectedRoute ? selectedRoute.name : 'Ready to compare'}
              </span>
              <Link
                to="/routes"
                className="text-[#2563EB] dark:text-[#06B6D4] font-medium hover:underline shrink-0 ml-2"
              >
                Compare
              </Link>
            </div>
          </div>

          {/* 6. Estimated Travel Time */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Estimated Travel Time</span>
              <Clock className="w-4 h-4 text-[#06B6D4]" />
            </div>
            <div className="mt-2 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {activeJourney && estimatedEtaMin
                ? formatDuration(estimatedEtaMin)
                : selectedRoute
                  ? formatDuration(selectedRoute.durationMin)
                  : '--'}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {selectedRoute
                ? `${formatDistance(selectedRoute.distanceKm, unit)} · ${conditionLabel(selectedRoute.trafficCondition)}`
                : 'Select a route to estimate'}
            </div>
          </div>
        </div>

        {/* Center Map + Right Intelligence Column */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8 space-y-4">
            <TrafficMap heightClass="h-[460px] lg:h-[520px]" showRoutePolylines enableHeatmap />

            {/* Gemini AI Route & Traffic Assistant Card */}
            <div className="glass-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2563EB] dark:text-[#06B6D4]" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    AI Commute &amp; Corridor Brief
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleGenerateBrief()}
                  disabled={aiLoading || !trafficSnapshot}
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {aiLoading ? 'Analyzing...' : 'Summarize Current Traffic'}
                </button>
              </div>
              {aiError && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                  {aiError}
                </p>
              )}
              {aiBrief ? (
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {aiBrief}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Generate a concise briefing grounded in the active corridor speeds, reported incidents, and alternative route times.
                </p>
              )}
            </div>
          </div>

          {/* Right Panel: Traffic Summary, Nearby Incidents, Route Recommendations, Notifications */}
          <div className="xl:col-span-4 space-y-4">
            {/* Corridor Summary & Route Recommendations */}
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Route Recommendations
                </h3>
                <Link
                  to="/routes"
                  className="text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] hover:underline inline-flex items-center gap-1"
                >
                  Open Planner <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="space-y-2.5">
                {computedRoutes.slice(0, 3).map((route) => {
                  const isSel = route.id === selectedRoute?.id;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => setSelectedRouteId(route.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        isSel
                          ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {route.name}
                        </span>
                        <span className="text-xs font-mono tabular-nums font-bold text-[#123B67] dark:text-[#06B6D4] shrink-0">
                          {formatDuration(route.durationMin)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{formatDistance(route.distanceKm, unit)}</span>
                        <span className={conditionColorClass(route.trafficCondition)}>
                          {conditionLabel(route.trafficCondition)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nearby Incidents */}
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Nearby Incidents
                </h3>
                <Link
                  to="/traffic"
                  className="text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] hover:underline"
                >
                  Live Traffic
                </Link>
              </div>
              <div className="space-y-2.5">
                {(trafficSnapshot?.incidents ?? []).slice(0, 3).map((inc) => (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => setMapViewport(inc.position, 15)}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        {inc.incidentType}
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {formatRelativeTime(inc.lastUpdated)}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {inc.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {inc.roadName}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Notifications */}
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Notifications
                </h3>
                <Link
                  to="/alerts"
                  className="text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] hover:underline"
                >
                  All Alerts
                </Link>
              </div>
              {alerts.length === 0 ? (
                <p className="text-xs text-slate-500">No active alerts.</p>
              ) : (
                <div className="space-y-2">
                  {alerts.slice(0, 3).map((al) => (
                    <button
                      key={al.alertId}
                      type="button"
                      onClick={() => {
                        void markAlertRead(al.alertId);
                        navigate('/alerts');
                      }}
                      className="w-full text-left p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#123B67] dark:text-[#06B6D4]">
                          {al.category}
                        </span>
                        <span className="text-slate-400">
                          {formatRelativeTime(al.timestamp)}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                        {al.title}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom: Traffic Analytics Charts */}
        {trafficSnapshot && (
          <TrafficCharts
            hourlyTrend={trafficSnapshot.hourlyTrend}
            distribution={trafficSnapshot.distribution}
            isDemo={trafficSnapshot.isDemo}
          />
        )}

        {/* Bottom: Recent Journey History Table */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recent Journey History
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Persisted routes and navigation logs in your account
              </p>
            </div>
            <Link
              to="/history"
              className="text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] hover:underline"
            >
              View full history
            </Link>
          </div>

          {journeys.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No saved journeys yet. Calculate a route in the Route Planner and click Start Navigation to record your first trip.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="pb-2.5 font-medium">Route</th>
                    <th className="pb-2.5 font-medium">Selected Path</th>
                    <th className="pb-2.5 font-medium">Distance</th>
                    <th className="pb-2.5 font-medium">Duration</th>
                    <th className="pb-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {journeys.slice(0, 5).map((j) => (
                    <tr key={j.journeyId}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                        {j.startLocation} → {j.destination}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                        {j.selectedRoute}
                      </td>
                      <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {formatDistance(j.distanceKm, unit)}
                      </td>
                      <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {formatDuration(j.durationMin)}
                      </td>
                      <td className="py-2.5 capitalize font-medium text-slate-700 dark:text-slate-200">
                        {j.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
};
