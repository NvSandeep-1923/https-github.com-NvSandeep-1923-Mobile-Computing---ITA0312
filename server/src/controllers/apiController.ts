import type { Response } from 'express';
import { env } from '../config/env.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { generateTrafficBrief } from '../services/aiService.ts';
import { getTrafficAlerts } from '../services/alertsProvider.ts';
import { calculateRoutesFromProvider } from '../services/routingProvider.ts';
import { getTrafficSnapshot } from '../services/trafficProvider.ts';
import {
  isValidCoordinate,
  isValidTravelMode,
  parseCoordParam,
  sanitizeText,
} from '../utils/validation.ts';

export function getHealth(_req: AuthenticatedRequest, res: Response): void {
  res.status(200).json({
    status: 'ok',
    service: 'TrafficConnect API',
    timestamp: new Date().toISOString(),
    capabilities: {
      firebaseAuthConfigured: Boolean(env.firebaseProjectId),
      serverRoutingConfigured: Boolean(env.googleMapsServerKey),
      geminiAiConfigured: Boolean(env.geminiApiKey),
    },
  });
}

export function verifyAuth(req: AuthenticatedRequest, res: Response): void {
  res.status(200).json({
    authenticated: true,
    user: req.user,
  });
}

export function getUserProfileContext(req: AuthenticatedRequest, res: Response): void {
  res.status(200).json({
    user: req.user,
    note: 'Private profile attributes are stored securely in Firestore /users/{uid}.',
  });
}

export function getTrafficStatus(req: AuthenticatedRequest, res: Response): void {
  const center = parseCoordParam(req.query.lat, req.query.lng);
  const snapshot = getTrafficSnapshot(center);
  res.status(200).json(snapshot);
}

export function getTrafficIncidents(req: AuthenticatedRequest, res: Response): void {
  const center = parseCoordParam(req.query.lat, req.query.lng);
  const typeFilter = sanitizeText(req.query.type, 40);
  const snapshot = getTrafficSnapshot(center);

  const incidents = typeFilter
    ? snapshot.incidents.filter(
        (inc) => inc.incidentType.toLowerCase() === typeFilter.toLowerCase()
      )
    : snapshot.incidents;

  res.status(200).json({
    incidents,
    total: incidents.length,
    source: snapshot.source,
    isDemo: snapshot.isDemo,
    lastUpdated: snapshot.lastUpdated,
  });
}

export async function calculateRoutes(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = req.body as {
    origin?: { lat?: unknown; lng?: unknown; label?: unknown };
    destination?: { lat?: unknown; lng?: unknown; label?: unknown };
    travelMode?: unknown;
    avoidTolls?: unknown;
    avoidHighways?: unknown;
  };

  if (
    !body?.origin ||
    !body?.destination ||
    !isValidCoordinate(body.origin.lat, body.origin.lng) ||
    !isValidCoordinate(body.destination.lat, body.destination.lng)
  ) {
    res.status(400).json({
      error: 'Invalid coordinates',
      message: 'Valid origin and destination { lat, lng } coordinates are required.',
    });
    return;
  }

  const travelMode = isValidTravelMode(body.travelMode) ? body.travelMode : 'DRIVING';
  const originLabel = sanitizeText(body.origin.label, 120) || 'Origin';
  const destinationLabel = sanitizeText(body.destination.label, 120) || 'Destination';

  try {
    const result = await calculateRoutesFromProvider({
      origin: { lat: body.origin.lat as number, lng: body.origin.lng as number },
      destination: {
        lat: body.destination.lat as number,
        lng: body.destination.lng as number,
      },
      originLabel,
      destinationLabel,
      travelMode,
      avoidTolls: Boolean(body.avoidTolls),
      avoidHighways: Boolean(body.avoidHighways),
    });

    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({
      error: 'Route calculation failed',
      message: err instanceof Error ? err.message : 'Unexpected routing error.',
    });
  }
}

export function getAlerts(req: AuthenticatedRequest, res: Response): void {
  const center = parseCoordParam(req.query.lat, req.query.lng);
  const category = sanitizeText(req.query.category, 40);
  let alerts = getTrafficAlerts(center);

  if (category && category.toLowerCase() !== 'all') {
    alerts = alerts.filter((a) => a.category.toLowerCase() === category.toLowerCase());
  }

  res.status(200).json({
    alerts,
    total: alerts.length,
    isDemo: true,
    source: 'Simulated Demo Alert Stream',
  });
}

export async function createAiTrafficBrief(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!env.geminiApiKey) {
    res.status(503).json({
      error: 'AI summary unavailable',
      message: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const body = req.body as {
    mode?: unknown;
    contextData?: unknown;
  };

  const mode =
    body?.mode === 'route_comparison' ? 'route_comparison' : 'traffic_summary';

  if (!body?.contextData || typeof body.contextData !== 'object') {
    res.status(400).json({
      error: 'Invalid context payload',
      message: 'Retrieved traffic or route contextData object is required.',
    });
    return;
  }

  try {
    const summary = await generateTrafficBrief({
      mode,
      contextData: body.contextData,
    });
    res.status(200).json({
      summary,
      model: 'gemini-4-hydrogen',
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      error: 'Failed to generate AI brief',
      message: err instanceof Error ? err.message : 'Unexpected Gemini API error.',
    });
  }
}
