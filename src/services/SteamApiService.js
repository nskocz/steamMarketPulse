"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SteamApiService = void 0;
const axios_1 = __importStar(require("axios"));
const steam_1 = require("../types/steam");
const api_1 = require("../types/api");
class SteamApiService {
    client;
    config;
    rateLimitQueue = new Map();
    constructor(config) {
        this.config = config;
        this.client = axios_1.default.create({
            timeout: 10000,
            headers: {
                'User-Agent': 'SteamMarketPulse/1.0.0',
            },
        });
    }
    async enforceRateLimit(endpoint) {
        const now = Date.now();
        const lastCall = this.rateLimitQueue.get(endpoint) || 0;
        const timeSinceLastCall = now - lastCall;
        if (timeSinceLastCall < this.config.rateLimitMs) {
            const waitTime = this.config.rateLimitMs - timeSinceLastCall;
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }
        this.rateLimitQueue.set(endpoint, Date.now());
    }
    async getItemPrice(appId, marketHashName) {
        await this.enforceRateLimit('price');
        try {
            const url = `https://steamcommunity.com/market/priceoverview/`;
            const response = await this.client.get(url, {
                params: {
                    appid: appId,
                    currency: 1, // USD
                    market_hash_name: marketHashName,
                },
            });
            if (response.data.success) {
                return {
                    success: true,
                    lowest_price: response.data.lowest_price,
                    volume: response.data.volume,
                    median_price: response.data.median_price,
                };
            }
            return { success: false };
        }
        catch (error) {
            console.error(`Error fetching price for ${marketHashName}:`, error);
            return null;
        }
    }
    async getUserInventory(steamId, appId = 730) {
        await this.enforceRateLimit('inventory');
        try {
            const url = `https://steamcommunity.com/inventory/${steamId}/${appId}/2`;
            const response = await this.client.get(url);
            if (response.data.success && response.data.descriptions) {
                return response.data.descriptions.map((item) => ({
                    appid: appId,
                    market_hash_name: item.market_hash_name || '',
                    market_name: item.market_name || '',
                    name: item.name || '',
                    name_color: item.name_color,
                    type: item.type || '',
                    icon_url: item.icon_url || '',
                    icon_url_large: item.icon_url_large,
                    classid: item.classid,
                    instanceid: item.instanceid,
                    commodity: item.commodity === 1,
                    tradable: item.tradable === 1,
                    marketable: item.marketable === 1,
                }));
            }
            return [];
        }
        catch (error) {
            console.error(`Error fetching inventory for ${steamId}:`, error);
            return [];
        }
    }
    async getItemHistory(appId, marketHashName) {
        await this.enforceRateLimit('history');
        try {
            const url = `https://steamcommunity.com/market/listings/${appId}/${encodeURIComponent(marketHashName)}/render/`;
            const response = await this.client.get(url, {
                params: {
                    start: 0,
                    count: 100,
                    currency: 1,
                    language: 'english',
                },
            });
            if (response.data.success && response.data.listinginfo) {
                return Object.values(response.data.listinginfo);
            }
            return [];
        }
        catch (error) {
            console.error(`Error fetching history for ${marketHashName}:`, error);
            return [];
        }
    }
    parsePriceString(priceString) {
        if (!priceString)
            return 0;
        const cleanPrice = priceString.replace(/[^0-9.]/g, '');
        return parseFloat(cleanPrice) || 0;
    }
    async searchMarketItems(query, appId = 730) {
        await this.enforceRateLimit('search');
        try {
            const url = `https://steamcommunity.com/market/search/render/`;
            const response = await this.client.get(url, {
                params: {
                    query,
                    start: 0,
                    count: 50,
                    search_descriptions: 0,
                    sort_column: 'popular',
                    sort_dir: 'desc',
                    appid: appId,
                },
            });
            if (response.data.success && response.data.results) {
                return response.data.results;
            }
            return [];
        }
        catch (error) {
            console.error(`Error searching for items with query "${query}":`, error);
            return [];
        }
    }
}
exports.SteamApiService = SteamApiService;
//# sourceMappingURL=SteamApiService.js.map