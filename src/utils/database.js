"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseConnection = void 0;
const mongodb_1 = require("mongodb");
const api_1 = require("../types/api");
class DatabaseConnection {
    client;
    db;
    constructor(config) {
        this.client = new mongodb_1.MongoClient(config.connectionString);
    }
    async connect() {
        try {
            await this.client.connect();
            this.db = this.client.db();
            console.log('Connected to MongoDB successfully');
        }
        catch (error) {
            console.error('Failed to connect to MongoDB:', error);
            throw error;
        }
    }
    async disconnect() {
        try {
            await this.client.close();
            console.log('Disconnected from MongoDB');
        }
        catch (error) {
            console.error('Error disconnecting from MongoDB:', error);
        }
    }
    getClient() {
        if (!this.client) {
            throw new Error('Database not connected');
        }
        return this.client;
    }
    getDb() {
        if (!this.db) {
            throw new Error('Database not connected');
        }
        return this.db;
    }
    async healthCheck() {
        try {
            await this.client.db().admin().ping();
            return true;
        }
        catch (error) {
            console.error('Database health check failed:', error);
            return false;
        }
    }
}
exports.DatabaseConnection = DatabaseConnection;
//# sourceMappingURL=database.js.map