"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const config_1 = require("./utils/config");
const database_1 = require("./utils/database");
const InventoryItem_1 = require("./models/InventoryItem");
const SteamApiService_1 = require("./services/SteamApiService");
const PriceTrackingService_1 = require("./services/PriceTrackingService");
const InventoryService_1 = require("./services/InventoryService");
const InventoryController_1 = require("./controllers/InventoryController");
const AnalyticsController_1 = require("./controllers/AnalyticsController");
const inventory_1 = require("./routes/inventory");
const analytics_1 = require("./routes/analytics");
class SteamMarketPulseServer {
    app;
    database;
    priceTrackingService;
    constructor() {
        this.app = (0, express_1.default)();
        this.database = new database_1.DatabaseConnection(config_1.appConfig.database);
        this.setupMiddleware();
    }
    setupMiddleware() {
        this.app.use((0, cors_1.default)({
            origin: config_1.appConfig.cors.origin,
            credentials: true,
        }));
        this.app.use(express_1.default.json({ limit: '10mb' }));
        this.app.use(express_1.default.urlencoded({ extended: true }));
        // Health check endpoint
        this.app.get('/health', async (req, res) => {
            const dbHealthy = await this.database.healthCheck();
            res.status(dbHealthy ? 200 : 503).json({
                status: dbHealthy ? 'healthy' : 'unhealthy',
                timestamp: new Date().toISOString(),
                database: dbHealthy ? 'connected' : 'disconnected',
            });
        });
    }
    async setupServices() {
        const inventoryModel = new InventoryItem_1.InventoryItemModel(this.database.getClient(), config_1.appConfig.database.databaseName);
        const steamApiService = new SteamApiService_1.SteamApiService(config_1.appConfig.steam);
        const priceTrackingService = new PriceTrackingService_1.PriceTrackingService(inventoryModel, steamApiService);
        this.priceTrackingService = priceTrackingService;
        const inventoryService = new InventoryService_1.InventoryService(inventoryModel, steamApiService, priceTrackingService);
        const inventoryController = new InventoryController_1.InventoryController(inventoryService);
        const analyticsController = new AnalyticsController_1.AnalyticsController(priceTrackingService);
        // Setup routes
        this.app.use('/api', (0, inventory_1.createInventoryRoutes)(inventoryController));
        this.app.use('/api', (0, analytics_1.createAnalyticsRoutes)(analyticsController));
        // Start price tracking (every 2 hours)
        priceTrackingService.startPriceTracking('0 */2 * * *');
    }
    setupErrorHandling() {
        // 404 handler
        this.app.use((req, res) => {
            res.status(404).json({
                success: false,
                error: 'Endpoint not found',
            });
        });
        // Global error handler
        this.app.use((err, req, res, next) => {
            console.error('Unhandled error:', err);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        });
    }
    async start() {
        try {
            (0, config_1.validateConfig)();
            await this.database.connect();
            await this.setupServices();
            this.setupErrorHandling();
            const server = this.app.listen(config_1.appConfig.port, () => {
                console.log(`🚀 Steam Market Pulse server running on port ${config_1.appConfig.port}`);
                console.log(`📊 API endpoints available at http://localhost:${config_1.appConfig.port}/api`);
                console.log(`❤️  Health check: http://localhost:${config_1.appConfig.port}/health`);
            });
            // Graceful shutdown
            const gracefulShutdown = async (signal) => {
                console.log(`\n${signal} received. Starting graceful shutdown...`);
                if (this.priceTrackingService) {
                    this.priceTrackingService.stopPriceTracking();
                }
                server.close(() => {
                    console.log('HTTP server closed');
                });
                await this.database.disconnect();
                process.exit(0);
            };
            process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
            process.on('SIGINT', () => gracefulShutdown('SIGINT'));
        }
        catch (error) {
            console.error('Failed to start server:', error);
            process.exit(1);
        }
    }
}
// Start the server
const server = new SteamMarketPulseServer();
server.start().catch(console.error);
//# sourceMappingURL=index.js.map