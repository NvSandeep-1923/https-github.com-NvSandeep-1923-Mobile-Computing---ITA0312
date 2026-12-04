import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Eye,
  History,
  Route as RouteIcon,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { TrafficMap } from '../components/map/TrafficMap';
import { useAuth } from '../contexts/AuthContext';
import { useTraffic } from '../contexts/TrafficContext';
import type { JourneyRecord, JourneyStatus } from '../types/traffic';
import { formatDistance, formatDuration } from '../utils/geo';

function formatFirestoreDate(val: unknown): string {
  if (!val) return 'Just now';
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate().toLocaleString();
  }
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    return new Date(Number((val as { seconds: number }).seconds) * 1000).toLocaleString();
  }
  return 'Recent';
}

function getIsoDateOnly(val: unknown): string | null {
  let d: Date | null = null;
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    d = (val as { toDate: () => Date }).toDate();
  } else if (typeof val === 'object' && val !== null && 'seconds' in val) {
    d = new Date(Number((val as { seconds: number }).seconds) * 1000);
  }
  if (!d) return null;
  return d.toISOString().slice(0, 10);
}

export const JourneyHistoryPage: React.FC = () => {
  const { preferences } = useAuth();
  const { journeys, removeJourney } = useTraffic();
  const unit = preferences.mapSettings.distanceUnit || 'km';

  const [statusFilter, setStatusFilter] = useState<'all' | JourneyStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [detailJourney, setDetailJourney] = useState<JourneyRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredJourneys = useMemo(() => {
    return journeys.filter((j) => {
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      if (dateFilter) {
        const dStr = getIsoDateOnly(j.createdAt);
        if (dStr && dStr !== dateFilter) return false;
      }
      return true;
    });
  }, [dateFilter, journeys, statusFilter]);

  const handleDelete = async (journeyId: string) => {
    setDeletingId(journeyId);
    try {
      await removeJourney(journeyId);
      if (detailJourney?.journeyId === journeyId) {
        setDetailJourney(null);
      }
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppShell title="Journey History">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Saved Journey History
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {journeys.length} recorded trips persisted in Firestore
            </p>
          </div>
          <Link
            to="/routes"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123B67] hover:bg-[#0E2E52] text-white text-xs font-semibold"
          >
            <RouteIcon className="w-3.5 h-3.5" />
            Plan New Journey
          </Link>
        </div>

        {/* Filters */}
        <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'active', 'completed', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                  statusFilter === st
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'glass-control text-slate-600 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg glass-input text-xs text-slate-700 dark:text-slate-200"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="text-xs text-[#2563EB] dark:text-[#06B6D4] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Journey Table / List */}
        {filteredJourneys.length === 0 ? (
          <div className="glass-card p-10 text-center">
            <History className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              No matching journeys found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Start navigation in the Route Planner to log a trip to your history.
            </p>
          </div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/70 dark:border-slate-800/70 bg-white/40 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">Origin → Destination</th>
                    <th className="px-4 py-3 font-medium">Selected Route</th>
                    <th className="px-4 py-3 font-medium">Mode</th>
                    <th className="px-4 py-3 font-medium">Distance</th>
                    <th className="px-4 py-3 font-medium">Duration</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Recorded</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/60">
                  {filteredJourneys.map((j) => (
                    <tr
                      key={j.journeyId}
                      className="hover:bg-white/50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                        {j.startLocation} → {j.destination}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {j.selectedRoute}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                        {j.travelMode}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatDistance(j.distanceKm, unit)}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatDuration(j.durationMin)}
                      </td>
                      <td className="px-4 py-3 capitalize font-semibold">
                        <span
                          className={
                            j.status === 'completed'
                              ? 'text-[#16A34A]'
                              : j.status === 'active'
                                ? 'text-[#2563EB] dark:text-[#06B6D4]'
                                : 'text-slate-500'
                          }
                        >
                          {j.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatFirestoreDate(j.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailJourney(j)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md glass-control text-slate-700 dark:text-slate-200"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Details
                          </button>

                          {confirmDeleteId === j.journeyId ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === j.journeyId}
                                onClick={() => void handleDelete(j.journeyId)}
                                className="px-2 py-1 rounded-md bg-[#DC2626] text-white font-medium"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-md glass-control text-slate-600 dark:text-slate-300"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(j.journeyId)}
                              aria-label="Delete journey"
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Journey Details Modal */}
        {detailJourney && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="w-full max-w-2xl glass-panel rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {detailJourney.startLocation} → {detailJourney.destination}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {detailJourney.selectedRoute} · {detailJourney.travelMode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailJourney(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-lg bg-white/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-700/50">
                    <div className="text-slate-400">Distance</div>
                    <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                      {formatDistance(detailJourney.distanceKm, unit)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-white/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-700/50">
                    <div className="text-slate-400">Duration</div>
                    <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                      {formatDuration(detailJourney.durationMin)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-white/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-700/50">
                    <div className="text-slate-400">Traffic / Status</div>
                    <div className="font-semibold text-sm capitalize text-slate-900 dark:text-white mt-0.5">
                      {detailJourney.trafficCondition} · {detailJourney.status}
                    </div>
                  </div>
                </div>

                {typeof detailJourney.startLat === 'number' &&
                typeof detailJourney.startLng === 'number' &&
                typeof detailJourney.destLat === 'number' &&
                typeof detailJourney.destLng === 'number' ? (
                  <TrafficMap
                    heightClass="h-64"
                    showRoutePolylines={false}
                    customRouteEndpoints={{
                      start: { lat: detailJourney.startLat, lng: detailJourney.startLng },
                      end: { lat: detailJourney.destLat, lng: detailJourney.destLng },
                      startLabel: detailJourney.startLocation,
                      endLabel: detailJourney.destination,
                    }}
                  />
                ) : (
                  <p className="text-xs text-slate-500">
                    Coordinate preview unavailable for this entry.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
};
