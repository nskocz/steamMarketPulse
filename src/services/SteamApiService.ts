import axios, { AxiosInstance } from 'axios';
import { SteamItem, SteamPriceData } from '../types/steam.js';
import { SteamApiConfig } from '../types/api.js';

export class SteamApiService {
  private client: AxiosInstance;
  private config: SteamApiConfig;
  private rateLimitQueue: Map<string, number> = new Map();

  constructor(config: SteamApiConfig) {
    this.config = config;
    this.client = axios.create({
      timeout: 10000,
      headers: {
        'User-Agent': 'SteamMarketPulse/1.0.0',
      },
    });
  }

  private async enforceRateLimit(endpoint: string): Promise<void> {
    const now = Date.now();
    const lastCall = this.rateLimitQueue.get(endpoint) || 0;
    const timeSinceLastCall = now - lastCall;
    
    if (timeSinceLastCall < this.config.rateLimitMs) {
      const waitTime = this.config.rateLimitMs - timeSinceLastCall;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.rateLimitQueue.set(endpoint, Date.now());
  }

  async getItemPrice(appId: number, marketHashName: string): Promise<SteamPriceData | null> {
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
    } catch (error) {
      console.error(`Error fetching price for ${marketHashName}:`, error);
      return null;
    }
  }

  async getUserInventory(steamId: string, appId: number = 730): Promise<SteamItem[]> {
    await this.enforceRateLimit('inventory');
    
    try {
      const url = `https://steamcommunity.com/inventory/${steamId}/${appId}/2`;
      const response = await this.client.get(url);

      if (response.data.success && response.data.descriptions) {
        return response.data.descriptions.map((item: any) => ({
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
    } catch (error) {
      console.error(`Error fetching inventory for ${steamId}:`, error);
      return [];
    }
  }

  async getItemHistory(appId: number, marketHashName: string): Promise<any[]> {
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
    } catch (error) {
      console.error(`Error fetching history for ${marketHashName}:`, error);
      return [];
    }
  }

  parsePriceString(priceString: string): number {
    if (!priceString) return 0;
    
    const cleanPrice = priceString.replace(/[^0-9.]/g, '');
    return parseFloat(cleanPrice) || 0;
  }

  async searchMarketItems(query: string, appId: number = 730): Promise<any[]> {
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
    } catch (error) {
      console.error(`Error searching for items with query "${query}":`, error);
      return [];
    }
  }
}