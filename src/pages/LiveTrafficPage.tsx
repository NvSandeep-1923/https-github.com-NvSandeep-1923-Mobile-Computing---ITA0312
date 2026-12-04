import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Layers,
  MapPin,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { TrafficMap } from '../components/map/TrafficMap';
import { useTraffic } from '../contexts/TrafficContext';
import { requestAiTrafficBrief } from '../services/apiClient';
import { formatRelativeTime } from '../utils/geo';

const INCIDENT_FILTERS = [
  { id: 'all', label: 'All Incidents' },
  { id: 'Accident', label: 'Accidents' },
  { id: 'Roadwork', label: 'Roadworks' },
  { id: 'Road Closure', label: 'Road Closures' },
  { id: 'Heavy Congestion', label: 'Heavy Congestion' },
] as const;

function getFlowText(cond: 'smooth' | 'moderate' | 'heavy'): {
  label: string;
  color: string;
  dot: string;
} {
  if (cond === 'smooth') {
    return {
      label: 'Smooth Traffic',
      color: 'text-[#16A34A]',
      dot: 'bg-[#16A34A]',
    };
  }
  if (cond === 'moderate') {
    return {
      label: 'Slow-Moving Traffic',
      color: 'text-[#F59E0B]',
      dot: 'bg-[#F59E0B]',
    };
  }
  return {
    label: 'Heavy Congestion',
    color: 'text-[#DC2626]',
    dot: 'bg-[#DC2626]',
  };
}

export const LiveTrafficPage: React.FC = () => {
  const {
    trafficSnapshot,
    isLoadingTraffic,
    trafficError,
    refreshTraffic,
    showTrafficLayer,
    setShowTrafficLayer,
    showIncidents,
    setShowIncidents,
    setMapViewport,
  } = useTraffic();

  const [incidentFilter, setIncidentFilter] = useState<string>('all');
  const [aiBrief, setAiBrief] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const filteredIncidents = useMemo(() => {
    const list = trafficSnapshot?.incidents ?? [];
    if (incidentFilter === 'all') return list;
    return list.filter((i) => i.incidentType === incidentFilter);
  }, [incidentFilter, trafficSnapshot]);

  const handleAiSummary = async () => {
    if (!trafficSnapshot) return;
    setAiLoading(true);
    try {
      const res = await requestAiTrafficBrief({
        mode: 'traffic_summary',
        contextData: {
          overallStatus: trafficSnapshot.overallStatus,
          congestionScore: trafficSnapshot.congestionScore,
          segments: trafficSnapshot.segments.map((s) => ({
            roadName: s.roadName,
            condition: s.condition,
            averageSpeedKmh: s.averageSpeedKmh,
          })),
          incidents: filteredIncidents.map((i) => ({
            title: i.title,
            roadName: i.roadName,
            type: i.incidentType,
          })),
        },
      });
      setAiBrief(res.summary);
    } catch {
      setAiBrief('Unable to generate corridor AI brief right now.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <AppShell title="Live Traffic Monitoring">
      <div className="space-y-6">
        {/* Header & Layer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Module 1: Real-Time Traffic Monitoring
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {trafficSnapshot?.disclaimer ||
                'Interactive traffic layer with corridor condition cards and incident telemetry.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTrafficLayer(!showTrafficLayer)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                showTrafficLayer
                  ? 'bg-[#123B67] text-white border-[#123B67]'
                  : 'glass-control text-slate-700 dark:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              {showTrafficLayer ? 'Traffic Layer On' : 'Traffic Layer Off'}
            </button>
            <button
              type="button"
              onClick={() => setShowIncidents(!showIncidents)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                showIncidents
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'glass-control text-slate-700 dark:text-slate-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {showIncidents ? 'Incidents Shown' : 'Incidents Hidden'}
            </button>
            <button
              type="button"
              onClick={() => void refreshTraffic()}
              disabled={isLoadingTraffic}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg glass-control text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingTraffic ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          </div>
        </div>

        {trafficError && (
          <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
            {trafficError}
          </div>
        )}

        {/* Incident Type Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {INCIDENT_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setIncidentFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                incidentFilter === f.id
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'glass-control text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Interactive Map + Incident List */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8">
            <TrafficMap
              heightClass="h-[480px] lg:h-[540px]"
              showRoutePolylines={false}
              incidentFilter={incidentFilter}
            />
          </div>

          <div className="xl:col-span-4 space-y-4">
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Reported Road Incidents ({filteredIncidents.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void handleAiSummary()}
                  disabled={aiLoading || !trafficSnapshot}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] hover:underline disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? 'Summarizing...' : 'AI Brief'}
                </button>
              </div>

              {aiBrief && (
                <div className="mb-3 p-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {aiBrief}
                </div>
              )}

              <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
                {filteredIncidents.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    No incidents match this filter.
                  </p>
                ) : (
                  filteredIncidents.map((inc) => (
                    <button
                      key={inc.id}
                      type="button"
                      onClick={() => setMapViewport(inc.position, 15)}
                      className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          {inc.incidentType} · {inc.severity.toUpperCase()}
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {formatRelativeTime(inc.lastUpdated)}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white mt-1">
                        {inc.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{inc.approximateLocation}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {inc.description}
                      </p>
                      <div className="text-[10px] text-slate-400 mt-1.5">
                        Source: {inc.source} ({inc.isDemo ? 'Simulated Demo' : 'Live'})
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Monitored Road Corridor Cards */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Monitored Road Corridors
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(trafficSnapshot?.segments ?? []).map((seg) => {
              const flow = getFlowText(seg.condition);
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => {
                    if (seg.path[0]) setMapViewport(seg.path[0], 14);
                  }}
                  className="text-left glass-card-interactive p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {seg.roadName}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${flow.color} shrink-0`}>
                      <span className={`w-2 h-2 rounded-full ${flow.dot}`} />
                      {flow.label}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {seg.approximateLocation}
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <div>
                      <div className="text-[11px] text-slate-400">Avg Speed</div>
                      <div className="font-mono font-semibold text-slate-900 dark:text-white">
                        {seg.averageSpeedKmh} km/h
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Congestion</div>
                      <div className="font-mono font-semibold text-slate-900 dark:text-white">
                        {seg.congestionPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Updated</div>
                      <div className="font-medium text-slate-700 dark:text-slate-300">
                        {formatRelativeTime(seg.lastUpdated)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
};
