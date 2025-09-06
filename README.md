# Steam Market Pulse

A comprehensive Steam inventory catalog and price tracking service that helps you monitor your Steam items' values over time.

## Features

- **Steam Inventory Catalog**: Import and manage your Steam inventory items
- **Real-time Price Tracking**: Automatic price updates for all your items
- **Historical Price Analysis**: Track price changes over weeks, months, and since purchase
- **Purchase Tracking**: Set purchase dates and prices to track investment performance
- **Analytics Dashboard**: Get insights on your inventory's performance
- **Price Comparison**: Compare current prices with historical data
- **Manual Price Entries**: Add custom price points for better tracking

## API Endpoints

### Inventory Management
- `GET /api/users/:userId/inventory` - Get user's complete inventory
- `POST /api/users/:userId/inventory/items` - Add item to inventory
- `DELETE /api/users/:userId/inventory/items/:itemId` - Remove item
- `PUT /api/users/:userId/inventory/items/:itemId/purchase` - Update purchase info
- `POST /api/users/:userId/inventory/import` - Import Steam inventory
- `GET /api/users/:userId/inventory/items/:itemId/analytics` - Get item analytics

### Market Data
- `GET /api/items/search` - Search Steam market items

### Analytics
- `GET /api/users/:userId/analytics` - Get comprehensive user analytics
- `POST /api/items/:itemId/prices` - Add manual price entry
- `POST /api/prices/update` - Trigger manual price update

### System
- `GET /health` - Health check endpoint

## Installation

1. **Clone and setup**:
   ```bash
   git clone <repository>
   cd steamMarketPulse
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Setup MongoDB**:
   - Install MongoDB locally or use MongoDB Atlas
   - Update `MONGODB_URI` in your `.env` file

4. **Start the server**:
   ```bash
   # Development
   npm run dev
   
   # Production
   npm run build
   npm start
   ```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017` |
| `DB_NAME` | Database name | `steammarketpulse` |
| `STEAM_API_KEY` | Steam API key (optional) | - |
| `STEAM_RATE_LIMIT_MS` | Rate limit between requests | `1500` |
| `CORS_ORIGINS` | Allowed CORS origins | `http://localhost:3000` |

## Usage Examples

### Add Item to Inventory
```javascript
POST /api/users/user123/inventory/items
{
  "steamItem": {
    "appid": 730,
    "market_hash_name": "AK-47 | Redline (Field-Tested)",
    "name": "AK-47 | Redline",
    "type": "AK-47",
    "icon_url": "...",
    "classid": "...",
    "instanceid": "...",
    "commodity": false,
    "tradable": true,
    "marketable": true
  },
  "purchaseDate": "2024-01-15T00:00:00Z",
  "purchasePrice": 25.50
}
```

### Get User Analytics
```javascript
GET /api/users/user123/analytics

Response:
{
  "success": true,
  "data": {
    "totalItems": 15,
    "totalValue": 450.75,
    "totalInvestment": 380.25,
    "totalGainLoss": 70.50,
    "topGainers": [...],
    "topLosers": [...],
    "priceDistribution": {
      "under1": 2,
      "under10": 5,
      "under50": 6,
      "under100": 2,
      "over100": 0
    }
  }
}
```

### Import Steam Inventory
```javascript
POST /api/users/user123/inventory/import
{
  "steamId": "76561198123456789",
  "appId": 730
}
```

## Price Tracking

The service automatically updates prices every 2 hours using the Steam Community Market API. You can also:

- Trigger manual updates via `/api/prices/update`
- Add manual price entries for items
- Track price history over time
- Compare current prices with purchase prices

## Data Models

### InventoryItem
- Basic Steam item information
- Purchase tracking (date, price)
- Current market price
- Historical price data
- User ownership

### PriceHistoryEntry
- Date and price points
- Source tracking (API vs manual)
- Volume data when available

## Rate Limiting

The service respects Steam's rate limits:
- 1.5 seconds between API requests by default
- Automatic retry with exponential backoff
- Configurable rate limiting

## Error Handling

All endpoints return consistent error responses:
```javascript
{
  "success": false,
  "error": "Error description",
  "message": "User-friendly message"
}
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

ISC License - see LICENSE file for details.# steamMarketPulse
