"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryService = void 0;
const InventoryItem_1 = require("../models/InventoryItem");
const SteamApiService_1 = require("./SteamApiService");
const PriceTrackingService_1 = require("./PriceTrackingService");
const steam_1 = require("../types/steam");
const api_1 = require("../types/api");
class InventoryService {
    inventoryModel;
    steamApi;
    priceTracking;
    constructor(inventoryModel, steamApi, priceTracking) {
        this.inventoryModel = inventoryModel;
        this.steamApi = steamApi;
        this.priceTracking = priceTracking;
    }
    async addItemToInventory(userId, steamItem, purchaseDate, purchasePrice) {
        try {
            const currentPrice = await this.getCurrentPrice(steamItem.appid, steamItem.market_hash_name);
            const inventoryItem = await this.inventoryModel.create({
                ...steamItem,
                userId,
                purchaseDate,
                purchasePrice,
                currentPrice,
                priceHistory: currentPrice > 0 ? [{
                        date: new Date(),
                        price: currentPrice,
                        source: 'steam_api',
                    }] : [],
            });
            return {
                success: true,
                data: inventoryItem,
                message: 'Item added to inventory successfully',
            };
        }
        catch (error) {
            console.error('Error adding item to inventory:', error);
            return {
                success: false,
                error: 'Failed to add item to inventory',
            };
        }
    }
    async importSteamInventory(userId, steamId, appId = 730) {
        try {
            const steamItems = await this.steamApi.getUserInventory(steamId, appId);
            let importedCount = 0;
            for (const steamItem of steamItems) {
                if (steamItem.marketable && steamItem.market_hash_name) {
                    const existingItem = await this.inventoryModel.findByUserId(userId);
                    const alreadyExists = existingItem.some(item => item.market_hash_name === steamItem.market_hash_name);
                    if (!alreadyExists) {
                        await this.addItemToInventory(userId, steamItem);
                        importedCount++;
                        await new Promise(resolve => setTimeout(resolve, 1000));
                    }
                }
            }
            return {
                success: true,
                data: importedCount,
                message: `Successfully imported ${importedCount} items`,
            };
        }
        catch (error) {
            console.error('Error importing Steam inventory:', error);
            return {
                success: false,
                error: 'Failed to import Steam inventory',
            };
        }
    }
    async getUserInventory(userId) {
        try {
            const items = await this.inventoryModel.findByUserId(userId);
            const totalValue = await this.inventoryModel.getUserInventoryValue(userId);
            const userInventory = {
                userId,
                items,
                totalValue,
                totalItems: items.length,
                lastUpdated: new Date(),
            };
            return {
                success: true,
                data: userInventory,
            };
        }
        catch (error) {
            console.error('Error fetching user inventory:', error);
            return {
                success: false,
                error: 'Failed to fetch inventory',
            };
        }
    }
    async removeItemFromInventory(userId, itemId) {
        try {
            const item = await this.inventoryModel.findById(itemId);
            if (!item) {
                return {
                    success: false,
                    error: 'Item not found',
                };
            }
            if (item.userId !== userId) {
                return {
                    success: false,
                    error: 'Unauthorized: Item belongs to different user',
                };
            }
            const deleted = await this.inventoryModel.delete(itemId);
            return {
                success: deleted,
                data: deleted,
                message: deleted ? 'Item removed successfully' : 'Failed to remove item',
            };
        }
        catch (error) {
            console.error('Error removing item:', error);
            return {
                success: false,
                error: 'Failed to remove item',
            };
        }
    }
    async updatePurchaseInfo(userId, itemId, purchaseDate, purchasePrice) {
        try {
            const item = await this.inventoryModel.findById(itemId);
            if (!item || item.userId !== userId) {
                return {
                    success: false,
                    error: 'Item not found or unauthorized',
                };
            }
            const updated = await this.inventoryModel.setPurchaseInfo(itemId, purchaseDate, purchasePrice);
            return {
                success: updated,
                data: updated,
                message: updated ? 'Purchase info updated successfully' : 'Failed to update purchase info',
            };
        }
        catch (error) {
            console.error('Error updating purchase info:', error);
            return {
                success: false,
                error: 'Failed to update purchase info',
            };
        }
    }
    async getItemAnalytics(userId, itemId) {
        try {
            const item = await this.inventoryModel.findById(itemId);
            if (!item || item.userId !== userId) {
                return {
                    success: false,
                    error: 'Item not found or unauthorized',
                };
            }
            const priceComparison = this.priceTracking.calculatePriceComparison(item);
            const analytics = {
                item,
                priceComparison,
                priceHistory: item.priceHistory.slice(-30), // Last 30 entries
                marketTrend: this.calculateTrend(item.priceHistory),
                volatility: this.calculateVolatility(item.priceHistory),
            };
            return {
                success: true,
                data: analytics,
            };
        }
        catch (error) {
            console.error('Error generating item analytics:', error);
            return {
                success: false,
                error: 'Failed to generate analytics',
            };
        }
    }
    async searchItems(query, appId = 730) {
        try {
            const results = await this.steamApi.searchMarketItems(query, appId);
            return {
                success: true,
                data: results,
            };
        }
        catch (error) {
            console.error('Error searching items:', error);
            return {
                success: false,
                error: 'Failed to search items',
            };
        }
    }
    async getCurrentPrice(appId, marketHashName) {
        try {
            const priceData = await this.steamApi.getItemPrice(appId, marketHashName);
            if (priceData?.success && priceData.lowest_price) {
                return this.steamApi.parsePriceString(priceData.lowest_price);
            }
        }
        catch (error) {
            console.warn('Failed to get current price:', error);
        }
        return 0;
    }
    calculateTrend(priceHistory) {
        if (priceHistory.length < 2)
            return 'stable';
        const recent = priceHistory.slice(-5);
        if (recent.length < 2)
            return 'stable';
        const first = recent[0].price;
        const last = recent[recent.length - 1].price;
        const change = (last - first) / first;
        if (change > 0.05)
            return 'up';
        if (change < -0.05)
            return 'down';
        return 'stable';
    }
    calculateVolatility(priceHistory) {
        if (priceHistory.length < 2)
            return 0;
        const prices = priceHistory.slice(-30).map(p => p.price);
        const mean = prices.reduce((sum, price) => sum + price, 0) / prices.length;
        const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
        const standardDeviation = Math.sqrt(variance);
        return (standardDeviation / mean) * 100; // CV as percentage
    }
}
exports.InventoryService = InventoryService;
//# sourceMappingURL=InventoryService.js.map