import { Router } from 'express';
import { AnalyticsController } from '../controllers/AnalyticsController.js';

export function createAnalyticsRoutes(analyticsController: AnalyticsController): Router {
  const router = Router();

  // Get user analytics
  router.get('/users/:userId/analytics', (req, res) => 
    analyticsController.getUserAnalytics(req, res)
  );

  // Add manual price entry
  router.post('/items/:itemId/prices', (req, res) => 
    analyticsController.addManualPrice(req, res)
  );

  // Trigger manual price update
  router.post('/prices/update', (req, res) => 
    analyticsController.triggerPriceUpdate(req, res)
  );

  return router;
}