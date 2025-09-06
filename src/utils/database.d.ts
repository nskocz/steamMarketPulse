import { MongoClient, Db } from 'mongodb';
import { DatabaseConfig } from '../types/api';
export declare class DatabaseConnection {
    private client;
    private db;
    constructor(config: DatabaseConfig);
    connect(): Promise<void>;
    disconnect(): Promise<void>;
    getClient(): MongoClient;
    getDb(): Db;
    healthCheck(): Promise<boolean>;
}
//# sourceMappingURL=database.d.ts.map