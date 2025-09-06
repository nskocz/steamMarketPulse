import { InventoryItemModel } from '../models/InventoryItem';
import { SteamApiService } from './SteamApiService';
import { PriceTrackingService } from './PriceTrackingService';
import { InventoryItem, UserInventory, SteamItem } from '../types/steam';
import { ApiResponse } from '../types/api';
export declare class InventoryService {
    private inventoryModel;
    private steamApi;
    private priceTracking;
    constructor(inventoryModel: InventoryItemModel, steamApi: SteamApiService, priceTracking: PriceTrackingService);
    addItemToInventory(userId: string, steamItem: SteamItem, purchaseDate?: Date, purchasePrice?: number): Promise<ApiResponse<InventoryItem>>;
    importSteamInventory(userId: string, steamId: string, appId?: number): Promise<ApiResponse<number>>;
    getUserInventory(userId: string): Promise<ApiResponse<UserInventory>>;
    removeItemFromInventory(userId: string, itemId: string): Promise<ApiResponse<boolean>>;
    updatePurchaseInfo(userId: string, itemId: string, purchaseDate: Date, purchasePrice: number): Promise<ApiResponse<boolean>>;
    getItemAnalytics(userId: string, itemId: string): Promise<ApiResponse<any>>;
    searchItems(query: string, appId?: number): Promise<ApiResponse<any[]>>;
    private getCurrentPrice;
    private calculateTrend;
    private calculateVolatility;
}
//# sourceMappingURL=InventoryService.d.ts.map