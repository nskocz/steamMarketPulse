"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createInventoryRoutes = createInventoryRoutes;
const express_1 = require("express");
const InventoryController_1 = require("../controllers/InventoryController");
function createInventoryRoutes(inventoryController) {
    const router = (0, express_1.Router)();
    // Get user inventory
    router.get('/users/:userId/inventory', (req, res) => inventoryController.getInventory(req, res));
    // Add item to inventory
    router.post('/users/:userId/inventory/items', (req, res) => inventoryController.addItem(req, res));
    // Remove item from inventory
    router.delete('/users/:userId/inventory/items/:itemId', (req, res) => inventoryController.removeItem(req, res));
    // Update purchase info for item
    router.put('/users/:userId/inventory/items/:itemId/purchase', (req, res) => inventoryController.updatePurchaseInfo(req, res));
    // Import Steam inventory
    router.post('/users/:userId/inventory/import', (req, res) => inventoryController.importSteamInventory(req, res));
    // Get item analytics
    router.get('/users/:userId/inventory/items/:itemId/analytics', (req, res) => inventoryController.getItemAnalytics(req, res));
    // Search Steam market items
    router.get('/items/search', (req, res) => inventoryController.searchItems(req, res));
    return router;
}
//# sourceMappingURL=inventory.js.map