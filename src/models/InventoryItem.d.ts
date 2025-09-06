import { MongoClient } from 'mongodb';
import { InventoryItem, PriceHistoryEntry } from '../types/steam';
export declare class InventoryItemModel {
    private collection;
    constructor(client: MongoClient, dbName: string);
    private createIndexes;
    create(item: Omit<InventoryItem, 'id' | 'addedAt' | 'updatedAt'>): Promise<InventoryItem>;
    findByUserId(userId: string): Promise<InventoryItem[]>;
    findById(id: string): Promise<InventoryItem | null>;
    findByMarketHashName(marketHashName: string): Promise<InventoryItem[]>;
    updatePrice(id: string, newPrice: number): Promise<boolean>;
    addPriceHistory(id: string, priceEntry: PriceHistoryEntry): Promise<boolean>;
    setPurchaseInfo(id: string, purchaseDate: Date, purchasePrice: number): Promise<boolean>;
    delete(id: string): Promise<boolean>;
    getUserInventoryValue(userId: string): Promise<number>;
    getItemsNeedingPriceUpdate(maxAgeHours?: number): Promise<InventoryItem[]>;
}
//# sourceMappingURL=InventoryItem.d.ts.map