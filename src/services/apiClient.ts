import { auth } from './firebase';
import type {
  ComputedRouteOption,
  LatLng,
  TrafficAlertItem,
  TrafficSnapshot,
  TravelMode,
} from '../types/traffic';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      // Proceed without token if unavailable
    }
  }
  return headers;
}

export async function fetchHealthStatus(): Promise<{
  status: string;
  capabilities: {
    firebaseAuthConfigured: boolean;
    serverRoutingConfigured: boolean;
    geminiAiConfigured: boolean;
  };
}> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

export async function verifySessionWithServer(): Promise<{ authenticated: boolean }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/auth/verify', {
    method: 'POST',
    headers,
  });
  if (!res.ok) throw new Error('Token verification failed');
  return res.json();
}

export async function fetchTrafficSnapshot(center?: LatLng | null): Promise<TrafficSnapshot> {
  const params = new URLSearchParams();
  if (center) {
    params.set('lat', String(center.lat));
    params.set('lng', String(center.lng));
  }
  const qs = params.toString();
  const headers = await getAuthHeaders();
  const res = await fetch(`/api/traffic/status${qs ? `?${qs}` : ''}`, { headers });
  if (!res.ok) throw new Error('Failed to load traffic status');
  return res.json();
}

export async function fetchAlertsFeed(center?: LatLng | null): Promise<{
  alerts: TrafficAlertItem[];
  source: string;
  isDemo: boolean;
}> {
  const params = new URLSearchParams();
  if (center) {
    params.set('lat', String(center.lat));
    params.set('lng', String(center.lng));
  }
  const qs = params.toString();
  const headers = await getAuthHeaders();
  const res = await fetch(`/api/alerts${qs ? `?${qs}` : ''}`, { headers });
  if (!res.ok) throw new Error('Failed to load traffic alerts');
  return res.json();
}

export async function calculateRoutesViaServer(payload: {
  origin: { lat: number; lng: number; label: string };
  destination: { lat: number; lng: number; label: string };
  travelMode: TravelMode;
  avoidTolls?: boolean;
  avoidHighways?: boolean;
}): Promise<{
  routes: ComputedRouteOption[];
  provider: string;
  isDemo: boolean;
  limitationNote?: string;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/routes/calculate', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (res.status === 429) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message || 'Route calculation request failed');
  }
  return res.json();
}

export async function requestAiTrafficBrief(payload: {
  mode: 'traffic_summary' | 'route_comparison';
  contextData: unknown;
}): Promise<{ summary: string; model: string; generatedAt: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/traffic-brief', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
    throw new Error(err.message || err.error || 'Failed to generate AI brief');
  }
  return res.json();
}
