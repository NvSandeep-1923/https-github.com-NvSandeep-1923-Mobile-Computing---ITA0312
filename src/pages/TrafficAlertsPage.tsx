import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  MapPin,
  Trash2,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { useTraffic } from '../contexts/TrafficContext';
import type { AlertCategory, SeverityLevel } from '../types/traffic';
import { formatDistance, formatRelativeTime } from '../utils/geo';

const CATEGORIES: Array<'All' | AlertCategory> = [
  'All',
  'Accident',
  'Heavy Traffic',
  'Road Construction',
  'Road Closure',
  'Route Change',
  'Congestion Warning',
];

const SEVERITIES: Array<'all' | SeverityLevel> = [
  'all',
  'critical',
  'high',
  'medium',
  'low',
];

function severityColorClass(sev: SeverityLevel): string {
  switch (sev) {
    case 'critical':
      return 'text-[#DC2626]';
    case 'high':
      return 'text-orange-600 dark:text-orange-400';
    case 'medium':
      return 'text-[#F59E0B]';
    default:
      return 'text-[#2563EB] dark:text-[#06B6D4]';
  }
}

export const TrafficAlertsPage: React.FC = () => {
  const { preferences } = useAuth();
  const {
    alerts,
    alertStates,
    unreadCount,
    markAlertRead,
    markAllAlertsRead,
    dismissAlert,
    clearAllAlerts,
    browserPushPerm,
    requestBrowserNotifications,
    setMapViewport,
  } = useTraffic();

  const navigate = useNavigate();
  const unit = preferences.mapSettings.distanceUnit || 'km';
  const [categoryFilter, setCategoryFilter] = useState<'All' | AlertCategory>('All');
  const [severityFilter, setSeverityFilter] = useState<'all' | SeverityLevel>('all');

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      return true;
    });
  }, [alerts, categoryFilter, severityFilter]);

  return (
    <AppShell title="Traffic Alerts & Notifications">
      <div className="space-y-6">
        {/* Header & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Module 4: Traffic Alert Center
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {unreadCount} unread notifications · Alert read &amp; dismiss states sync across your account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {browserPushPerm !== 'unsupported' && (
              <button
                type="button"
                onClick={() => void requestBrowserNotifications()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg glass-control text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <BellRing className="w-3.5 h-3.5 text-[#06B6D4]" />
                {browserPushPerm === 'granted'
                  ? 'Browser Push Enabled'
                  : browserPushPerm === 'denied'
                    ? 'Browser Push Blocked'
                    : 'Enable Browser Alerts'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void markAllAlertsRead()}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg glass-control text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-50"
            >
              <CheckCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              Mark All Read
            </button>
            <button
              type="button"
              onClick={() => void clearAllAlerts()}
              disabled={alerts.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg glass-control text-xs font-medium text-red-600 dark:text-red-400 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          </div>
        </div>

        {/* Category & Severity Filters */}
        <div className="glass-card p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#123B67] text-white border-[#123B67]'
                    : 'glass-control text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/70">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
              Severity:
            </span>
            {SEVERITIES.map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize border transition-colors ${
                  severityFilter === sev
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'glass-control text-slate-600 dark:text-slate-300'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        {/* Alert Cards List */}
        {filteredAlerts.length === 0 ? (
          <div className="glass-card p-10 text-center">
            <Bell className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              No active traffic alerts
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Alerts matching your active filters will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAlerts.map((al) => {
              const isRead = Boolean(alertStates[al.alertId]?.read);
              return (
                <div
                  key={al.alertId}
                  className={`glass-card p-4 transition-colors ${
                    isRead
                      ? 'opacity-80'
                      : 'border-[#2563EB]/60 dark:border-[#06B6D4]/50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-bold uppercase tracking-wide ${severityColorClass(al.severity)}`}>
                          <AlertTriangle className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                          {al.severity}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="font-semibold text-[#123B67] dark:text-[#06B6D4]">
                          {al.category}
                        </span>
                        {!isRead && (
                          <span className="text-[11px] font-semibold text-[#2563EB] dark:text-[#06B6D4]">
                            · Unread
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {al.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {al.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {al.roadName} · {al.location}
                        </span>
                        {typeof al.distanceKm === 'number' && (
                          <span>{formatDistance(al.distanceKm, unit)} away</span>
                        )}
                        <span>{formatRelativeTime(al.timestamp)}</span>
                        <span>
                          {al.source} ({al.isDemo ? 'Demo Feed' : 'Live'})
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setMapViewport(al.position, 15);
                          void markAlertRead(al.alertId);
                          navigate('/traffic');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#123B67] hover:bg-[#0E2E52] text-white text-xs font-medium whitespace-nowrap"
                      >
                        View on Map
                      </button>
                      <div className="flex items-center gap-1.5">
                        {!isRead && (
                          <button
                            type="button"
                            onClick={() => void markAlertRead(al.alertId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Check className="w-3 h-3" />
                            Mark Read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void dismissAlert(al.alertId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
