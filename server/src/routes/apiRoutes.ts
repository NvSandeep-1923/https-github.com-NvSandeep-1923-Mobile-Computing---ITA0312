import { Router } from 'express';
import {
  calculateRoutes,
  createAiTrafficBrief,
  getAlerts,
  getHealth,
  getTrafficIncidents,
  getTrafficStatus,
  getUserProfileContext,
  verifyAuth,
} from '../controllers/apiController.ts';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.ts';

export const apiRouter = Router();

apiRouter.get('/health', getHealth);
apiRouter.post('/auth/verify', requireAuth, verifyAuth);
apiRouter.get('/user/profile', requireAuth, getUserProfileContext);

apiRouter.get('/traffic/status', optionalAuth, getTrafficStatus);
apiRouter.get('/traffic/incidents', optionalAuth, getTrafficIncidents);
apiRouter.post('/routes/calculate', optionalAuth, calculateRoutes);
apiRouter.get('/alerts', optionalAuth, getAlerts);
apiRouter.post('/ai/traffic-brief', requireAuth, createAiTrafficBrief);
