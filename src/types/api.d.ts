export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    hasNext: boolean;
    hasPrevious: boolean;
}
export interface SteamApiConfig {
    steamApiKey?: string;
    rateLimitMs: number;
    retryAttempts: number;
    cacheTtlMs: number;
}
export interface DatabaseConfig {
    connectionString: string;
    databaseName: string;
}
export interface AppConfig {
    port: number;
    steam: SteamApiConfig;
    database: DatabaseConfig;
    cors: {
        origin: string[];
    };
}
//# sourceMappingURL=api.d.ts.map