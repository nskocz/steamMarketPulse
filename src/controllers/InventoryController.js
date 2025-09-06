"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryController = void 0;
const express_1 = require("express");
const InventoryService_1 = require("../services/InventoryService");
class InventoryController {
    inventoryService;
    constructor(inventoryService) {
        this.inventoryService = inventoryService;
    }
    async getInventory(req, res) {
        try {
            const userId = req.params.userId;
            const result = await this.inventoryService.getUserInventory(userId);
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
    async addItem(req, res) {
        try {
            const userId = req.params.userId;
            const { steamItem, purchaseDate, purchasePrice } = req.body;
            const parsedPurchaseDate = purchaseDate ? new Date(purchaseDate) : undefined;
            const result = await this.inventoryService.addItemToInventory(userId, steamItem, parsedPurchaseDate, purchasePrice);
            if (result.success) {
                res.status(201).json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
    async removeItem(req, res) {
        try {
            const userId = req.params.userId;
            const itemId = req.params.itemId;
            const result = await this.inventoryService.removeItemFromInventory(userId, itemId);
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
    async updatePurchaseInfo(req, res) {
        try {
            const userId = req.params.userId;
            const itemId = req.params.itemId;
            const { purchaseDate, purchasePrice } = req.body;
            if (!purchaseDate || !purchasePrice) {
                res.status(400).json({
                    success: false,
                    error: 'Purchase date and price are required',
                });
                return;
            }
            const result = await this.inventoryService.updatePurchaseInfo(userId, itemId, new Date(purchaseDate), purchasePrice);
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
    async importSteamInventory(req, res) {
        try {
            const userId = req.params.userId;
            const { steamId, appId = 730 } = req.body;
            if (!steamId) {
                res.status(400).json({
                    success: false,
                    error: 'Steam ID is required',
                });
                return;
            }
            const result = await this.inventoryService.importSteamInventory(userId, steamId, appId);
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
    async getItemAnalytics(req, res) {
        try {
            const userId = req.params.userId;
            const itemId = req.params.itemId;
            const result = await this.inventoryService.getItemAnalytics(userId, itemId);
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
    async searchItems(req, res) {
        try {
            const { query, appId = 730 } = req.query;
            if (!query || typeof query !== 'string') {
                res.status(400).json({
                    success: false,
                    error: 'Search query is required',
                });
                return;
            }
            const result = await this.inventoryService.searchItems(query, Number(appId));
            if (result.success) {
                res.json(result);
            }
            else {
                res.status(400).json(result);
            }
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
}
exports.InventoryController = InventoryController;
//# sourceMappingURL=InventoryController.js.map