import { SteamItem, SteamPriceData } from '../types/steam';
import { SteamApiConfig } from '../types/api';
export declare class SteamApiService {
    private client;
    private config;
    private rateLimitQueue;
    constructor(config: SteamApiConfig);
    private enforceRateLimit;
    getItemPrice(appId: number, marketHashName: string): Promise<SteamPriceData | null>;
    getUserInventory(steamId: string, appId?: number): Promise<SteamItem[]>;
    getItemHistory(appId: number, marketHashName: string): Promise<any[]>;
    parsePriceString(priceString: string): number;
    searchMarketItems(query: string, appId?: number): Promise<any[]>;
}
//# sourceMappingURL=SteamApiService.d.ts.map