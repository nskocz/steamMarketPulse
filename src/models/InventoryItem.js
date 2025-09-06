"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryItemModel = void 0;
const mongodb_1 = require("mongodb");
const steam_1 = require("../types/steam");
class InventoryItemModel {
    collection;
    constructor(client, dbName) {
        this.collection = client.db(dbName).collection('inventory_items');
        this.createIndexes();
    }
    async createIndexes() {
        await this.collection.createIndex({ userId: 1 });
        await this.collection.createIndex({ market_hash_name: 1 });
        await this.collection.createIndex({ addedAt: 1 });
        await this.collection.createIndex({ 'priceHistory.date': 1 });
    }
    async create(item) {
        const now = new Date();
        const newItem = {
            ...item,
            id: new mongodb_1.ObjectId().toHexString(),
            addedAt: now,
            updatedAt: now,
        };
        await this.collection.insertOne(newItem);
        return newItem;
    }
    async findByUserId(userId) {
        return this.collection.find({ userId }).toArray();
    }
    async findById(id) {
        return this.collection.findOne({ id });
    }
    async findByMarketHashName(marketHashName) {
        return this.collection.find({ market_hash_name: marketHashName }).toArray();
    }
    async updatePrice(id, newPrice) {
        const result = await this.collection.updateOne({ id }, {
            $set: {
                currentPrice: newPrice,
                updatedAt: new Date(),
            },
            $push: {
                priceHistory: {
                    date: new Date(),
                    price: newPrice,
                    source: 'steam_api',
                },
            },
        });
        return result.modifiedCount > 0;
    }
    async addPriceHistory(id, priceEntry) {
        const result = await this.collection.updateOne({ id }, {
            $push: { priceHistory: priceEntry },
            $set: { updatedAt: new Date() },
        });
        return result.modifiedCount > 0;
    }
    async setPurchaseInfo(id, purchaseDate, purchasePrice) {
        const result = await this.collection.updateOne({ id }, {
            $set: {
                purchaseDate,
                purchasePrice,
                updatedAt: new Date(),
            },
        });
        return result.modifiedCount > 0;
    }
    async delete(id) {
        const result = await this.collection.deleteOne({ id });
        return result.deletedCount > 0;
    }
    async getUserInventoryValue(userId) {
        const pipeline = [
            { $match: { userId } },
            { $group: { _id: null, totalValue: { $sum: '$currentPrice' } } },
        ];
        const result = await this.collection.aggregate(pipeline).toArray();
        return result[0]?.totalValue || 0;
    }
    async getItemsNeedingPriceUpdate(maxAgeHours = 1) {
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
exports.InventoryItemModel = InventoryItemModel;
//# sourceMappingURL=InventoryItem.js.map