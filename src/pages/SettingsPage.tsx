import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Compass,
  KeyRound,
  LogOut,
  Map as MapIcon,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../contexts/AuthContext';
import type { VehicleType } from '../types/traffic';

export const SettingsPage: React.FC = () => {
  const {
    user,
    profile,
    preferences,
    updateProfileDetails,
    updatePreferences,
    setTheme,
    changeUserPassword,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(profile?.name || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    profile?.vehicleType || 'car'
  );
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const [pwdErr, setPwdErr] = useState<string | null>(null);
  const [savingPwd, setSavingPwd] = useState(false);

  const [prefsMsg, setPrefsMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setPhone(profile.phone || '');
      setVehicleType(profile.vehicleType || 'car');
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr(null);
    setProfileMsg(null);
    if (!name.trim()) {
      setProfileErr('Display name is required.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfileDetails({
        name: name.trim(),
        phone: phone.trim(),
        vehicleType,
      });
      setProfileMsg('Profile details saved.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdErr(null);
    setPwdMsg(null);
    if (newPassword.length < 6) {
      setPwdErr('New password must be at least 6 characters.');
      return;
    }
    setSavingPwd(true);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setPwdMsg('Password updated successfully.');
    } catch (err) {
      setPwdErr(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const updateNotif = async (
    key: keyof typeof preferences.notificationSettings,
    val: boolean
  ) => {
    await updatePreferences({
      notificationSettings: {
        ...preferences.notificationSettings,
        [key]: val,
      },
    });
    setPrefsMsg('Notification preferences updated.');
  };

  const updateMapSetting = async (
    partial: Partial<typeof preferences.mapSettings>
  ) => {
    await updatePreferences({
      mapSettings: {
        ...preferences.mapSettings,
        ...partial,
      },
    });
    setPrefsMsg('Map preferences updated.');
  };

  const updateLocSetting = async (
    partial: Partial<typeof preferences.locationSettings>
  ) => {
    await updatePreferences({
      locationSettings: {
        ...preferences.locationSettings,
        ...partial,
      },
    });
    setPrefsMsg('GPS preferences updated.');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <AppShell title="Settings & Profile">
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Account Settings &amp; Preferences
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Signed in as {user?.email || 'Authenticated User'}
            </p>
          </div>
          {prefsMsg && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {prefsMsg}
            </span>
          )}
        </div>

        {/* Profile Form */}
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="glass-card p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-200/60 dark:border-slate-800/70 pb-3">
            <User className="w-4 h-4 text-[#2563EB] dark:text-[#06B6D4]" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Driver Profile
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg glass-input text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Phone Number (Optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 010 9988"
                className="w-full px-3 py-2 text-sm rounded-lg glass-input text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Primary Vehicle Type
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                className="w-full px-3 py-2 text-sm rounded-lg glass-input text-slate-900 dark:text-white"
              >
                <option value="car">Passenger Car</option>
                <option value="ev">Electric Vehicle</option>
                <option value="motorcycle">Motorcycle / Scooter</option>
                <option value="transit">Public Transit</option>
                <option value="fleet">Commercial / Fleet</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Theme Appearance
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void setTheme('light')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium ${
                    preferences.theme === 'light'
                      ? 'bg-[#123B67] text-white border-[#123B67]'
                      : 'glass-control text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => void setTheme('dark')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium ${
                    preferences.theme === 'dark'
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'glass-control text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
              </div>
            </div>
          </div>

          {profileErr && (
            <p className="text-xs text-red-600 dark:text-red-400">{profileErr}</p>
          )}
          {profileMsg && (
            <p className="text-xs text-[#16A34A]">{profileMsg}</p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="px-4 py-2 rounded-lg bg-[#123B67] hover:bg-[#0E2E52] text-white text-xs font-semibold disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Map & GPS Preferences */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200/60 dark:border-slate-800/70 pb-3">
              <MapIcon className="w-4 h-4 text-[#2563EB] dark:text-[#06B6D4]" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Map &amp; Routing Preferences
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Map Style
                </label>
                <select
                  value={preferences.mapSettings.mapStyle}
                  onChange={(e) =>
                    void updateMapSetting({
                      mapStyle: e.target.value as 'roadmap' | 'satellite' | 'terrain' | 'hybrid',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-900 dark:text-white"
                >
                  <option value="roadmap">Standard Roadmap</option>
                  <option value="terrain">Terrain</option>
                  <option value="satellite">Satellite</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Distance Unit
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['km', 'mi'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => void updateMapSetting({ distanceUnit: u })}
                      className={`py-2 rounded-lg border font-medium uppercase ${
                        preferences.mapSettings.distanceUnit === u
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'glass-control text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {u === 'km' ? 'Kilometers (km)' : 'Miles (mi)'}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between py-1 cursor-pointer">
                <span className="text-slate-700 dark:text-slate-200">
                  Show live traffic layer by default
                </span>
                <input
                  type="checkbox"
                  checked={preferences.mapSettings.showTrafficLayer}
                  onChange={(e) =>
                    void updateMapSetting({ showTrafficLayer: e.target.checked })
                  }
                />
              </label>

              <label className="flex items-center justify-between py-1 cursor-pointer">
                <span className="text-slate-700 dark:text-slate-200">
                  Avoid tolls by default
                </span>
                <input
                  type="checkbox"
                  checked={preferences.mapSettings.avoidTolls}
                  onChange={(e) =>
                    void updateMapSetting({ avoidTolls: e.target.checked })
                  }
                />
              </label>

              <label className="flex items-center justify-between py-1 cursor-pointer">
                <span className="text-slate-700 dark:text-slate-200">
                  Avoid highways by default
                </span>
                <input
                  type="checkbox"
                  checked={preferences.mapSettings.avoidHighways}
                  onChange={(e) =>
                    void updateMapSetting({ avoidHighways: e.target.checked })
                  }
                />
              </label>
            </div>
          </div>

          {/* Notification & GPS Preferences */}
          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200/60 dark:border-slate-800/70 pb-3">
              <Bell className="w-4 h-4 text-[#2563EB] dark:text-[#06B6D4]" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Alerts &amp; GPS Location Settings
              </h3>
            </div>

            <div className="space-y-2.5 text-xs">
              {(
                [
                  ['accidents', 'Accident alerts'],
                  ['heavyTraffic', 'Heavy traffic alerts'],
                  ['construction', 'Road construction alerts'],
                  ['closures', 'Road closure alerts'],
                  ['routeChanges', 'Suggested route changes'],
                  ['congestionWarnings', 'Congestion warnings'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between py-0.5 cursor-pointer"
                >
                  <span className="text-slate-700 dark:text-slate-200">{label}</span>
                  <input
                    type="checkbox"
                    checked={preferences.notificationSettings[key]}
                    onChange={(e) => void updateNotif(key, e.target.checked)}
                  />
                </label>
              ))}

              <div className="pt-3 mt-2 border-t border-slate-200/60 dark:border-slate-800/70 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                  <Compass className="w-3.5 h-3.5 text-[#06B6D4]" />
                  GPS Telemetry
                </div>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-700 dark:text-slate-200">
                    High-accuracy GPS positioning
                  </span>
                  <input
                    type="checkbox"
                    checked={preferences.locationSettings.highAccuracyGps}
                    onChange={(e) =>
                      void updateLocSetting({ highAccuracyGps: e.target.checked })
                    }
                  />
                </label>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 mb-1">
                    Polling interval (seconds)
                  </label>
                  <select
                    value={preferences.locationSettings.updateIntervalSec}
                    onChange={(e) =>
                      void updateLocSetting({
                        updateIntervalSec: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg glass-input text-slate-900 dark:text-white"
                  >
                    <option value={5}>Every 5 seconds</option>
                    <option value={10}>Every 10 seconds</option>
                    <option value={30}>Every 30 seconds</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Security / Change Password + Logout */}
        <form
          onSubmit={(e) => void handlePasswordChange(e)}
          className="glass-card p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-200/60 dark:border-slate-800/70 pb-3">
            <KeyRound className="w-4 h-4 text-[#2563EB] dark:text-[#06B6D4]" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Account Security
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Required for email/password accounts"
                className="w-full px-3 py-2 text-sm rounded-lg glass-input text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 text-sm rounded-lg glass-input text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {pwdErr && <p className="text-xs text-red-600 dark:text-red-400">{pwdErr}</p>}
          {pwdMsg && <p className="text-xs text-[#16A34A]">{pwdMsg}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={savingPwd}
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-60"
            >
              {savingPwd ? 'Updating...' : 'Update Password'}
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out of TrafficConnect
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
};
