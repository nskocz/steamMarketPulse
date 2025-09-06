export interface SteamItem {
    appid: number;
    market_hash_name: string;
    market_name: string;
    name: string;
    name_color?: string;
    type: string;
    icon_url: string;
    icon_url_large?: string;
    classid: string;
    instanceid: string;
    commodity: boolean;
    tradable: boolean;
    marketable: boolean;
}
export interface SteamPriceData {
    success: boolean;
    lowest_price?: string;
    volume?: string;
    median_price?: string;
}
export interface InventoryItem extends SteamItem {
    id: string;
    userId: string;
    purchaseDate?: Date;
    purchasePrice?: number;
    currentPrice?: number;
    priceHistory: PriceHistoryEntry[];
    addedAt: Date;
    updatedAt: Date;
}
export interface PriceHistoryEntry {
    date: Date;
    price: number;
    volume?: number;
    source: 'steam_api' | 'manual';
}
export interface PriceComparison {
    currentPrice: number;
    weekAgoPrice?: number;
    monthAgoPrice?: number;
    purchasePrice?: number;
    weekChange?: {
        amount: number;
        percentage: number;
    };
    monthChange?: {
        amount: number;
        percentage: number;
    };
    totalChange?: {
        amount: number;
        percentage: number;
    };
}
export interface UserInventory {
    userId: string;
    items: InventoryItem[];
    totalValue: number;
    totalItems: number;
    lastUpdated: Date;
}
//# sourceMappingURL=steam.d.ts.map