import { config } from 'dotenv';
import { AppConfig } from '../types/api.js';

config();

export const appConfig: AppConfig = {
  port: parseInt(process.env.PORT || '3000'),
  steam: {
    steamApiKey: process.env.STEAM_API_KEY,
    rateLimitMs: parseInt(process.env.STEAM_RATE_LIMIT_MS || '1500'),
    retryAttempts: parseInt(process.env.STEAM_RETRY_ATTEMPTS || '3'),
    cacheTtlMs: parseInt(process.env.STEAM_CACHE_TTL_MS || '300000'), // 5 minutes
  },
  database: {
    connectionString: process.env.MONGODB_URI || 'mongodb://localhost:27017',
    databaseName: process.env.DB_NAME || 'steammarketpulse',
  },
  cors: {
    origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  },
};

export function validateConfig(): void {
  if (!appConfig.database.connectionString) {
    throw new Error('MONGODB_URI environment variable is required');
  }
  
  // Steam API key is optional but recommended for better rate limits
  if (!appConfig.steam.steamApiKey) {
    console.warn('STEAM_API_KEY not provided - using public endpoints with stricter rate limits');
  }
}