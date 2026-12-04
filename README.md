# TrafficConnect – Real-Time Mobile Traffic Monitoring & Route Assistance App

TrafficConnect is a full-stack smart transportation monitoring and route assistance web application built with React, TypeScript, Vite, Tailwind CSS, Express.js, Firebase Authentication & Cloud Firestore, Google Maps JavaScript API, Google Routes API, Browser Geolocation API, and Gemini API.

## Architecture & Four Core Modules

1. **Module 1 – Real-Time Traffic Monitoring (`/traffic`, `/dashboard`)**
   - Interactive Google Maps view (`@vis.gl/react-google-maps`) with `TrafficLayer`, `AdvancedMarker`, and `InfoWindow` incident popups.
   - Color-coded congestion levels (Green = Smooth, Yellow = Slow-moving, Red = Heavy congestion) and incident filtering (`Accident`, `Roadwork`, `Road Closure`, `Heavy Congestion`).
   - Transparent Demo Fallback Vector Map + simulated corridor metrics whenever live credentials are unavailable or quota limits are reached.
2. **Module 2 – GPS Location & Route Tracking (`/tracking`)**
   - Uses Browser Geolocation API (`getCurrentPosition` & `watchPosition`) with permission-state tracking, accuracy, speed, distance travelled, remaining distance, live ETA, and breadcrumb trail rendering.
   - Graceful manual location search fallback if geolocation permission is denied or unavailable.
3. **Module 3 – Route Assistance & Alternative Routes (`/routes`)**
   - Origin/Destination search via Google Places `AutocompleteSuggestion` (with quick hubs fallback), GPS origin binding, travel modes (`DRIVING`, `TWO_WHEELER`, `TRANSIT`, `WALKING`, `BICYCLING`), and toll/highway modifiers.
   - Compares up to 3 route alternatives (`Recommended`, `Alternative 1`, `Alternative 2`) via Google Routes SDK (`Route.computeRoutes`) with backend `/api/routes/calculate` fallback.
   - Includes a full **Alternative Routes Comparison Table** (travel time, time difference vs fastest, distance, congestion level) and **Recharts Time Difference Visualization**, turn-by-turn route summary, and Start/End Navigation workflow logged to Firestore.
4. **Module 4 – User Interface & Traffic Alert Module (`/alerts`, Top Bar)**
   - Categorized alerts (`Accident`, `Heavy Traffic`, `Road Construction`, `Road Closure`, `Route Change`, `Congestion Warning`) with severity filtering, unread badge counts, mark-read, dismiss, clear-all (persisted per user in Firestore), and optional browser push alerts.

## Pages

- `/` – Landing Page
- `/login` – Firebase Email/Password & Google Sign-In
- `/register` – Account Registration
- `/dashboard` – Main Operations Dashboard (6 KPI cards, interactive map, recommendations, incidents, charts, recent journeys)
- `/traffic` – Live Traffic Monitoring
- `/tracking` – GPS Location & Route Tracking
- `/routes` – Route Planner, Comparison Table & Recharts Visualization
- `/alerts` – Traffic Alert Center
- `/history` – Saved Journey History & Route Modal
- `/settings` – Driver Profile, Theme (Light/Dark), Map, GPS & Alert Preferences

## Environment Variables

Copy `.env.example` to `.env` for local development outside AI Studio:

- `VITE_GOOGLE_MAPS_API_KEY`: Browser key for Google Maps JS API, Places API (New), and client Routes SDK.
- `GOOGLE_MAPS_API_KEY`: Optional server-side key for `/api/routes/calculate` proxy (`routes.googleapis.com`).
- `GEMINI_API_KEY`: Server-side key for optional `/api/ai/traffic-brief` corridor and route trade-off summaries.
- `APP_URL`: Public application URL.

Firebase client configuration is stored in `firebase-applet-config.json`. Never commit secret API keys.

## Installation & Running

```bash
npm install
npm run dev
```

For production build and startup:

```bash
npm run build
npm start
```

## GitHub + Vercel Auto-Deployment

This repository includes ready-to-connect CI/CD and Vercel configuration:
- `vercel.json`: Routes `/api/*` requests to `api/index.ts` (Express serverless entry point) and serves the built Vite SPA from `dist/`.
- `.github/workflows/ci.yml`: Automatically runs TypeScript checks (`npm run lint`), Firestore rules lint (`npx eslint firestore.rules`), and Vite production build (`npm run build`) on push/PR to `main`.

To enable automatic deployment on Vercel via GitHub:
1. Push this project folder to a GitHub repository.
2. Import the repository in **Vercel** (`Framework Preset: Vite`).
3. Add `VITE_GOOGLE_MAPS_API_KEY`, `GOOGLE_MAPS_API_KEY`, `GEMINI_API_KEY`, and `APP_URL` in Vercel Project Environment Variables.
4. Every push to `main` triggers GitHub Actions verification and automatic Vercel deployment.

## Verification & Testing

- **TypeScript / Build check**: `npm run lint` and `npm run build`
- **Firestore Security Rules lint**: `npx eslint firestore.rules`
- **API health check**: `GET /api/health`
- **Auth verification check**: `POST /api/auth/verify` (returns `401` without a valid Firebase Bearer token)
