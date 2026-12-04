import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  calculateRoutesViaServer,
  fetchAlertsFeed,
  fetchTrafficSnapshot,
} from '../services/apiClient';
import {
  createJourneyDoc,
  deleteJourneyDoc,
  subscribeAlertStates,
  subscribeUserJourneys,
  updateJourneyStatusDoc,
  upsertAlertState,
} from '../services/firestoreService';
import type {
  ComputedRouteOption,
  GpsTrackingState,
  JourneyRecord,
  LatLng,
  LocationEndpoint,
  TrafficAlertItem,
  TrafficSnapshot,
  TravelMode,
  UserAlertState,
} from '../types/traffic';
import { haversineKm, PRESET_HUBS } from '../utils/geo';
import { useAuth } from './AuthContext';

interface TrafficContextValue {
  // Map & Global View
  mapCenter: LatLng;
  mapZoom: number;
  setMapViewport: (center: LatLng, zoom?: number) => void;
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  showTrafficLayer: boolean;
  setShowTrafficLayer: (show: boolean) => void;
  showHeatmap: boolean;
  setShowHeatmap: (show: boolean) => void;
  showIncidents: boolean;
  setShowIncidents: (show: boolean) => void;

  // Module 1: Live Traffic
  trafficSnapshot: TrafficSnapshot | null;
  isLoadingTraffic: boolean;
  trafficError: string | null;
  refreshTraffic: (centerOverride?: LatLng) => Promise<void>;

  // Module 2: GPS Location & Tracking
  gpsState: GpsTrackingState;
  startTracking: () => void;
  stopTracking: () => void;
  requestSinglePosition: () => Promise<LatLng | null>;
  setManualLocation: (coords: LatLng, label: string) => void;

  // Module 3: Route Assistance & Active Navigation
  origin: LocationEndpoint;
  destination: LocationEndpoint;
  setOrigin: (endpoint: LocationEndpoint) => void;
  setDestination: (endpoint: LocationEndpoint) => void;
  travelMode: TravelMode;
  setTravelMode: (mode: TravelMode) => void;
  avoidTolls: boolean;
  setAvoidTolls: (val: boolean) => void;
  avoidHighways: boolean;
  setAvoidHighways: (val: boolean) => void;
  computedRoutes: ComputedRouteOption[];
  selectedRouteId: string | null;
  setSelectedRouteId: (id: string | null) => void;
  setComputedRoutesFromSdk: (routes: ComputedRouteOption[], provider: string, isDemo: boolean, note?: string) => void;
  routingProviderLabel: string;
  routingIsDemo: boolean;
  routingLimitationNote: string | null;
  isComputingRoutes: boolean;
  routeError: string | null;
  computeRoutesFallback: (o?: LocationEndpoint, d?: LocationEndpoint) => Promise<void>;
  activeJourney: JourneyRecord | null;
  remainingDistanceKm: number | null;
  estimatedEtaMin: number | null;
  journeyProgressPct: number;
  startNavigation: (routeOption?: ComputedRouteOption) => Promise<void>;
  endNavigation: (outcome?: 'completed' | 'cancelled') => Promise<void>;

  // Module 4: Traffic Alerts
  alerts: TrafficAlertItem[];
  alertStates: Record<string, UserAlertState>;
  unreadCount: number;
  markAlertRead: (alertId: string) => Promise<void>;
  markAllAlertsRead: () => Promise<void>;
  dismissAlert: (alertId: string) => Promise<void>;
  clearAllAlerts: () => Promise<void>;
  browserPushPerm: NotificationPermission | 'unsupported';
  requestBrowserNotifications: () => Promise<void>;

  // Journey History
  journeys: JourneyRecord[];
  removeJourney: (journeyId: string) => Promise<void>;
}

const DEFAULT_ORIGIN: LocationEndpoint = {
  label: PRESET_HUBS[0].label,
  coords: PRESET_HUBS[0].coords,
};

const DEFAULT_DEST: LocationEndpoint = {
  label: PRESET_HUBS[1].label,
  coords: PRESET_HUBS[1].coords,
};

const TrafficContext = createContext<TrafficContextValue | null>(null);

export function TrafficProvider({ children }: { children: React.ReactNode }) {
  const { user, preferences } = useAuth();

  const [mapCenter, setMapCenter] = useState<LatLng>(DEFAULT_ORIGIN.coords);
  const [mapZoom, setMapZoom] = useState<number>(preferences.mapSettings.defaultZoom || 13);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [showTrafficLayer, setShowTrafficLayer] = useState<boolean>(
    preferences.mapSettings.showTrafficLayer
  );
  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);
  const [showIncidents, setShowIncidents] = useState<boolean>(
    preferences.mapSettings.showIncidents
  );

  // Module 1 state
  const [trafficSnapshot, setTrafficSnapshot] = useState<TrafficSnapshot | null>(null);
  const [isLoadingTraffic, setIsLoadingTraffic] = useState(false);
  const [trafficError, setTrafficError] = useState<string | null>(null);

  // Module 2 state
  const [gpsState, setGpsState] = useState<GpsTrackingState>({
    isTracking: false,
    permissionState: typeof navigator !== 'undefined' && 'geolocation' in navigator ? 'prompt' : 'unavailable',
    currentPosition: null,
    accuracyMeters: null,
    speedKmh: null,
    headingDeg: null,
    distanceTravelledKm: 0,
    trail: [],
    lastFixTime: null,
    error: null,
    isManualLocation: false,
    manualLabel: null,
  });
  const watchIdRef = useRef<number | null>(null);

  // Module 3 state
  const [origin, setOrigin] = useState<LocationEndpoint>(DEFAULT_ORIGIN);
  const [destination, setDestination] = useState<LocationEndpoint>(DEFAULT_DEST);
  const [travelMode, setTravelMode] = useState<TravelMode>('DRIVING');
  const [avoidTolls, setAvoidTolls] = useState<boolean>(preferences.mapSettings.avoidTolls);
  const [avoidHighways, setAvoidHighways] = useState<boolean>(
    preferences.mapSettings.avoidHighways
  );
  const [computedRoutes, setComputedRoutes] = useState<ComputedRouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [routingProviderLabel, setRoutingProviderLabel] = useState<string>('Pending calculation');
  const [routingIsDemo, setRoutingIsDemo] = useState<boolean>(true);
  const [routingLimitationNote, setRoutingLimitationNote] = useState<string | null>(null);
  const [isComputingRoutes, setIsComputingRoutes] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Module 4 & Journeys state
  const [alerts, setAlerts] = useState<TrafficAlertItem[]>([]);
  const [alertStates, setAlertStates] = useState<Record<string, UserAlertState>>({});
  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  const [browserPushPerm, setBrowserPushPerm] = useState<NotificationPermission | 'unsupported'>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Sync preference defaults when user preferences load
  useEffect(() => {
    setShowTrafficLayer(preferences.mapSettings.showTrafficLayer);
    setShowIncidents(preferences.mapSettings.showIncidents);
    setAvoidTolls(preferences.mapSettings.avoidTolls);
    setAvoidHighways(preferences.mapSettings.avoidHighways);
  }, [
    preferences.mapSettings.showTrafficLayer,
    preferences.mapSettings.showIncidents,
    preferences.mapSettings.avoidTolls,
    preferences.mapSettings.avoidHighways,
  ]);

  const setMapViewport = useCallback((center: LatLng, zoom?: number) => {
    setMapCenter(center);
    if (typeof zoom === 'number') {
      setMapZoom(zoom);
    }
  }, []);

  // Load traffic + alerts whenever center moves meaningfully
  const refreshTraffic = useCallback(
    async (centerOverride?: LatLng) => {
      const target = centerOverride ?? gpsState.currentPosition ?? mapCenter;
      setIsLoadingTraffic(true);
      setTrafficError(null);
      try {
        const [snapshot, alertsRes] = await Promise.all([
          fetchTrafficSnapshot(target),
          fetchAlertsFeed(target),
        ]);
        setTrafficSnapshot(snapshot);
        setAlerts(alertsRes.alerts);
      } catch (err) {
        setTrafficError(err instanceof Error ? err.message : 'Unable to fetch traffic feed.');
      } finally {
        setIsLoadingTraffic(false);
      }
    },
    [gpsState.currentPosition, mapCenter]
  );

  useEffect(() => {
    void refreshTraffic(DEFAULT_ORIGIN.coords);
  }, []);

  // Subscribe to Firestore journeys & alertStates when authenticated
  useEffect(() => {
    if (!user) {
      setJourneys([]);
      setAlertStates({});
      return;
    }
    const unsubJourneys = subscribeUserJourneys(user.uid, setJourneys);
    const unsubAlerts = subscribeAlertStates(user.uid, setAlertStates);
    return () => {
      unsubJourneys();
      unsubAlerts();
    };
  }, [user]);

  const handlePositionUpdate = useCallback((pos: GeolocationPosition) => {
    const nextCoords: LatLng = {
      lat: Number(pos.coords.latitude.toFixed(6)),
      lng: Number(pos.coords.longitude.toFixed(6)),
    };
    const speedKmh =
      typeof pos.coords.speed === 'number' && pos.coords.speed >= 0
        ? Number((pos.coords.speed * 3.6).toFixed(1))
        : null;

    setGpsState((prev) => {
      const prevPos = prev.currentPosition;
      const stepKm =
        prevPos && !prev.isManualLocation ? haversineKm(prevPos, nextCoords) : 0;
      const nextTrail =
        prev.isTracking && stepKm >= 0.005
          ? [...prev.trail.slice(-150), nextCoords]
          : prev.trail.length === 0
            ? [nextCoords]
            : prev.trail;

      return {
        ...prev,
        permissionState: 'granted',
        currentPosition: nextCoords,
        accuracyMeters: Math.round(pos.coords.accuracy),
        speedKmh,
        headingDeg:
          typeof pos.coords.heading === 'number' && !Number.isNaN(pos.coords.heading)
            ? Math.round(pos.coords.heading)
            : prev.headingDeg,
        distanceTravelledKm: Number((prev.distanceTravelledKm + stepKm).toFixed(2)),
        trail: nextTrail,
        lastFixTime: new Date().toISOString(),
        error: null,
        isManualLocation: false,
        manualLabel: null,
      };
    });

    setMapCenter(nextCoords);
  }, []);

  const handleGeolocationError = useCallback((err: GeolocationPositionError) => {
    let permissionState: GpsTrackingState['permissionState'] = 'prompt';
    let message = 'Unable to obtain GPS position.';

    if (err.code === err.PERMISSION_DENIED) {
      permissionState = 'denied';
      message = 'Location permission denied. You can select a manual location using search below.';
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      permissionState = 'unavailable';
      message = 'GPS hardware or network location is currently unavailable.';
    } else if (err.code === err.TIMEOUT) {
      message = 'Location request timed out. Try moving to an open area or select a manual location.';
    }

    setGpsState((prev) => ({
      ...prev,
      isTracking: false,
      permissionState,
      error: message,
    }));
  }, []);

  const requestSinglePosition = useCallback((): Promise<LatLng | null> => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsState((prev) => ({
        ...prev,
        permissionState: 'unavailable',
        error: 'Geolocation API is not supported by this browser.',
      }));
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          handlePositionUpdate(pos);
          const coords = {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          };
          void refreshTraffic(coords);
          resolve(coords);
        },
        (err) => {
          handleGeolocationError(err);
          resolve(null);
        },
        {
          enableHighAccuracy: preferences.locationSettings.highAccuracyGps,
          timeout: 12000,
          maximumAge: 15000,
        }
      );
    });
  }, [
    handleGeolocationError,
    handlePositionUpdate,
    preferences.locationSettings.highAccuracyGps,
    refreshTraffic,
  ]);

  const startTracking = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsState((prev) => ({
        ...prev,
        permissionState: 'unavailable',
        error: 'Geolocation API is not supported in this browser.',
      }));
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setGpsState((prev) => ({
      ...prev,
      isTracking: true,
      error: null,
      isManualLocation: false,
      manualLabel: null,
    }));

    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePositionUpdate,
      handleGeolocationError,
      {
        enableHighAccuracy: preferences.locationSettings.highAccuracyGps,
        timeout: 15000,
        maximumAge: 5000,
      }
    );
  }, [
    handleGeolocationError,
    handlePositionUpdate,
    preferences.locationSettings.highAccuracyGps,
  ]);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsState((prev) => ({
      ...prev,
      isTracking: false,
    }));
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const setManualLocation = useCallback(
    (coords: LatLng, label: string) => {
      stopTracking();
      setGpsState((prev) => ({
        ...prev,
        currentPosition: coords,
        accuracyMeters: null,
        speedKmh: null,
        lastFixTime: new Date().toISOString(),
        error: null,
        isManualLocation: true,
        manualLabel: label,
      }));
      setMapCenter(coords);
      setMapZoom(13);
      void refreshTraffic(coords);
    },
    [refreshTraffic, stopTracking]
  );

  // Module 3: Routing updates
  const setComputedRoutesFromSdk = useCallback(
    (routes: ComputedRouteOption[], provider: string, isDemo: boolean, note?: string) => {
      setComputedRoutes(routes);
      setSelectedRouteId(routes[0]?.id ?? null);
      setRoutingProviderLabel(provider);
      setRoutingIsDemo(isDemo);
      setRoutingLimitationNote(note ?? null);
      setRouteError(null);
      setIsComputingRoutes(false);
    },
    []
  );

  const computeRoutesFallback = useCallback(
    async (o?: LocationEndpoint, d?: LocationEndpoint) => {
      const start = o ?? origin;
      const end = d ?? destination;
      setIsComputingRoutes(true);
      setRouteError(null);
      try {
        const res = await calculateRoutesViaServer({
          origin: { lat: start.coords.lat, lng: start.coords.lng, label: start.label },
          destination: { lat: end.coords.lat, lng: end.coords.lng, label: end.label },
          travelMode,
          avoidTolls,
          avoidHighways,
        });
        setComputedRoutes(res.routes);
        setSelectedRouteId(res.routes[0]?.id ?? null);
        setRoutingProviderLabel(res.provider);
        setRoutingIsDemo(res.isDemo);
        setRoutingLimitationNote(res.limitationNote ?? null);
      } catch (err) {
        setRouteError(err instanceof Error ? err.message : 'Could not calculate routes.');
      } finally {
        setIsComputingRoutes(false);
      }
    },
    [avoidHighways, avoidTolls, destination, origin, travelMode]
  );

  useEffect(() => {
    if (computedRoutes.length === 0) {
      void computeRoutesFallback();
    }
  }, []);

  // Active Journey & Live Progress
  const activeJourney = useMemo(
    () => journeys.find((j) => j.status === 'active') ?? null,
    [journeys]
  );

  const remainingDistanceKm = useMemo(() => {
    if (!activeJourney) return null;
    if (
      gpsState.currentPosition &&
      typeof activeJourney.destLat === 'number' &&
      typeof activeJourney.destLng === 'number'
    ) {
      return haversineKm(gpsState.currentPosition, {
        lat: activeJourney.destLat,
        lng: activeJourney.destLng,
      });
    }
    return Math.max(0, Number((activeJourney.distanceKm - gpsState.distanceTravelledKm).toFixed(2)));
  }, [activeJourney, gpsState.currentPosition, gpsState.distanceTravelledKm]);

  const journeyProgressPct = useMemo(() => {
    if (!activeJourney || activeJourney.distanceKm <= 0 || remainingDistanceKm === null) return 0;
    const pct = ((activeJourney.distanceKm - remainingDistanceKm) / activeJourney.distanceKm) * 100;
    return Math.max(0, Math.min(100, Math.round(pct)));
  }, [activeJourney, remainingDistanceKm]);

  const estimatedEtaMin = useMemo(() => {
    if (!activeJourney) return null;
    if (remainingDistanceKm === null || activeJourney.distanceKm <= 0) {
      return activeJourney.durationMin;
    }
    if (gpsState.speedKmh && gpsState.speedKmh > 5) {
      return Math.max(1, Math.round((remainingDistanceKm / gpsState.speedKmh) * 60));
    }
    const ratio = remainingDistanceKm / activeJourney.distanceKm;
    return Math.max(1, Math.round(activeJourney.durationMin * ratio));
  }, [activeJourney, gpsState.speedKmh, remainingDistanceKm]);

  const startNavigation = useCallback(
    async (routeOption?: ComputedRouteOption) => {
      if (!user) throw new Error('Sign in required to start navigation.');
      const chosen =
        routeOption ||
        computedRoutes.find((r) => r.id === selectedRouteId) ||
        computedRoutes[0];
      if (!chosen) throw new Error('Calculate a route before starting navigation.');

      if (activeJourney) {
        await updateJourneyStatusDoc(activeJourney.journeyId, {
          status: 'completed',
          distanceKm: activeJourney.distanceKm,
          durationMin: activeJourney.durationMin,
        });
      }

      await createJourneyDoc(user.uid, {
        startLocation: origin.label,
        destination: destination.label,
        distanceKm: chosen.distanceKm,
        durationMin: chosen.durationMin,
        selectedRoute: chosen.name,
        travelMode,
        trafficCondition: chosen.trafficCondition,
        status: 'active',
        startLat: origin.coords.lat,
        startLng: origin.coords.lng,
        destLat: destination.coords.lat,
        destLng: destination.coords.lng,
      });

      setSelectedRouteId(chosen.id);
      setGpsState((prev) => ({ ...prev, distanceTravelledKm: 0 }));
    },
    [activeJourney, computedRoutes, destination, origin, selectedRouteId, travelMode, user]
  );

  const endNavigation = useCallback(
    async (outcome: 'completed' | 'cancelled' = 'completed') => {
      if (!activeJourney) return;
      await updateJourneyStatusDoc(activeJourney.journeyId, {
        status: outcome,
        distanceKm: activeJourney.distanceKm,
        durationMin: activeJourney.durationMin,
      });
    },
    [activeJourney]
  );

  // Module 4: Alert State Helpers
  const visibleAlerts = useMemo(
    () => alerts.filter((a) => !alertStates[a.alertId]?.dismissed),
    [alertStates, alerts]
  );

  const unreadCount = useMemo(
    () => visibleAlerts.filter((a) => !alertStates[a.alertId]?.read).length,
    [alertStates, visibleAlerts]
  );

  const markAlertRead = useCallback(
    async (alertId: string) => {
      const existing = alertStates[alertId];
      setAlertStates((prev) => ({
        ...prev,
        [alertId]: {
          alertId,
          userId: user?.uid || '',
          read: true,
          dismissed: existing?.dismissed ?? false,
        },
      }));
      if (user) {
        await upsertAlertState(user.uid, alertId, {
          read: true,
          dismissed: existing?.dismissed ?? false,
        });
      }
    },
    [alertStates, user]
  );

  const markAllAlertsRead = useCallback(async () => {
    await Promise.all(visibleAlerts.map((a) => markAlertRead(a.alertId)));
  }, [markAlertRead, visibleAlerts]);

  const dismissAlert = useCallback(
    async (alertId: string) => {
      setAlertStates((prev) => ({
        ...prev,
        [alertId]: {
          alertId,
          userId: user?.uid || '',
          read: true,
          dismissed: true,
        },
      }));
      if (user) {
        await upsertAlertState(user.uid, alertId, { read: true, dismissed: true });
      }
    },
    [user]
  );

  const clearAllAlerts = useCallback(async () => {
    await Promise.all(visibleAlerts.map((a) => dismissAlert(a.alertId)));
  }, [dismissAlert, visibleAlerts]);

  const requestBrowserNotifications = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      setBrowserPushPerm('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserPushPerm(perm);
    if (perm === 'granted') {
      new Notification('TrafficConnect Alerts Enabled', {
        body: 'You will receive route change and incident notifications when enabled.',
      });
    }
  }, []);

  const removeJourney = useCallback(async (journeyId: string) => {
    await deleteJourneyDoc(journeyId);
  }, []);

  return (
    <TrafficContext.Provider
      value={{
        mapCenter,
        mapZoom,
        setMapViewport,
        globalSearchQuery,
        setGlobalSearchQuery,
        showTrafficLayer,
        setShowTrafficLayer,
        showHeatmap,
        setShowHeatmap,
        showIncidents,
        setShowIncidents,
        trafficSnapshot,
        isLoadingTraffic,
        trafficError,
        refreshTraffic,
        gpsState,
        startTracking,
        stopTracking,
        requestSinglePosition,
        setManualLocation,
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
        setComputedRoutesFromSdk,
        routingProviderLabel,
        routingIsDemo,
        routingLimitationNote,
        isComputingRoutes,
        routeError,
        computeRoutesFallback,
        activeJourney,
        remainingDistanceKm,
        estimatedEtaMin,
        journeyProgressPct,
        startNavigation,
        endNavigation,
        alerts: visibleAlerts,
        alertStates,
        unreadCount,
        markAlertRead,
        markAllAlertsRead,
        dismissAlert,
        clearAllAlerts,
        browserPushPerm,
        requestBrowserNotifications,
        journeys,
        removeJourney,
      }}
    >
      {children}
    </TrafficContext.Provider>
  );
}

export function useTraffic() {
  const ctx = useContext(TrafficContext);
  if (!ctx) throw new Error('useTraffic must be used inside TrafficProvider');
  return ctx;
}
