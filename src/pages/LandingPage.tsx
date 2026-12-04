import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Compass,
  Navigation2,
  Route as RouteIcon,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [previewLayer, setPreviewLayer] = useState<'traffic' | 'routes' | 'incidents'>('traffic');

  return (
    <div className="min-h-screen glass-canvas text-slate-900 dark:text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 glass-nav border-b">
        <div className="max-w-7xl mx-auto h-16 px-6 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-lg font-display font-bold tracking-tight text-[#123B67] dark:text-white whitespace-nowrap shrink-0"
          >
            TrafficConnect
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#traffic-monitoring"
              className="hover:text-[#123B67] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Live Traffic
            </a>
            <a
              href="#gps-tracking"
              className="hover:text-[#123B67] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              GPS Tracking
            </a>
            <a
              href="#route-assistance"
              className="hover:text-[#123B67] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Route Planner
            </a>
            <a
              href="#traffic-alerts"
              className="hover:text-[#123B67] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Alerts
            </a>
          </nav>

          <div className="shrink-0">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#123B67] text-white text-sm font-medium hover:bg-[#0f3156] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{user ? 'Open Dashboard' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with Atmospheric Backdrop & Glassy Surfaces */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none bg-gradient-to-br from-slate-200 via-blue-50 to-cyan-50 dark:from-[#0B1220] dark:via-[#123B67]/30 dark:to-[#0B1220]"
        >
          <img
            src="/src/assets/images/highway_network_backdrop_1796053002023.jpg"
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-full h-full object-cover opacity-25 dark:opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#F5F7FB]/85 via-[#F5F7FB]/88 to-[#F5F7FB] dark:from-[#0B1220]/82 dark:via-[#0B1220]/86 dark:to-[#0B1220]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] tracking-wide mb-3">
                Intelligent Mobility · Real-Time Route Telemetry
              </p>
              <h1 className="font-display font-extrabold text-[clamp(2.25rem,4vw,3.75rem)] leading-[1.08] tracking-tight text-slate-900 dark:text-white text-balance">
                Smarter Routes. Better Arrivals.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-700 dark:text-slate-300 max-w-xl leading-relaxed">
                Monitor traffic, track your location and discover smarter routes with
                TrafficConnect.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg glass-control text-slate-800 dark:text-slate-100 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <span>Explore Dashboard</span>
                </Link>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-300/70 dark:border-slate-700/70 grid grid-cols-3 gap-6 max-w-lg">
                <div>
                  <div className="text-xl font-display font-bold tabular-nums text-[#123B67] dark:text-white">
                    4 Modules
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Unified telemetry core
                  </div>
                </div>
                <div>
                  <div className="text-xl font-display font-bold tabular-nums text-[#16A34A]">
                    3 Routes
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Side-by-side comparison
                  </div>
                </div>
                <div>
                  <div className="text-xl font-display font-bold tabular-nums text-[#2563EB] dark:text-[#06B6D4]">
                    Browser GPS
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Live coordinate tracking
                  </div>
                </div>
              </div>
            </div>

            {/* Large Interactive Traffic Map Preview */}
            <div className="lg:col-span-6 glass-card overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-4">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Corridor Map Preview · Sample Metro Grid
              </div>
              <div className="flex items-center gap-1 p-1 bg-white/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-700/50 rounded-lg">
                {(
                  [
                    { id: 'traffic', label: 'Traffic' },
                    { id: 'routes', label: 'Routes' },
                    { id: 'incidents', label: 'Incidents' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewLayer(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      previewLayer === tab.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative flex-1 min-h-[340px] bg-slate-100 dark:bg-slate-900">
              <svg
                viewBox="0 0 640 380"
                className="w-full h-full"
                preserveAspectRatio="xMidYMid slice"
              >
                <defs>
                  <pattern id="hero-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path
                      d="M 32 0 L 0 0 0 32"
                      fill="none"
                      stroke="currentColor"
                      className="text-slate-200/80 dark:text-slate-800"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="640" height="380" fill="url(#hero-grid)" />
                {/* Base urban arterials */}
                <g className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="3" fill="none">
                  <path d="M 0 95 L 640 115" />
                  <path d="M 0 215 L 640 195" />
                  <path d="M 140 0 L 130 380" />
                  <path d="M 350 0 L 365 380" />
                  <path d="M 520 0 L 505 380" />
                </g>

                {/* Traffic flow segments */}
                <polyline
                  points="90,305 225,220 355,165 495,90"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth={previewLayer === 'traffic' ? '7' : '4'}
                  strokeLinecap="round"
                  opacity={previewLayer === 'traffic' ? 0.9 : 0.4}
                />
                <polyline
                  points="70,130 225,145 385,155 555,140"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={previewLayer === 'traffic' ? '6' : '4'}
                  strokeLinecap="round"
                  opacity={previewLayer === 'traffic' ? 0.9 : 0.45}
                />
                <polyline
                  points="90,305 160,335 450,300 545,190 495,90"
                  fill="none"
                  stroke={previewLayer === 'routes' ? '#2563EB' : '#16A34A'}
                  strokeWidth={previewLayer === 'routes' ? '7' : '5'}
                  strokeLinecap="round"
                />

                {/* Alternative route dashed */}
                {previewLayer === 'routes' && (
                  <polyline
                    points="90,305 155,165 360,115 495,90"
                    fill="none"
                    stroke="#16A34A"
                    strokeWidth="4"
                    strokeDasharray="8 6"
                  />
                )}

                {/* Origin & Destination */}
                <g transform="translate(90, 305)">
                  <circle r="11" fill="#16A34A" stroke="#fff" strokeWidth="2.5" />
                  <text textAnchor="middle" dy="4" fill="#fff" fontSize="11" fontWeight="700">
                    A
                  </text>
                </g>
                <g transform="translate(495, 90)">
                  <circle r="11" fill="#123B67" stroke="#fff" strokeWidth="2.5" />
                  <text textAnchor="middle" dy="4" fill="#fff" fontSize="11" fontWeight="700">
                    B
                  </text>
                </g>

                {/* Incident markers */}
                {(previewLayer === 'incidents' || previewLayer === 'traffic') && (
                  <>
                    <g transform="translate(265, 200)">
                      <circle r="11" fill="#DC2626" stroke="#fff" strokeWidth="2" />
                      <text textAnchor="middle" dy="4" fill="#fff" fontSize="11" fontWeight="700">
                        !
                      </text>
                    </g>
                    <g transform="translate(385, 155)">
                      <circle r="10" fill="#F59E0B" stroke="#fff" strokeWidth="2" />
                      <text textAnchor="middle" dy="4" fill="#fff" fontSize="11" fontWeight="700">
                        !
                      </text>
                    </g>
                  </>
                )}

                {/* GPS Location Dot */}
                <g transform="translate(160, 335)">
                  <circle r="13" fill="#06B6D4" opacity="0.25" />
                  <circle r="7" fill="#06B6D4" stroke="#fff" strokeWidth="2.5" />
                </g>
              </svg>

              <div className="absolute bottom-3 left-3 right-3 glass-panel rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-medium text-slate-800 dark:text-slate-100">
                  {previewLayer === 'routes'
                    ? 'Recommended Bypass · 14.2 km · 19 min (Saves 9 min)'
                    : previewLayer === 'incidents'
                      ? '2 Active Incidents · Central Expressway & Harbor Blvd'
                      : 'Corridor Flow · Smooth on East Ring · Heavy at Exit 4B'}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Simulated preview
                </span>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* Four Core Modules Showcase */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white text-balance">
            Four Integrated Modules Built for Real-World Mobility
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2">
            TrafficConnect links map telemetry, browser GPS tracking, route calculation, and alert notifications into a single operational workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            id="traffic-monitoring"
            className="glass-card-interactive p-6"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#06B6D4] flex items-center justify-center mb-4">
              <Activity className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              01. Module One
            </div>
            <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white mt-1">
              Real-Time Traffic Monitoring
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Color-coded road conditions (Green smooth, Yellow slow-moving, Red heavy congestion), interactive incident markers, and transparent source labeling for live vs demo data.
            </p>
          </div>

          <div
            id="gps-tracking"
            className="glass-card-interactive p-6"
          >
            <div className="w-10 h-10 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 text-[#06B6D4] flex items-center justify-center mb-4">
              <Compass className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              02. Module Two
            </div>
            <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white mt-1">
              GPS Location &amp; Route Tracking
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Browser Geolocation API integration displaying exact latitude/longitude, GPS accuracy, live speed, distance travelled, breadcrumb trail, and manual search fallback if permission is denied.
            </p>
          </div>

          <div
            id="route-assistance"
            className="glass-card-interactive p-6"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-[#16A34A] flex items-center justify-center mb-4">
              <RouteIcon className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              03. Module Three
            </div>
            <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white mt-1">
              Route Assistance &amp; Alternative Routes
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Compare recommended and alternative routes side by side with travel mode selection, toll/highway avoidance, turn-by-turn directions, and Firestore journey logging.
            </p>
          </div>

          <div
            id="traffic-alerts"
            className="glass-card-interactive p-6"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-[#F59E0B] flex items-center justify-center mb-4">
              <BellRing className="w-5 h-5" />
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              04. Module Four
            </div>
            <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white mt-1">
              User Interface &amp; Traffic Alerts
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Categorized notifications for accidents, road closures, construction, and congestion warnings with severity filtering, distance calculation, and browser push opt-in.
            </p>
          </div>
        </div>
      </section>

      {/* Advantages Section */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white text-balance">
              Engineered for Clarity, Speed, and Data Integrity
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              Every coordinate, traffic feed, and route comparison clearly distinguishes live API responses from simulated demo data—never fabricating sensor readings.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                title: 'Google Maps & Routes API',
                desc: 'Modern @vis.gl/react-google-maps SDK with TrafficLayer, Advanced Markers, and alternative route computation.',
              },
              {
                title: 'Firebase Auth & Firestore',
                desc: 'Protected dashboard routes, persistent user preferences, and per-user journey history storage.',
              },
              {
                title: 'Honest Demo Transparency',
                desc: 'Graceful fallback mode with clearly labelled simulated segments whenever live credentials are unavailable.',
              },
              {
                title: 'AI Corridor Summaries',
                desc: 'Server-side Gemini analysis summarizes already-retrieved traffic snapshots and route trade-offs.',
              },
            ].map((adv) => (
              <div
                key={adv.title}
                className="glass-card p-5"
              >
                <div className="flex items-center gap-2 text-[#123B67] dark:text-[#06B6D4] font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{adv.title}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  {adv.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t glass-nav">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Navigation2 className="w-4 h-4 text-[#123B67] dark:text-[#06B6D4]" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              TrafficConnect
            </span>
            <span aria-hidden="true">·</span>
            <span>Real-Time Mobile Traffic Monitoring &amp; Route Assistance</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Protected by Firebase
            </span>
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-white">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
