import { InventoryItemModel } from '../models/InventoryItem.js';
import { SteamApiService } from './SteamApiService.js';
import { PriceTrackingService } from './PriceTrackingService.js';
import { InventoryItem, UserInventory, SteamItem } from '../types/steam.js';
import { ApiResponse } from '../types/api.js';

export class InventoryService {
  private inventoryModel: InventoryItemModel;
  private steamApi: SteamApiService;
  private priceTracking: PriceTrackingService;

  constructor(
    inventoryModel: InventoryItemModel,
    steamApi: SteamApiService,
    priceTracking: PriceTrackingService
  ) {
    this.inventoryModel = inventoryModel;
    this.steamApi = steamApi;
    this.priceTracking = priceTracking;
  }

  async addItemToInventory(
    userId: string,
    steamItem: SteamItem,
    purchaseDate?: Date,
    purchasePrice?: number
  ): Promise<ApiResponse<InventoryItem>> {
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
          source: 'steam_api' as const,
        }] : [],
      });

      return {
        success: true,
        data: inventoryItem,
        message: 'Item added to inventory successfully',
      };
    } catch (error) {
      console.error('Error adding item to inventory:', error);
      return {
        success: false,
        error: 'Failed to add item to inventory',
      };
    }
  }

  async importSteamInventory(userId: string, steamId: string, appId: number = 730): Promise<ApiResponse<number>> {
    try {
      const steamItems = await this.steamApi.getUserInventory(steamId, appId);
      let importedCount = 0;

      for (const steamItem of steamItems) {
        if (steamItem.marketable && steamItem.market_hash_name) {
          const existingItem = await this.inventoryModel.findByUserId(userId);
          const alreadyExists = existingItem.some(
            item => item.market_hash_name === steamItem.market_hash_name
          );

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
    } catch (error) {
      console.error('Error importing Steam inventory:', error);
      return {
        success: false,
        error: 'Failed to import Steam inventory',
      };
    }
  }

  async getUserInventory(userId: string): Promise<ApiResponse<UserInventory>> {
    try {
      const items = await this.inventoryModel.findByUserId(userId);
      const totalValue = await this.inventoryModel.getUserInventoryValue(userId);

      const userInventory: UserInventory = {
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
    } catch (error) {
      console.error('Error fetching user inventory:', error);
      return {
        success: false,
        error: 'Failed to fetch inventory',
      };
    }
  }

  async removeItemFromInventory(userId: string, itemId: string): Promise<ApiResponse<boolean>> {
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
    } catch (error) {
      console.error('Error removing item:', error);
      return {
        success: false,
        error: 'Failed to remove item',
      };
    }
  }

  async updatePurchaseInfo(
    userId: string,
    itemId: string,
    purchaseDate: Date,
    purchasePrice: number
  ): Promise<ApiResponse<boolean>> {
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
    } catch (error) {
      console.error('Error updating purchase info:', error);
      return {
        success: false,
        error: 'Failed to update purchase info',
      };
    }
  }

  async getItemAnalytics(userId: string, itemId: string): Promise<ApiResponse<any>> {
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
    } catch (error) {
      console.error('Error generating item analytics:', error);
      return {
        success: false,
        error: 'Failed to generate analytics',
      };
    }
  }

  async searchItems(query: string, appId: number = 730): Promise<ApiResponse<any[]>> {
    try {
      const results = await this.steamApi.searchMarketItems(query, appId);
      return {
        success: true,
        data: results,
      };
    } catch (error) {
      console.error('Error searching items:', error);
      return {
        success: false,
        error: 'Failed to search items',
      };
    }
  }

  private async getCurrentPrice(appId: number, marketHashName: string): Promise<number> {
    try {
      const priceData = await this.steamApi.getItemPrice(appId, marketHashName);
      if (priceData?.success && priceData.lowest_price) {
        return this.steamApi.parsePriceString(priceData.lowest_price);
      }
    } catch (error) {
      console.warn('Failed to get current price:', error);
    }
    return 0;
  }

  private calculateTrend(priceHistory: any[]): 'up' | 'down' | 'stable' {
    if (priceHistory.length < 2) return 'stable';
    
    const recent = priceHistory.slice(-5);
    if (recent.length < 2) return 'stable';
    
    const first = recent[0].price;
    const last = recent[recent.length - 1].price;
    const change = (last - first) / first;
    
    if (change > 0.05) return 'up';
    if (change < -0.05) return 'down';
    return 'stable';
  }

  private calculateVolatility(priceHistory: any[]): number {
    if (priceHistory.length < 2) return 0;
    
    const prices = priceHistory.slice(-30).map(p => p.price);
    const mean = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    
    const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
    const standardDeviation = Math.sqrt(variance);
    
    return (standardDeviation / mean) * 100; // CV as percentage
  }
}