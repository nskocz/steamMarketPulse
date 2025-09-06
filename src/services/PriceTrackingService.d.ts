import { InventoryItemModel } from '../models/InventoryItem';
import { SteamApiService } from './SteamApiService';
import { PriceComparison, InventoryItem } from '../types/steam';
export declare class PriceTrackingService {
    private inventoryModel;
    private steamApi;
    private priceUpdateJob?;
    constructor(inventoryModel: InventoryItemModel, steamApi: SteamApiService);
    startPriceTracking(cronPattern?: string): void;
    stopPriceTracking(): void;
    updateAllPrices(): Promise<void>;
    updateItemPrice(item: InventoryItem): Promise<boolean>;
    calculatePriceComparison(item: InventoryItem): PriceComparison;
    private findClosestPrice;
    addManualPriceEntry(itemId: string, price: number, date?: Date): Promise<boolean>;
    getPriceAnalytics(userId: string): Promise<any>;
}
//# sourceMappingURL=PriceTrackingService.d.ts.map