import React, { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { AlertTriangle, X } from 'lucide-react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { TrafficProvider } from './contexts/TrafficContext';
import { DashboardPage } from './pages/DashboardPage';
import { GpsTrackingPage } from './pages/GpsTrackingPage';
import { JourneyHistoryPage } from './pages/JourneyHistoryPage';
import { LandingPage } from './pages/LandingPage';
import { LiveTrafficPage } from './pages/LiveTrafficPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { RoutePlannerPage } from './pages/RoutePlannerPage';
import { SettingsPage } from './pages/SettingsPage';
import { TrafficAlertsPage } from './pages/TrafficAlertsPage';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const MAPS_LIBRARIES = ['places', 'routes', 'marker'];

function QuotaExceededBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onQuota = () => setVisible(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  if (!visible) return null;

  return (
    <div className="sticky top-0 z-50 bg-amber-50 dark:bg-amber-950 border-b border-amber-300 dark:border-amber-800 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>
          Google Maps Platform demo quota reached — interactive demo map and fallback routing are active.{' '}
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold"
          >
            Learn how to switch to your own Google Cloud API key
          </a>
          .
        </span>
      </div>
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="p-1 rounded hover:bg-amber-200/60 dark:hover:bg-amber-900/60 shrink-0"
        aria-label="Dismiss notice"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <APIProvider apiKey={MAPS_API_KEY} libraries={MAPS_LIBRARIES}>
          <TrafficProvider>
            <QuotaExceededBanner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/traffic"
                  element={
                    <ProtectedRoute>
                      <LiveTrafficPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/tracking"
                  element={
                    <ProtectedRoute>
                      <GpsTrackingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/routes"
                  element={
                    <ProtectedRoute>
                      <RoutePlannerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/alerts"
                  element={
                    <ProtectedRoute>
                      <TrafficAlertsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/history"
                  element={
                    <ProtectedRoute>
                      <JourneyHistoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </TrafficProvider>
        </APIProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
