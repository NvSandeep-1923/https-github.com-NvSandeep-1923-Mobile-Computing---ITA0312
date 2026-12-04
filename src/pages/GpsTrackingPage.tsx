import React from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Gauge,
  LocateFixed,
  MapPin,
  Navigation,
  Play,
  Square,
  Timer,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { TrafficMap } from '../components/map/TrafficMap';
import { PlaceSearchInput } from '../components/routes/PlaceSearchInput';
import { useAuth } from '../contexts/AuthContext';
import { useTraffic } from '../contexts/TrafficContext';
import { formatDistance, formatDuration, PRESET_HUBS } from '../utils/geo';

export const GpsTrackingPage: React.FC = () => {
  const { preferences } = useAuth();
  const {
    gpsState,
    startTracking,
    stopTracking,
    requestSinglePosition,
    setManualLocation,
    activeJourney,
    remainingDistanceKm,
    estimatedEtaMin,
    journeyProgressPct,
    endNavigation,
  } = useTraffic();

  const unit = preferences.mapSettings.distanceUnit || 'km';

  return (
    <AppShell title="GPS Location & Route Tracking">
      <div className="space-y-6">
        {/* Header & Tracking Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Module 2: GPS Location &amp; Route Tracking
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Browser Geolocation API live tracking, accuracy metrics, speed telemetry, and manual location fallback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void requestSinglePosition()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg glass-control text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#06B6D4]" />
              Get Current Fix
            </button>
            {gpsState.isTracking ? (
              <button
                type="button"
                onClick={stopTracking}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-semibold"
              >
                <Square className="w-3.5 h-3.5" />
                Stop Tracking
              </button>
            ) : (
              <button
                type="button"
                onClick={startTracking}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-green-700 text-white text-xs font-semibold"
              >
                <Play className="w-3.5 h-3.5" />
                Start Tracking
              </button>
            )}
          </div>
        </div>

        {/* Permission / Error Fallback Notice */}
        {gpsState.error && (
          <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300">
            <span className="font-semibold">Location Notice: </span>
            {gpsState.error}
          </div>
        )}

        {/* Live Telemetry Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Coordinates</span>
              <MapPin className="w-4 h-4 text-[#06B6D4]" />
            </div>
            <div className="mt-2 text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {gpsState.currentPosition
                ? `${gpsState.currentPosition.lat.toFixed(5)}, ${gpsState.currentPosition.lng.toFixed(5)}`
                : 'Awaiting GPS fix'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {gpsState.isManualLocation
                ? `Manual: ${gpsState.manualLabel}`
                : gpsState.accuracyMeters !== null
                  ? `Accuracy: ±${gpsState.accuracyMeters} meters`
                  : `Permission: ${gpsState.permissionState}`}
            </div>
          </div>

          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Current Speed</span>
              <Gauge className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div className="mt-2 text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {gpsState.speedKmh !== null ? `${gpsState.speedKmh} km/h` : '-- km/h'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Tracking status: {gpsState.isTracking ? 'Active Watch' : 'Standby'}
            </div>
          </div>

          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Distance Travelled</span>
              <Compass className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div className="mt-2 text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {formatDistance(gpsState.distanceTravelledKm, unit)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {gpsState.trail.length} recorded GPS breadcrumb points
            </div>
          </div>

          <div className="glass-card p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Remaining &amp; ETA</span>
              <Timer className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="mt-2 text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {activeJourney && remainingDistanceKm !== null
                ? formatDistance(remainingDistanceKm, unit)
                : '--'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {activeJourney && estimatedEtaMin
                ? `ETA ${formatDuration(estimatedEtaMin)}`
                : 'No active journey'}
            </div>
          </div>
        </div>

        {/* Map + Manual Location Fallback / Active Journey Panel */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8">
            <TrafficMap heightClass="h-[460px] lg:h-[520px]" showRoutePolylines />
          </div>

          <div className="xl:col-span-4 space-y-4">
            {/* Active Journey Progress */}
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-[#16A34A]" />
                  Active Journey Progress
                </h3>
              </div>
              {activeJourney ? (
                <div className="space-y-3">
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {activeJourney.startLocation} → {activeJourney.destination}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {activeJourney.selectedRoute}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                      <span className="text-slate-500">Progress</span>
                      <span className="font-mono font-semibold text-[#123B67] dark:text-[#06B6D4]">
                        {journeyProgressPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] transition-all"
                        style={{ width: `${journeyProgressPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void endNavigation('completed')}
                      className="flex-1 py-2 rounded-lg bg-[#16A34A] hover:bg-green-700 text-white text-xs font-semibold"
                    >
                      Complete Trip
                    </button>
                    <button
                      type="button"
                      onClick={() => void endNavigation('cancelled')}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No active trip is currently running. Plan a route to track live progress and ETA.
                  </p>
                  <Link
                    to="/routes"
                    className="inline-flex items-center justify-center w-full py-2 rounded-lg bg-[#123B67] hover:bg-[#0E2E52] text-white text-xs font-semibold"
                  >
                    Open Route Planner
                  </Link>
                </div>
              )}
            </div>

            {/* Manual Location Fallback */}
            <div className="glass-card p-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Manual Location Selection
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Search or pick a hub if browser GPS is blocked or unavailable.
                </p>
              </div>
              <PlaceSearchInput
                label="Set Manual Position"
                value={gpsState.manualLabel || ''}
                placeholder="Search city or transit hub..."
                onSelect={(ep) => setManualLocation(ep.coords, ep.label)}
              />
              <div className="grid grid-cols-1 gap-1.5 pt-1">
                {PRESET_HUBS.slice(0, 4).map((hub) => (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => setManualLocation(hub.coords, hub.label)}
                    className="text-left px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs transition-colors"
                  >
                    <div className="font-medium text-slate-900 dark:text-white">
                      {hub.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {hub.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
