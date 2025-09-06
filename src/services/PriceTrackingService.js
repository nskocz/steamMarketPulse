"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceTrackingService = void 0;
const cron_1 = require("cron");
const InventoryItem_1 = require("../models/InventoryItem");
const SteamApiService_1 = require("./SteamApiService");
const steam_1 = require("../types/steam");
class PriceTrackingService {
    inventoryModel;
    steamApi;
    priceUpdateJob;
    constructor(inventoryModel, steamApi) {
        this.inventoryModel = inventoryModel;
        this.steamApi = steamApi;
    }
    startPriceTracking(cronPattern = '0 */2 * * *') {
        this.priceUpdateJob = new cron_1.CronJob(cronPattern, () => this.updateAllPrices(), null, true, 'UTC');
        console.log('Price tracking service started');
    }
    stopPriceTracking() {
        if (this.priceUpdateJob) {
            this.priceUpdateJob.stop();
            console.log('Price tracking service stopped');
        }
    }
    async updateAllPrices() {
        console.log('Starting price update job...');
        try {
            const itemsToUpdate = await this.inventoryModel.getItemsNeedingPriceUpdate(2);
            console.log(`Found ${itemsToUpdate.length} items to update`);
            for (const item of itemsToUpdate) {
                await this.updateItemPrice(item);
                await new Promise(resolve => setTimeout(resolve, 1500));
            }
            console.log('Price update job completed');
        }
        catch (error) {
            console.error('Error during price update:', error);
        }
    }
    async updateItemPrice(item) {
        try {
            const priceData = await this.steamApi.getItemPrice(item.appid, item.market_hash_name);
            if (!priceData || !priceData.success) {
                console.warn(`Failed to get price for ${item.market_hash_name}`);
                return false;
            }
            const newPrice = this.steamApi.parsePriceString(priceData.lowest_price || '0');
            if (newPrice > 0) {
                await this.inventoryModel.updatePrice(item.id, newPrice);
                console.log(`Updated price for ${item.market_hash_name}: $${newPrice}`);
                return true;
            }
            return false;
        }
        catch (error) {
            console.error(`Error updating price for ${item.market_hash_name}:`, error);
            return false;
        }
    }
    calculatePriceComparison(item) {
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const currentPrice = item.currentPrice || 0;
        const purchasePrice = item.purchasePrice;
        const weekAgoPrice = this.findClosestPrice(item.priceHistory, weekAgo);
        const monthAgoPrice = this.findClosestPrice(item.priceHistory, monthAgo);
        const comparison = {
            currentPrice,
            weekAgoPrice,
            monthAgoPrice,
            purchasePrice,
        };
        if (weekAgoPrice) {
            const weekChange = currentPrice - weekAgoPrice;
            comparison.weekChange = {
                amount: weekChange,
                percentage: (weekChange / weekAgoPrice) * 100,
            };
        }
        if (monthAgoPrice) {
            const monthChange = currentPrice - monthAgoPrice;
            comparison.monthChange = {
                amount: monthChange,
                percentage: (monthChange / monthAgoPrice) * 100,
            };
        }
        if (purchasePrice) {
            const totalChange = currentPrice - purchasePrice;
            comparison.totalChange = {
                amount: totalChange,
                percentage: (totalChange / purchasePrice) * 100,
            };
        }
        return comparison;
    }
    findClosestPrice(priceHistory, targetDate) {
        if (!priceHistory || priceHistory.length === 0)
            return undefined;
        let closest = priceHistory[0];
        let minTimeDiff = Math.abs(closest.date.getTime() - targetDate.getTime());
        for (const entry of priceHistory) {
            const timeDiff = Math.abs(entry.date.getTime() - targetDate.getTime());
            if (timeDiff < minTimeDiff) {
                minTimeDiff = timeDiff;
                closest = entry;
            }
        }
        const maxAllowedDiff = 3 * 24 * 60 * 60 * 1000;
        if (minTimeDiff <= maxAllowedDiff) {
            return closest.price;
        }
        return undefined;
    }
    async addManualPriceEntry(itemId, price, date) {
        const priceEntry = {
            date: date || new Date(),
            price,
            source: 'manual',
        };
        return this.inventoryModel.addPriceHistory(itemId, priceEntry);
    }
    async getPriceAnalytics(userId) {
        const userItems = await this.inventoryModel.findByUserId(userId);
        const analytics = {
            totalItems: userItems.length,
            totalValue: 0,
            totalInvestment: 0,
            totalGainLoss: 0,
            topGainers: [],
            topLosers: [],
            priceDistribution: {
                under1: 0,
                under10: 0,
                under50: 0,
                under100: 0,
                over100: 0,
            },
        };
        const itemAnalytics = userItems.map(item => {
            const comparison = this.calculatePriceComparison(item);
            analytics.totalValue += comparison.currentPrice;
            if (item.purchasePrice) {
                analytics.totalInvestment += item.purchasePrice;
                analytics.totalGainLoss += comparison.totalChange?.amount || 0;
            }
            if (comparison.currentPrice < 1)
                analytics.priceDistribution.under1++;
            else if (comparison.currentPrice < 10)
                analytics.priceDistribution.under10++;
            else if (comparison.currentPrice < 50)
                analytics.priceDistribution.under50++;
            else if (comparison.currentPrice < 100)
                analytics.priceDistribution.under100++;
            else
                analytics.priceDistribution.over100++;
            return {
                item,
                comparison,
                gainLossAmount: comparison.totalChange?.amount || 0,
                gainLossPercentage: comparison.totalChange?.percentage || 0,
            };
        });
        analytics.topGainers = itemAnalytics
            .filter(ia => ia.gainLossAmount > 0)
            .sort((a, b) => b.gainLossPercentage - a.gainLossPercentage)
            .slice(0, 10);
        analytics.topLosers = itemAnalytics
            .filter(ia => ia.gainLossAmount < 0)
            .sort((a, b) => a.gainLossPercentage - b.gainLossPercentage)
            .slice(0, 10);
        return analytics;
    }
}
exports.PriceTrackingService = PriceTrackingService;
//# sourceMappingURL=PriceTrackingService.js.map