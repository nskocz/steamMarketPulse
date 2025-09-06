import { Request, Response } from 'express';
import { PriceTrackingService } from '../services/PriceTrackingService';
export declare class AnalyticsController {
    private priceTrackingService;
    constructor(priceTrackingService: PriceTrackingService);
    getUserAnalytics(req: Request, res: Response): Promise<void>;
    addManualPrice(req: Request, res: Response): Promise<void>;
    triggerPriceUpdate(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=AnalyticsController.d.ts.map