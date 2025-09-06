import { Request, Response } from 'express';
import { InventoryService } from '../services/InventoryService';
export declare class InventoryController {
    private inventoryService;
    constructor(inventoryService: InventoryService);
    getInventory(req: Request, res: Response): Promise<void>;
    addItem(req: Request, res: Response): Promise<void>;
    removeItem(req: Request, res: Response): Promise<void>;
    updatePurchaseInfo(req: Request, res: Response): Promise<void>;
    importSteamInventory(req: Request, res: Response): Promise<void>;
    getItemAnalytics(req: Request, res: Response): Promise<void>;
    searchItems(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=InventoryController.d.ts.map