import { ObjectId, Collection, MongoClient } from 'mongodb';
import { InventoryItem, PriceHistoryEntry } from '../types/steam.js';

export class InventoryItemModel {
  private collection: Collection<InventoryItem>;

  constructor(client: MongoClient, dbName: string) {
    this.collection = client.db(dbName).collection<InventoryItem>('inventory_items');
    this.createIndexes();
  }

  private async createIndexes() {
    await this.collection.createIndex({ userId: 1 });
    await this.collection.createIndex({ market_hash_name: 1 });
    await this.collection.createIndex({ addedAt: 1 });
    await this.collection.createIndex({ 'priceHistory.date': 1 });
  }

  async create(item: Omit<InventoryItem, 'id' | 'addedAt' | 'updatedAt'>): Promise<InventoryItem> {
    const now = new Date();
    const newItem: InventoryItem = {
      ...item,
      id: new ObjectId().toHexString(),
      addedAt: now,
      updatedAt: now,
    };

    await this.collection.insertOne(newItem);
    return newItem;
  }

  async findByUserId(userId: string): Promise<InventoryItem[]> {
    return this.collection.find({ userId }).toArray();
  }

  async findById(id: string): Promise<InventoryItem | null> {
    return this.collection.findOne({ id });
  }

  async findByMarketHashName(marketHashName: string): Promise<InventoryItem[]> {
    return this.collection.find({ market_hash_name: marketHashName }).toArray();
  }

  async updatePrice(id: string, newPrice: number): Promise<boolean> {
    const result = await this.collection.updateOne(
      { id },
      {
        $set: {
          currentPrice: newPrice,
          updatedAt: new Date(),
        },
        $push: {
          priceHistory: {
            date: new Date(),
            price: newPrice,
            source: 'steam_api',
          } as PriceHistoryEntry,
        },
      }
    );
    return result.modifiedCount > 0;
  }

  async addPriceHistory(id: string, priceEntry: PriceHistoryEntry): Promise<boolean> {
    const result = await this.collection.updateOne(
      { id },
      {
        $push: { priceHistory: priceEntry },
        $set: { updatedAt: new Date() },
      }
    );
    return result.modifiedCount > 0;
  }

  async setPurchaseInfo(id: string, purchaseDate: Date, purchasePrice: number): Promise<boolean> {
    const result = await this.collection.updateOne(
      { id },
      {
        $set: {
          purchaseDate,
          purchasePrice,
          updatedAt: new Date(),
        },
      }
    );
    return result.modifiedCount > 0;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.collection.deleteOne({ id });
    return result.deletedCount > 0;
  }

  async getUserInventoryValue(userId: string): Promise<number> {
    const pipeline = [
      { $match: { userId } },
      { $group: { _id: null, totalValue: { $sum: '$currentPrice' } } },
    ];
    const result = await this.collection.aggregate(pipeline).toArray();
    return result[0]?.totalValue || 0;
  }

  async getItemsNeedingPriceUpdate(maxAgeHours: number = 1): Promise<InventoryItem[]> {
    const cutoffTime = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000);
    return this.collection
      .find({
        $or: [
          { updatedAt: { $lt: cutoffTime } },
          { currentPrice: { $exists: false } },
        ],
      })
      .toArray();
  }
}