"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAnalyticsRoutes = createAnalyticsRoutes;
const express_1 = require("express");
const AnalyticsController_1 = require("../controllers/AnalyticsController");
function createAnalyticsRoutes(analyticsController) {
    const router = (0, express_1.Router)();
    // Get user analytics
    router.get('/users/:userId/analytics', (req, res) => analyticsController.getUserAnalytics(req, res));
    // Add manual price entry
    router.post('/items/:itemId/prices', (req, res) => analyticsController.addManualPrice(req, res));
    // Trigger manual price update
    router.post('/prices/update', (req, res) => analyticsController.triggerPriceUpdate(req, res));
    return router;
}
//# sourceMappingURL=analytics.js.map