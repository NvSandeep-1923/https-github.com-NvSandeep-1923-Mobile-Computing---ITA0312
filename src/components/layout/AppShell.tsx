import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Clock,
  Compass,
  History,
  LayoutDashboard,
  LocateFixed,
  LogOut,
  Menu,
  Navigation2,
  PanelLeftClose,
  PanelLeftOpen,
  Route as RouteIcon,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTraffic } from '../../contexts/TrafficContext';
import { PRESET_HUBS } from '../../utils/geo';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/traffic', label: 'Live Traffic', icon: Activity },
  { to: '/routes', label: 'Route Planner', icon: RouteIcon },
  { to: '/tracking', label: 'GPS Tracking', icon: Compass },
  { to: '/alerts', label: 'Traffic Alerts', icon: Bell },
  { to: '/history', label: 'Journey History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

export const AppShell: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => {
  const { user, profile, logout } = useAuth();
  const {
    globalSearchQuery,
    setGlobalSearchQuery,
    setMapViewport,
    setDestination,
    gpsState,
    requestSinglePosition,
    alerts,
    alertStates,
    unreadCount,
    markAlertRead,
    trafficSnapshot,
  } = useTraffic();

  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return { hubs: [], segments: [], alerts: [] };
    return {
      hubs: PRESET_HUBS.filter(
        (h) =>
          h.label.toLowerCase().includes(q) ||
          h.subtitle.toLowerCase().includes(q)
      ).slice(0, 3),
      segments: (trafficSnapshot?.segments ?? [])
        .filter((s) => s.roadName.toLowerCase().includes(q))
        .slice(0, 3),
      alerts: alerts
        .filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.roadName.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [alerts, globalSearchQuery, trafficSnapshot]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const displayName =
    profile?.name || user?.displayName || user?.email?.split('@')[0] || 'Commuter';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const formattedClock = now.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="min-h-screen flex glass-canvas text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r glass-nav transition-all duration-200 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-200/60 dark:border-slate-800/70 flex items-center justify-between gap-2">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 min-w-0 whitespace-nowrap"
          >
            <div className="w-9 h-9 rounded-lg bg-[#123B67] text-white flex items-center justify-center shrink-0">
              <Navigation2 className="w-4 h-4" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display font-bold text-base tracking-tight text-[#123B67] dark:text-white truncate">
                TrafficConnect
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#123B67] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                {!sidebarCollapsed && item.to === '/alerts' && unreadCount > 0 && (
                  <span className="ml-auto text-xs font-mono tabular-nums text-[#06B6D4] font-semibold">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200/60 dark:border-slate-800/70">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50/70 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] glass-panel h-full flex flex-col border-r">
            <div className="h-16 px-4 border-b border-slate-200/60 dark:border-slate-800/70 flex items-center justify-between">
              <span className="font-display font-bold text-base text-[#123B67] dark:text-white">
                TrafficConnect
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        isActive
                          ? 'bg-[#123B67] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 px-4 lg:px-6 border-b glass-nav flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/70"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden font-display font-bold text-base text-[#123B67] dark:text-white whitespace-nowrap">
              TrafficConnect
            </div>
            <h1 className="hidden sm:block text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h1>
          </div>

          {/* Global Search */}
          <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={globalSearchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setGlobalSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search roads, hubs, or incidents..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg glass-input text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            {searchOpen && globalSearchQuery.trim().length > 0 && (
              <div className="absolute mt-1.5 w-full glass-panel rounded-xl z-40 p-2 max-h-72 overflow-y-auto">
                {searchResults.hubs.length === 0 &&
                searchResults.segments.length === 0 &&
                searchResults.alerts.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-500">
                    No matching corridors, hubs, or alerts.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {searchResults.hubs.map((hub) => (
                      <button
                        key={hub.id}
                        type="button"
                        onClick={() => {
                          setMapViewport(hub.coords, 14);
                          setDestination({ label: hub.label, coords: hub.coords });
                          setSearchOpen(false);
                          navigate('/routes');
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {hub.label}
                        </div>
                        <div className="text-slate-500">Route Destination Hub</div>
                      </button>
                    ))}
                    {searchResults.segments.map((seg) => (
                      <button
                        key={seg.id}
                        type="button"
                        onClick={() => {
                          if (seg.path[0]) setMapViewport(seg.path[0], 14);
                          setSearchOpen(false);
                          navigate('/traffic');
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {seg.roadName}
                        </div>
                        <div className="text-slate-500 capitalize">
                          {seg.condition} traffic · {seg.averageSpeedKmh} km/h
                        </div>
                      </button>
                    ))}
                    {searchResults.alerts.map((al) => (
                      <button
                        key={al.alertId}
                        type="button"
                        onClick={() => {
                          setMapViewport(al.position, 14);
                          setSearchOpen(false);
                          navigate('/alerts');
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {al.title}
                        </div>
                        <div className="text-slate-500">{al.category} · {al.roadName}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Status & Actions */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void requestSinglePosition()}
              title="Refresh GPS status"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg glass-control text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <LocateFixed
                className={`w-3.5 h-3.5 ${
                  gpsState.isTracking
                    ? 'text-[#16A34A]'
                    : gpsState.currentPosition
                      ? 'text-[#06B6D4]'
                      : 'text-slate-400'
                }`}
              />
              <span>
                {gpsState.isTracking
                  ? 'GPS Live'
                  : gpsState.currentPosition
                    ? gpsState.isManualLocation
                      ? 'Manual Loc'
                      : 'GPS Ready'
                    : 'Locate Me'}
              </span>
            </button>

            <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
              <Clock className="w-3.5 h-3.5" />
              <span>{formattedClock}</span>
            </div>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Traffic notifications"
                className="relative p-2 rounded-lg glass-control text-slate-600 dark:text-slate-300"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] glass-panel rounded-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-semibold">Traffic Alerts</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/alerts');
                      }}
                      className="text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {alerts.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 text-center">
                        All alerts cleared.
                      </div>
                    ) : (
                      alerts.slice(0, 4).map((al) => {
                        const isRead = Boolean(alertStates[al.alertId]?.read);
                        return (
                          <button
                            key={al.alertId}
                            type="button"
                            onClick={() => {
                              void markAlertRead(al.alertId);
                              setNotifOpen(false);
                              navigate('/alerts');
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                              isRead ? 'opacity-70' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span className="font-semibold text-amber-600 dark:text-amber-400">
                                {al.category}
                              </span>
                              <span>{al.severity.toUpperCase()}</span>
                            </div>
                            <div className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                              {al.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              {al.roadName}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Link */}
            <Link
              to="/settings"
              className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-lg glass-control shrink-0"
            >
              <div className="w-7 h-7 rounded-md bg-[#2563EB] text-white text-xs font-semibold flex items-center justify-center">
                {initials || 'TC'}
              </div>
              <span className="hidden sm:inline text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[110px] truncate">
                {displayName}
              </span>
            </Link>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Navigation (Compact <= 15% viewport height) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 glass-nav border-t grid grid-cols-5">
          {[
            { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
            { to: '/traffic', label: 'Traffic', icon: Activity },
            { to: '/routes', label: 'Routes', icon: RouteIcon },
            { to: '/tracking', label: 'GPS', icon: Compass },
            { to: '/alerts', label: 'Alerts', icon: Bell },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                    isActive
                      ? 'text-[#2563EB] dark:text-[#06B6D4]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
