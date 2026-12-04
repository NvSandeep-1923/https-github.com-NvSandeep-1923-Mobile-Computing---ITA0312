import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  type JourneyRecord,
  type UserAlertState,
  type UserPreferences,
  type UserProfile,
  type VehicleType,
} from '../types/traffic';
import { db, handleFirestoreError, OperationType } from './firebase';

export const DEFAULT_PREFERENCES_DATA: Omit<UserPreferences, 'userId' | 'updatedAt'> = {
  theme: 'light',
  notificationSettings: {
    accidents: true,
    heavyTraffic: true,
    construction: true,
    closures: true,
    routeChanges: true,
    congestionWarnings: true,
    browserPush: false,
    soundEnabled: false,
  },
  mapSettings: {
    defaultZoom: 13,
    showTrafficLayer: true,
    showIncidents: true,
    distanceUnit: 'km',
    mapStyle: 'roadmap',
    avoidTolls: false,
    avoidHighways: false,
  },
  locationSettings: {
    autoTrackOnStart: false,
    highAccuracyGps: true,
    updateIntervalSec: 10,
  },
};

function sanitizeStr(input: string, maxLen: number): string {
  return input.trim().slice(0, maxLen);
}

function assertValidId(id: string, label: string): void {
  if (!id || id.length > BLUEPRINT_LIMITS.idMaxLength || !BLUEPRINT_LIMITS.idPattern.test(id)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
}

export async function ensureUserProfileAndPreferences(
  user: User,
  nameOverride?: string
): Promise<void> {
  assertValidId(user.uid, 'userId');
  const userDocRef = doc(db, 'users', user.uid);
  const prefsDocRef = doc(db, 'userPreferences', user.uid);

  try {
    const existingSnap = await getDoc(userDocRef);
    if (!existingSnap.exists()) {
      const displayName = sanitizeStr(
        nameOverride || user.displayName || user.email?.split('@')[0] || 'Commuter',
        BLUEPRINT_LIMITS.userNameMaxLength
      );
      const email = sanitizeStr(user.email || 'user@trafficconnect.app', BLUEPRINT_LIMITS.emailMaxLength);
      await setDoc(userDocRef, {
        userId: user.uid,
        name: displayName || 'Commuter',
        email,
        vehicleType: 'car',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  try {
    const prefsSnap = await getDoc(prefsDocRef);
    if (!prefsSnap.exists()) {
      await setDoc(prefsDocRef, {
        userId: user.uid,
        ...DEFAULT_PREFERENCES_DATA,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userPreferences/${user.uid}`);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export async function updateUserProfileDoc(
  uid: string,
  updates: { name: string; phone?: string; vehicleType?: VehicleType }
): Promise<void> {
  assertValidId(uid, 'userId');
  const payload: Record<string, unknown> = {
    name: sanitizeStr(updates.name, BLUEPRINT_LIMITS.userNameMaxLength) || 'Commuter',
    updatedAt: serverTimestamp(),
  };
  if (typeof updates.phone === 'string') {
    payload.phone = sanitizeStr(updates.phone, BLUEPRINT_LIMITS.phoneMaxLength);
  }
  if (updates.vehicleType) {
    payload.vehicleType = updates.vehicleType;
  }

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeUserPreferences(
  uid: string,
  onData: (prefs: UserPreferences) => void
): Unsubscribe {
  const path = `userPreferences/${uid}`;
  return onSnapshot(
    doc(db, 'userPreferences', uid),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as UserPreferences);
      } else {
        onData({ userId: uid, ...DEFAULT_PREFERENCES_DATA });
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export async function updateUserPreferencesDoc(
  uid: string,
  partial: Partial<Omit<UserPreferences, 'userId' | 'updatedAt'>>
): Promise<void> {
  assertValidId(uid, 'userId');
  const path = `userPreferences/${uid}`;
  try {
    await updateDoc(doc(db, 'userPreferences', uid), {
      ...partial,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeUserJourneys(
  uid: string,
  onData: (journeys: JourneyRecord[]) => void
): Unsubscribe {
  const path = 'journeys';
  const q = query(collection(db, 'journeys'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: JourneyRecord[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as JourneyRecord);
      });
      items.sort((a, b) => {
        const getMs = (val: unknown): number => {
          if (!val) return 0;
          if (typeof val === 'object' && val !== null && 'toMillis' in val) {
            return (val as { toMillis: () => number }).toMillis();
          }
          if (typeof val === 'object' && val !== null && 'seconds' in val) {
            return Number((val as { seconds: number }).seconds) * 1000;
          }
          return 0;
        };
        return getMs(b.createdAt) - getMs(a.createdAt);
      });
      onData(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createJourneyDoc(
  uid: string,
  input: Omit<JourneyRecord, 'journeyId' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  assertValidId(uid, 'userId');
  const journeyId = `jrn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  assertValidId(journeyId, 'journeyId');
  const path = `journeys/${journeyId}`;

  const docPayload: Record<string, unknown> = {
    journeyId,
    userId: uid,
    startLocation: sanitizeStr(input.startLocation, BLUEPRINT_LIMITS.locationMaxLength) || 'Current Location',
    destination: sanitizeStr(input.destination, BLUEPRINT_LIMITS.locationMaxLength) || 'Destination',
    distanceKm: Math.max(0, Math.min(50000, Number(input.distanceKm) || 0)),
    durationMin: Math.max(0, Math.min(10000, Number(input.durationMin) || 0)),
    selectedRoute: sanitizeStr(input.selectedRoute, BLUEPRINT_LIMITS.routeNameMaxLength) || 'Recommended Route',
    travelMode: input.travelMode,
    trafficCondition: input.trafficCondition,
    status: input.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof input.startLat === 'number' && typeof input.startLng === 'number') {
    docPayload.startLat = input.startLat;
    docPayload.startLng = input.startLng;
  }
  if (typeof input.destLat === 'number' && typeof input.destLng === 'number') {
    docPayload.destLat = input.destLat;
    docPayload.destLng = input.destLng;
  }

  try {
    await setDoc(doc(db, 'journeys', journeyId), docPayload);
    return journeyId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateJourneyStatusDoc(
  journeyId: string,
  updates: {
    status: 'active' | 'completed' | 'cancelled';
    distanceKm: number;
    durationMin: number;
  }
): Promise<void> {
  assertValidId(journeyId, 'journeyId');
  const path = `journeys/${journeyId}`;
  try {
    await updateDoc(doc(db, 'journeys', journeyId), {
      status: updates.status,
      distanceKm: Math.max(0, Math.min(50000, Number(updates.distanceKm) || 0)),
      durationMin: Math.max(0, Math.min(10000, Number(updates.durationMin) || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteJourneyDoc(journeyId: string): Promise<void> {
  assertValidId(journeyId, 'journeyId');
  const path = `journeys/${journeyId}`;
  try {
    await deleteDoc(doc(db, 'journeys', journeyId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeAlertStates(
  uid: string,
  onData: (states: Record<string, UserAlertState>) => void
): Unsubscribe {
  const path = `users/${uid}/alertStates`;
  const q = query(collection(db, 'users', uid, 'alertStates'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const record: Record<string, UserAlertState> = {};
      snap.forEach((docSnap) => {
        const data = docSnap.data() as UserAlertState;
        record[data.alertId] = data;
      });
      onData(record);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function upsertAlertState(
  uid: string,
  alertId: string,
  state: { read: boolean; dismissed: boolean }
): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(alertId, 'alertId');
  const path = `users/${uid}/alertStates/${alertId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'alertStates', alertId), {
      alertId,
      userId: uid,
      read: Boolean(state.read),
      dismissed: Boolean(state.dismissed),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
