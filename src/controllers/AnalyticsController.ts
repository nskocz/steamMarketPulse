import { Request, Response } from 'express';
import { PriceTrackingService } from '../services/PriceTrackingService.js';

export class AnalyticsController {
  private priceTrackingService: PriceTrackingService;

  constructor(priceTrackingService: PriceTrackingService) {
    this.priceTrackingService = priceTrackingService;
  }

  async getUserAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.params.userId;
      if (!userId) {
        res.status(400).json({ success: false, error: 'User ID is required' });
        return;
      }
      const analytics = await this.priceTrackingService.getPriceAnalytics(userId);
      
      res.json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      console.error('Error fetching user analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch analytics',
      });
    }
  }

  async addManualPrice(req: Request, res: Response): Promise<void> {
    try {
      const { itemId } = req.params;
      if (!itemId) {
        res.status(400).json({ success: false, error: 'Item ID is required' });
        return;
      }
      const { price, date } = req.body;
      
      if (!price || price <= 0) {
        res.status(400).json({
          success: false,
          error: 'Valid price is required',
        });
        return;
      }
      
      const priceDate = date ? new Date(date) : new Date();
      const success = await this.priceTrackingService.addManualPriceEntry(itemId, price, priceDate);
      
      res.json({
        success,
        message: success ? 'Price entry added successfully' : 'Failed to add price entry',
      });
    } catch (error) {
      console.error('Error adding manual price entry:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to add price entry',
      });
    }
  }

  async triggerPriceUpdate(req: Request, res: Response): Promise<void> {
    try {
      // Trigger manual price update
      this.priceTrackingService.updateAllPrices().catch(console.error);
      
      res.json({
        success: true,
        message: 'Price update triggered successfully',
      });
    } catch (error) {
      console.error('Error triggering price update:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to trigger price update',
      });
    }
  }
}