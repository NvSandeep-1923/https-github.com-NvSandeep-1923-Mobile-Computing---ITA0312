import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../services/firebase';
import {
  DEFAULT_PREFERENCES_DATA,
  ensureUserProfileAndPreferences,
  subscribeUserPreferences,
  subscribeUserProfile,
  updateUserPreferencesDoc,
  updateUserProfileDoc,
} from '../services/firestoreService';
import type { ThemeMode, UserPreferences, UserProfile, VehicleType } from '../types/traffic';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  preferences: UserPreferences;
  isAuthReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfileDetails: (updates: { name: string; phone?: string; vehicleType?: VehicleType }) => Promise<void>;
  updatePreferences: (partial: Partial<Omit<UserPreferences, 'userId' | 'updatedAt'>>) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication > Sign-in method). Please enable it or use Google Sign-In below.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/requires-recent-login':
      return 'Please re-enter your current password to confirm this security change.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>({
    userId: '',
    ...DEFAULT_PREFERENCES_DATA,
  });
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  // Sync Tailwind v4 dark class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubPrefs: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubPrefs) {
        unsubPrefs();
        unsubPrefs = null;
      }

      setUser(firebaseUser);

      if (firebaseUser) {
        try {
          await ensureUserProfileAndPreferences(firebaseUser);
          unsubProfile = subscribeUserProfile(firebaseUser.uid, setProfile);
          unsubPrefs = subscribeUserPreferences(firebaseUser.uid, setPreferences);
        } catch (err) {
          console.error('Error hydrating Firestore user records:', err);
        }
      } else {
        setProfile(null);
        setPreferences({ userId: '', ...DEFAULT_PREFERENCES_DATA });
      }

      setIsAuthReady(true);
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubPrefs) unsubPrefs();
    };
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        await ensureUserProfileAndPreferences(cred.user, name.trim());
        void sendEmailVerification(cred.user).catch(() => {});
      } catch (err) {
        const msg = formatFirebaseAuthError(err);
        setAuthError(msg);
        throw new Error(msg);
      }
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      await ensureUserProfileAndPreferences(cred.user);
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const updateProfileDetails = useCallback(
    async (updates: { name: string; phone?: string; vehicleType?: VehicleType }) => {
      if (!user) throw new Error('Not authenticated.');
      await updateProfile(user, { displayName: updates.name.trim() });
      await updateUserProfileDoc(user.uid, updates);
    },
    [user]
  );

  const updatePreferences = useCallback(
    async (partial: Partial<Omit<UserPreferences, 'userId' | 'updatedAt'>>) => {
      setPreferences((prev) => ({ ...prev, ...partial }));
      if (!user) return;
      await updateUserPreferencesDoc(user.uid, partial);
    },
    [user]
  );

  const setTheme = useCallback(
    async (theme: ThemeMode) => {
      await updatePreferences({ theme });
    },
    [updatePreferences]
  );

  const changeUserPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user || !user.email) {
        throw new Error('Password changes apply to email/password accounts.');
      }
      const isPasswordUser = user.providerData.some((p) => p.providerId === 'password');
      if (!isPasswordUser) {
        throw new Error('Your account uses Google Sign-In. Manage your password in your Google Account.');
      }
      try {
        const cred = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, cred);
        await updatePassword(user, newPassword);
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
    },
    [user]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        preferences,
        isAuthReady,
        authError,
        clearAuthError,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        updateProfileDetails,
        updatePreferences,
        setTheme,
        changeUserPassword,
        sendPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
