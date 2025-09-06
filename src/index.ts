import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { config as dotenvConfig } from 'dotenv';
import { appConfig, validateConfig } from './utils/config.js';
import { DatabaseConnection } from './utils/database.js';
import { InventoryItemModel } from './models/InventoryItem.js';
import { SteamApiService } from './services/SteamApiService.js';
import { PriceTrackingService } from './services/PriceTrackingService.js';
import { InventoryService } from './services/InventoryService.js';
import { InventoryController } from './controllers/InventoryController.js';
import { AnalyticsController } from './controllers/AnalyticsController.js';
import { createInventoryRoutes } from './routes/inventory.js';
import { createAnalyticsRoutes } from './routes/analytics.js';

class SteamMarketPulseServer {
  private app: express.Application;
  private database: DatabaseConnection;
  private priceTrackingService?: PriceTrackingService;

  constructor() {
    this.app = express();
    this.database = new DatabaseConnection(appConfig.database);
    this.setupMiddleware();
  }

  private setupMiddleware(): void {
    this.app.use(cors({
      origin: appConfig.cors.origin,
      credentials: true,
    }));
    
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));

    // Landing page
    this.app.get('/', (req, res) => {
      res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Steam Market Pulse API</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
          <script>
            tailwind.config = {
              theme: {
                extend: {
                  colors: {
                    steam: {
                      blue: '#1b2838',
                      dark: '#171a21',
                      light: '#2a475e'
                    }
                  }
                }
              }
            }
          </script>
        </head>
        <body class="bg-gradient-to-br from-steam-dark via-steam-blue to-steam-light min-h-screen">
          <div class="container mx-auto px-6 py-12 max-w-6xl">
            <!-- Header -->
            <div class="text-center mb-16">
              <div class="mb-6">
                <i class="fas fa-rocket text-6xl text-blue-400 mb-4"></i>
              </div>
              <h1 class="text-5xl font-bold text-white mb-4">Steam Market Pulse</h1>
              <p class="text-xl text-gray-300">Professional Steam inventory catalog and price tracking service</p>
              <div class="mt-6 flex justify-center space-x-4">
                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  <i class="fas fa-circle text-green-500 mr-2"></i>
                  Online
                </span>
                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  <i class="fas fa-database mr-2"></i>
                  MongoDB Connected
                </span>
              </div>
            </div>

            <!-- Setup Section -->
            <div id="setup-section" class="bg-gradient-to-r from-yellow-50 to-orange-50 border-l-4 border-yellow-400 p-6 mb-12 rounded-r-lg shadow-lg">
              <div class="flex">
                <div class="flex-shrink-0">
                  <i class="fas fa-exclamation-triangle text-yellow-400 text-xl"></i>
                </div>
                <div class="ml-3 w-full">
                  <h3 class="text-lg font-semibold text-yellow-800 mb-4">
                    <i class="fas fa-cogs mr-2"></i>
                    Steam API Key Configuration
                  </h3>
                  
                  <!-- Status Display -->
                  <div id="api-key-status" class="mb-4">
                    <div class="flex items-center space-x-2 mb-2">
                      <i id="status-icon" class="fas fa-circle text-red-500"></i>
                      <span id="status-text" class="text-yellow-700 font-medium">No API Key Configured</span>
                    </div>
                    <div id="key-preview" class="text-sm text-gray-600 hidden"></div>
                  </div>

                  <!-- API Key Input Form -->
                  <div id="api-key-form" class="bg-white/50 rounded-lg p-4 border border-yellow-200">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div class="md:col-span-2">
                        <label for="steam-api-key" class="block text-sm font-medium text-yellow-800 mb-2">
                          Steam API Key (32 characters)
                        </label>
                        <input 
                          type="password" 
                          id="steam-api-key" 
                          placeholder="Enter your Steam API key..."
                          class="w-full px-3 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent text-gray-800 font-mono text-sm"
                          maxlength="32"
                        >
                        <div class="text-xs text-yellow-600 mt-1">
                          Keys are 32 hexadecimal characters (0-9, A-F)
                        </div>
                      </div>
                      <div class="flex flex-col justify-end">
                        <button 
                          id="save-api-key" 
                          class="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                          <i class="fas fa-save mr-2"></i>
                          Save Key
                        </button>
                      </div>
                    </div>
                    
                    <!-- Toggle visibility -->
                    <div class="mt-2">
                      <label class="inline-flex items-center">
                        <input type="checkbox" id="show-api-key" class="rounded border-yellow-300 text-yellow-600 focus:ring-yellow-500">
                        <span class="ml-2 text-sm text-yellow-700">Show API key</span>
                      </label>
                    </div>
                  </div>

                  <!-- Status Messages -->
                  <div id="message-area" class="mt-4 hidden">
                    <div id="success-message" class="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded hidden">
                      <i class="fas fa-check-circle mr-2"></i>
                      <span id="success-text"></span>
                    </div>
                    <div id="error-message" class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded hidden">
                      <i class="fas fa-exclamation-circle mr-2"></i>
                      <span id="error-text"></span>
                    </div>
                  </div>

                  <div class="mt-4 text-yellow-700 text-sm">
                    <p class="mb-2">
                      <i class="fas fa-info-circle mr-2"></i>
                      Without an API key, the service uses public endpoints with stricter rate limits.
                    </p>
                    <a href="https://steamcommunity.com/dev/apikey" target="_blank" 
                       class="inline-flex items-center text-blue-600 hover:text-blue-800 underline">
                      <i class="fab fa-steam mr-2"></i>
                      Get your Steam API key here
                      <i class="fas fa-external-link-alt ml-1 text-xs"></i>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <script>
            // API Key Management
            let currentApiKeyStatus = false;

            // Load current API key status
            async function loadApiKeyStatus() {
              try {
                const response = await fetch('/api/config/steam-key-status');
                const data = await response.json();
                
                currentApiKeyStatus = data.hasApiKey;
                
                const statusIcon = document.getElementById('status-icon');
                const statusText = document.getElementById('status-text');
                const keyPreview = document.getElementById('key-preview');
                
                if (data.hasApiKey) {
                  statusIcon.className = 'fas fa-circle text-green-500';
                  statusText.textContent = 'API Key Configured';
                  keyPreview.textContent = 'Current key: ' + data.keyPreview;
                  keyPreview.classList.remove('hidden');
                } else {
                  statusIcon.className = 'fas fa-circle text-red-500';
                  statusText.textContent = 'No API Key Configured';
                  keyPreview.classList.add('hidden');
                }
              } catch (error) {
                console.error('Error loading API key status:', error);
              }
            }

            // Save API key
            async function saveApiKey() {
              const apiKeyInput = document.getElementById('steam-api-key');
              const saveButton = document.getElementById('save-api-key');
              const messageArea = document.getElementById('message-area');
              const successMessage = document.getElementById('success-message');
              const errorMessage = document.getElementById('error-message');
              const successText = document.getElementById('success-text');
              const errorText = document.getElementById('error-text');

              const apiKey = apiKeyInput.value.trim();

              if (!apiKey) {
                showError('Please enter an API key');
                return;
              }

              if (apiKey.length !== 32 || !/^[A-Fa-f0-9]+$/i.test(apiKey)) {
                showError('Invalid API key format. Must be 32 hexadecimal characters.');
                return;
              }

              try {
                saveButton.disabled = true;
                saveButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Saving...';

                const response = await fetch('/api/config/steam-key', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify({ apiKey })
                });

                const data = await response.json();

                if (data.success) {
                  showSuccess(data.message);
                  apiKeyInput.value = '';
                  loadApiKeyStatus(); // Refresh status
                } else {
                  showError(data.error);
                }
              } catch (error) {
                showError('Network error. Please try again.');
              } finally {
                saveButton.disabled = false;
                saveButton.innerHTML = '<i class="fas fa-save mr-2"></i>Save Key';
              }

              function showSuccess(message) {
                messageArea.classList.remove('hidden');
                successMessage.classList.remove('hidden');
                errorMessage.classList.add('hidden');
                successText.textContent = message;
              }

              function showError(message) {
                messageArea.classList.remove('hidden');
                errorMessage.classList.remove('hidden');
                successMessage.classList.add('hidden');
                errorText.textContent = message;
              }
            }

            // Initialize API key management when DOM is ready
            document.addEventListener('DOMContentLoaded', function() {
              // Toggle password visibility
              document.getElementById('show-api-key').addEventListener('change', function() {
                const input = document.getElementById('steam-api-key');
                input.type = this.checked ? 'text' : 'password';
              });

              // Save button click handler
              document.getElementById('save-api-key').addEventListener('click', saveApiKey);

              // Enter key handler
              document.getElementById('steam-api-key').addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                  saveApiKey();
                }
              });
            });

            // Load and save Steam ID
            function loadSavedSteamId() {
              const savedSteamId = localStorage.getItem('steamId');
              if (savedSteamId) {
                document.getElementById('steam-id').value = savedSteamId;
              }
            }

            function saveSteamId(steamId) {
              localStorage.setItem('steamId', steamId);
            }

            // Initialize when DOM is ready
            document.addEventListener('DOMContentLoaded', function() {
              loadApiKeyStatus();
              loadSavedSteamId();
              
              // Event listeners
              document.getElementById('load-steam-inventory').addEventListener('click', loadSteamInventory);
              document.getElementById('add-demo-items').addEventListener('click', addDemoItems);
              document.getElementById('test-api').addEventListener('click', testApiCall);
              document.getElementById('refresh-inventory').addEventListener('click', loadSteamInventory);
              document.getElementById('sort-by').addEventListener('change', updateItemsGrid);
              
              // Initialize empty inventory display
              updateInventoryDisplay();
            });
            </script>

            <!-- Inventory Section -->
            <div class="bg-white/5 backdrop-blur-sm rounded-xl p-8 border border-white/10 mb-12">
              <div class="flex items-center justify-between mb-6">
                <h2 class="text-3xl font-bold text-white flex items-center">
                  <i class="fas fa-treasure-chest text-yellow-400 mr-3"></i>
                  Your Steam Inventory
                </h2>
                <div class="flex items-center space-x-4">
                  <div class="text-right">
                    <div class="text-sm text-gray-400">Total Value</div>
                    <div id="total-value" class="text-2xl font-bold text-green-400">$0.00</div>
                  </div>
                  <button id="refresh-inventory" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center">
                    <i class="fas fa-sync-alt mr-2"></i>
                    Refresh
                  </button>
                </div>
              </div>

              <!-- Steam ID Input -->
              <div class="mb-6 bg-white/10 rounded-lg p-4">
                <div class="flex items-center space-x-4">
                  <div class="flex-1">
                    <label for="steam-id" class="block text-sm font-medium text-gray-300 mb-2">
                      <i class="fab fa-steam mr-2"></i>
                      Steam ID (17 digits)
                    </label>
                    <input 
                      type="text" 
                      id="steam-id" 
                      placeholder="Enter your Steam ID (e.g., 76561198123456789)"
                      class="w-full px-3 py-2 bg-white/20 border border-white/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400 font-mono"
                      maxlength="17"
                      pattern="\\d{17}"
                    >
                    <div class="text-xs text-gray-400 mt-1">
                      Find your Steam ID at <a href="https://steamid.io" target="_blank" class="text-blue-400 hover:text-blue-300">steamid.io</a> or in your Steam profile URL
                    </div>
                  </div>
                  <div class="flex-shrink-0">
                    <label for="app-id" class="block text-sm font-medium text-gray-300 mb-2">
                      Game
                    </label>
                    <select id="app-id" class="px-3 py-2 bg-white/20 border border-white/30 rounded-lg text-white text-sm">
                      <option value="730">CS2</option>
                      <option value="440">TF2</option>
                      <option value="570">Dota 2</option>
                      <option value="252490">Rust</option>
                    </select>
                  </div>
                  <div class="flex space-x-2 pt-6">
                    <button id="load-steam-inventory" class="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors">
                      <i class="fab fa-steam mr-2"></i>
                      Load Steam Inventory
                    </button>
                    <button id="add-demo-items" class="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors">
                      <i class="fas fa-plus mr-2"></i>
                      Add Demo Items
                    </button>
                    <button id="test-api" class="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors">
                      <i class="fas fa-test-tube mr-2"></i>
                      Test API
                    </button>
                  </div>
                </div>
                
                <!-- API Key Status -->
                <div id="api-key-notice" class="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg hidden">
                  <div class="flex items-center text-yellow-400 text-sm">
                    <i class="fas fa-exclamation-triangle mr-2"></i>
                    <span>Steam API key required to load your inventory. Configure it above first.</span>
                  </div>
                </div>
              </div>

              <!-- Inventory Stats -->
              <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div class="bg-gradient-to-r from-blue-600/20 to-blue-800/20 rounded-lg p-4 border border-blue-500/30">
                  <div class="flex items-center">
                    <i class="fas fa-boxes text-blue-400 text-2xl mr-3"></i>
                    <div>
                      <div class="text-blue-300 text-sm">Total Items</div>
                      <div id="total-items" class="text-white text-xl font-bold">0</div>
                    </div>
                  </div>
                </div>
                <div class="bg-gradient-to-r from-green-600/20 to-green-800/20 rounded-lg p-4 border border-green-500/30">
                  <div class="flex items-center">
                    <i class="fas fa-chart-line text-green-400 text-2xl mr-3"></i>
                    <div>
                      <div class="text-green-300 text-sm">Avg. Item Value</div>
                      <div id="avg-value" class="text-white text-xl font-bold">$0.00</div>
                    </div>
                  </div>
                </div>
                <div class="bg-gradient-to-r from-yellow-600/20 to-yellow-800/20 rounded-lg p-4 border border-yellow-500/30">
                  <div class="flex items-center">
                    <i class="fas fa-star text-yellow-400 text-2xl mr-3"></i>
                    <div>
                      <div class="text-yellow-300 text-sm">Most Valuable</div>
                      <div id="most-valuable" class="text-white text-xl font-bold">-</div>
                    </div>
                  </div>
                </div>
                <div class="bg-gradient-to-r from-purple-600/20 to-purple-800/20 rounded-lg p-4 border border-purple-500/30">
                  <div class="flex items-center">
                    <i class="fas fa-clock text-purple-400 text-2xl mr-3"></i>
                    <div>
                      <div class="text-purple-300 text-sm">Last Updated</div>
                      <div id="last-updated" class="text-white text-sm">Never</div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Inventory Items -->
              <div class="bg-white/5 rounded-lg p-6">
                <div class="flex items-center justify-between mb-4">
                  <h3 class="text-xl font-bold text-white">Items</h3>
                  <div class="flex items-center space-x-2">
                    <select id="sort-by" class="bg-white/20 border border-white/30 rounded px-3 py-1 text-white text-sm">
                      <option value="value-desc">Value (High to Low)</option>
                      <option value="value-asc">Value (Low to High)</option>
                      <option value="name-asc">Name (A to Z)</option>
                      <option value="date-desc">Recently Added</option>
                    </select>
                  </div>
                </div>
                
                <!-- Loading State -->
                <div id="inventory-loading" class="text-center py-8 hidden">
                  <i class="fas fa-spinner fa-spin text-3xl text-blue-400 mb-4"></i>
                  <div class="text-gray-400">Loading inventory...</div>
                </div>

                <!-- Empty State -->
                <div id="inventory-empty" class="text-center py-12">
                  <i class="fas fa-box-open text-6xl text-gray-600 mb-4"></i>
                  <div class="text-gray-400 text-xl mb-2">No items in inventory</div>
                  <div class="text-gray-500 mb-4">Add some demo items or load your Steam inventory to get started</div>
                </div>

                <!-- Items Grid -->
                <div id="inventory-items" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 hidden">
                  <!-- Items will be populated by JavaScript -->
                </div>
              </div>
            </div>

            <script>
            // Inventory Management
            let currentInventory = [];
            let currentUserId = 'demo-user';

            // Demo items for testing
            const demoItems = [
              {
                id: '1',
                name: 'AK-47 | Redline (Field-Tested)',
                game: 'CS2',
                currentPrice: 42.50,
                purchasePrice: 35.00,
                purchaseDate: '2024-01-15',
                rarity: 'Classified',
                condition: 'Field-Tested',
                image: 'https://community.akamai.steamstatic.com/economy/image/fWFc82js0fmoRAP-qOIPu5THSWqfSmTELLqcUywGkijVjZULUrsm1j-9xgEObwgfEh_nvjlWhNzZCveCDfIBj98xqodQ2CZknz56P7fiDzZ2TQXJVfdhX_Dvo__oNqFt6sZyWtnHo7s/',
                type: 'weapon'
              },
              {
                id: '2', 
                name: 'M4A4 | Howl (Minimal Wear)',
                game: 'CS2',
                currentPrice: 2850.00,
                purchasePrice: 2400.00,
                purchaseDate: '2023-12-20',
                rarity: 'Contraband',
                condition: 'Minimal Wear', 
                image: 'https://community.akamai.steamstatic.com/economy/image/fWFc82js0fmoRAP-qOIPu5THSWqfSmTELLqcUywGkijVjZULUrsm1j-9xgEObwgfEh_nvjlWhNzZCveCDfIBj98xqodQ2CZknz5uJ_OKIz5rdQrBBLJhVOwF5I_oGqBw9sV_AwTksPEQ/',
                type: 'weapon'
              },
              {
                id: '3',
                name: 'Dragon Lore | AWP (Factory New)', 
                game: 'CS2',
                currentPrice: 12500.00,
                purchasePrice: 11200.00,
                purchaseDate: '2024-02-10',
                rarity: 'Covert',
                condition: 'Factory New',
                image: 'https://community.akamai.steamstatic.com/economy/image/fWFc82js0fmoRAP-qOIPu5THSWqfSmTELLqcUywGkijVjZULUrsm1j-9xgEObwgfEh_nvjlWhNzZCveCDfIBj98xqodQ2CZknz56I_OKNTJGFT9PSg/',
                type: 'weapon'
              },
              {
                id: '4',
                name: 'Glock-18 | Water Elemental (Factory New)',
                game: 'CS2', 
                currentPrice: 15.75,
                purchasePrice: 12.00,
                purchaseDate: '2024-03-01',
                rarity: 'Restricted',
                condition: 'Factory New',
                image: 'https://community.akamai.steamstatic.com/economy/image/fWFc82js0fmoRAP-qOIPu5THSWqfSmTELLqcUywGkijVjZULUrsm1j-9xgEObwgfEh_nvjlWhNzZCveCDfIBj98xqodQ2CZknz58OOy2OwhmfzvEBKJfUvAHyfjvCag5-_dkV8Lhoutdpn/',
                type: 'weapon'
              }
            ];

            // Load inventory from API or show demo
            async function loadInventory() {
              const userId = document.getElementById('user-id').value.trim();
              if (!userId) {
                alert('Please enter a user ID');
                return;
              }

              currentUserId = userId;
              showLoading(true);

              try {
                // Try to load from API first
                const response = await fetch('/api/inventory/' + userId);
                
                if (response.ok) {
                  const data = await response.json();
                  if (data.success && data.data && data.data.length > 0) {
                    currentInventory = data.data;
                    updateInventoryDisplay();
                    return;
                  }
                }
                
                // If API fails or returns no data, show empty state
                currentInventory = [];
                updateInventoryDisplay();
                
              } catch (error) {
                console.log('API not available, showing empty inventory');
                currentInventory = [];
                updateInventoryDisplay();
              } finally {
                showLoading(false);
              }
            }

            // Load Steam inventory using Steam API (Simplified version)
            async function loadSteamInventory() {
              console.log('=== LOAD STEAM INVENTORY STARTED ===');
              
              try {
                const steamId = document.getElementById('steam-id').value.trim();
                const appId = document.getElementById('app-id').value;
                
                console.log('Steam ID:', steamId, 'App ID:', appId);
                
                if (!steamId) {
                  alert('Please enter your Steam ID');
                  return;
                }
                
                if (!/^\d{17}$/.test(steamId)) {
                  alert('Please enter a valid 17-digit Steam ID');
                  return;
                }

                showLoading(true);
                
                // Direct API call without complex validation
                console.log('Making Steam inventory API call...');
                const url = '/api/steam-inventory/' + steamId + '/' + appId;
                console.log('URL:', url);
                
                const response = await fetch(url);
                console.log('Response status:', response.status);
                const data = await response.json();
                console.log('Response data:', data);
                
                if (data.success) {
                  // Save the Steam ID for future use
                  saveSteamId(steamId);
                  
                  if (data.data && data.data.length > 0) {
                    currentInventory = data.data;
                    updateInventoryDisplay();
                    showMessage('Loaded ' + data.data.length + ' items from Steam!', 'success');
                  } else {
                    currentInventory = [];
                    updateInventoryDisplay();
                    showMessage('No items found in your Steam inventory for this game.', 'info');
                  }
                } else {
                  showMessage(data.error || 'Failed to load Steam inventory', 'error');
                }
                
                console.log('=== LOAD STEAM INVENTORY COMPLETED ===');
                
              } catch (error) {
                console.error('Error in loadSteamInventory:', error);
                showMessage('Error: ' + error.message, 'error');
              } finally {
                showLoading(false);
              }
            }

            // Add demo items
            function addDemoItems() {
              console.log('addDemoItems function called');
              currentInventory = [...demoItems];
              console.log('Demo items added:', currentInventory.length, 'items');
              updateInventoryDisplay();
              showMessage('Added demo CS2 items to inventory!', 'success');
            }

            // Test API connectivity
            async function testApiCall() {
              console.log('=== API TEST STARTED ===');
              
              try {
                // Test API key status
                console.log('1. Testing API key status...');
                const statusResponse = await fetch('/api/config/steam-key-status');
                console.log('API key status response:', statusResponse.status, statusResponse.statusText);
                const statusData = await statusResponse.json();
                console.log('API key status data:', statusData);
                
                // Test Steam inventory endpoint with fake ID
                console.log('2. Testing Steam inventory endpoint...');
                const steamId = '76561198123456789';
                const inventoryResponse = await fetch('/api/steam-inventory/' + steamId);
                console.log('Inventory response:', inventoryResponse.status, inventoryResponse.statusText);
                const inventoryData = await inventoryResponse.json();
                console.log('Inventory response data:', inventoryData);
                
                showMessage('API test completed - check console for details', 'success');
                console.log('=== API TEST COMPLETED ===');
                
              } catch (error) {
                console.error('API test failed:', error);
                showMessage('API test failed: ' + error.message, 'error');
              }
            }

            // Show temporary message
            function showMessage(message, type = 'info') {
              const messageDiv = document.createElement('div');
              const bgColor = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';
              
              messageDiv.className = 'fixed top-4 right-4 ' + bgColor + ' text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all transform translate-x-full';
              messageDiv.innerHTML = '<i class="fas fa-' + (type === 'success' ? 'check' : type === 'error' ? 'exclamation-triangle' : 'info') + ' mr-2"></i>' + message;
              
              document.body.appendChild(messageDiv);
              
              // Animate in
              setTimeout(() => {
                messageDiv.classList.remove('translate-x-full');
              }, 100);
              
              // Auto remove after 4 seconds
              setTimeout(() => {
                messageDiv.classList.add('translate-x-full');
                setTimeout(() => {
                  if (messageDiv.parentNode) {
                    messageDiv.parentNode.removeChild(messageDiv);
                  }
                }, 300);
              }, 4000);
            }

            // Update the entire inventory display
            function updateInventoryDisplay() {
              console.log('updateInventoryDisplay called with', currentInventory.length, 'items');
              updateStats();
              updateItemsGrid();
            }

            // Update statistics
            function updateStats() {
              const totalItems = currentInventory.length;
              const totalValue = currentInventory.reduce((sum, item) => sum + item.currentPrice, 0);
              const avgValue = totalItems > 0 ? totalValue / totalItems : 0;
              const mostValuable = currentInventory.reduce((max, item) => 
                item.currentPrice > (max?.currentPrice || 0) ? item : max, null
              );

              document.getElementById('total-items').textContent = totalItems;
              document.getElementById('total-value').textContent = '$' + totalValue.toFixed(2);
              document.getElementById('avg-value').textContent = '$' + avgValue.toFixed(2);
              document.getElementById('most-valuable').textContent = mostValuable ? '$' + mostValuable.currentPrice.toFixed(2) : '-';
              document.getElementById('last-updated').textContent = new Date().toLocaleTimeString();
            }

            // Update items grid
            function updateItemsGrid() {
              const container = document.getElementById('inventory-items');
              const emptyState = document.getElementById('inventory-empty');
              
              if (currentInventory.length === 0) {
                container.classList.add('hidden');
                emptyState.classList.remove('hidden');
                return;
              }

              emptyState.classList.add('hidden');
              container.classList.remove('hidden');
              
              // Sort items
              const sortBy = document.getElementById('sort-by').value;
              const sorted = [...currentInventory].sort((a, b) => {
                switch (sortBy) {
                  case 'value-desc': return b.currentPrice - a.currentPrice;
                  case 'value-asc': return a.currentPrice - b.currentPrice;
                  case 'name-asc': return a.name.localeCompare(b.name);
                  case 'date-desc': return new Date(b.purchaseDate) - new Date(a.purchaseDate);
                  default: return 0;
                }
              });

              // Generate HTML
              container.innerHTML = sorted.map(item => {
                const profit = item.currentPrice - item.purchasePrice;
                const profitPercent = ((profit / item.purchasePrice) * 100).toFixed(1);
                const profitClass = profit >= 0 ? 'text-green-400' : 'text-red-400';
                const profitIcon = profit >= 0 ? 'fa-arrow-up' : 'fa-arrow-down';
                
                const imageHtml = item.image ? 
                  '<img src="' + item.image + '" alt="' + item.name + '" class="w-full h-full object-contain">' :
                  '<i class="fas fa-image text-gray-400 text-3xl"></i>';
                
                return '<div class="bg-white/10 rounded-lg p-4 hover:bg-white/15 transition-colors border border-white/20">' +
                  '<div class="aspect-square bg-white/5 rounded-lg mb-3 flex items-center justify-center overflow-hidden">' +
                    imageHtml +
                  '</div>' +
                  '<div class="space-y-2">' +
                    '<h4 class="text-white font-medium text-sm leading-tight">' + item.name + '</h4>' +
                    '<div class="flex items-center justify-between text-xs">' +
                      '<span class="text-gray-400">' + item.condition + '</span>' +
                      '<span class="text-blue-400">' + item.game + '</span>' +
                    '</div>' +
                    '<div class="space-y-1">' +
                      '<div class="flex justify-between text-sm">' +
                        '<span class="text-gray-400">Current:</span>' +
                        '<span class="text-white font-medium">$' + item.currentPrice.toFixed(2) + '</span>' +
                      '</div>' +
                      '<div class="flex justify-between text-sm">' +
                        '<span class="text-gray-400">Paid:</span>' +
                        '<span class="text-gray-300">$' + item.purchasePrice.toFixed(2) + '</span>' +
                      '</div>' +
                      '<div class="flex justify-between text-sm ' + profitClass + '">' +
                        '<span class="flex items-center">' +
                          '<i class="fas ' + profitIcon + ' mr-1"></i>' +
                          'P&L:' +
                        '</span>' +
                        '<span class="font-medium">$' + Math.abs(profit).toFixed(2) + ' (' + Math.abs(profitPercent) + '%)</span>' +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                '</div>';
              }).join('');
            }

            // Show/hide loading state
            function showLoading(show) {
              document.getElementById('inventory-loading').classList.toggle('hidden', !show);
              document.getElementById('inventory-empty').classList.toggle('hidden', show);
              document.getElementById('inventory-items').classList.toggle('hidden', show);
            }

            // Event listeners and initialization are now handled in DOMContentLoaded above
            </script>

            <!-- API Endpoints Grid -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
              
              <!-- System Endpoints -->
              <div class="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20">
                <h2 class="text-2xl font-bold text-white mb-6 flex items-center">
                  <i class="fas fa-server text-blue-400 mr-3"></i>
                  System
                </h2>
                <div class="space-y-3">
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-green-400">
                    <div class="flex items-center justify-between">
                      <span class="text-green-400 font-mono text-sm">GET</span>
                      <span class="text-gray-300 font-mono text-sm">/health</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Health check endpoint</p>
                  </div>
                </div>
              </div>

              <!-- Inventory Management -->
              <div class="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20">
                <h2 class="text-2xl font-bold text-white mb-6 flex items-center">
                  <i class="fas fa-boxes text-purple-400 mr-3"></i>
                  Inventory Management
                </h2>
                <div class="space-y-3">
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-blue-400">
                    <div class="flex items-center justify-between">
                      <span class="text-blue-400 font-mono text-sm">GET</span>
                      <span class="text-gray-300 font-mono text-sm">/api/inventory/:userId</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Get user inventory</p>
                  </div>
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-green-400">
                    <div class="flex items-center justify-between">
                      <span class="text-green-400 font-mono text-sm">POST</span>
                      <span class="text-gray-300 font-mono text-sm">/api/inventory/:userId/items</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Add item to inventory</p>
                  </div>
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-red-400">
                    <div class="flex items-center justify-between">
                      <span class="text-red-400 font-mono text-sm">DELETE</span>
                      <span class="text-gray-300 font-mono text-sm">/api/inventory/:userId/items/:itemId</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Remove item from inventory</p>
                  </div>
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-yellow-400">
                    <div class="flex items-center justify-between">
                      <span class="text-yellow-400 font-mono text-sm">PUT</span>
                      <span class="text-gray-300 font-mono text-sm">/api/inventory/:userId/items/:itemId</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Update purchase information</p>
                  </div>
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-green-400">
                    <div class="flex items-center justify-between">
                      <span class="text-green-400 font-mono text-sm">POST</span>
                      <span class="text-gray-300 font-mono text-sm">/api/inventory/:userId/import</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Import Steam inventory</p>
                  </div>
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-blue-400">
                    <div class="flex items-center justify-between">
                      <span class="text-blue-400 font-mono text-sm">GET</span>
                      <span class="text-gray-300 font-mono text-sm">/api/inventory/:userId/items/:itemId/analytics</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Get item analytics</p>
                  </div>
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-blue-400">
                    <div class="flex items-center justify-between">
                      <span class="text-blue-400 font-mono text-sm">GET</span>
                      <span class="text-gray-300 font-mono text-sm">/api/search</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Search Steam items</p>
                  </div>
                </div>
              </div>

              <!-- Analytics -->
              <div class="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20">
                <h2 class="text-2xl font-bold text-white mb-6 flex items-center">
                  <i class="fas fa-chart-line text-green-400 mr-3"></i>
                  Analytics
                </h2>
                <div class="space-y-3">
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-blue-400">
                    <div class="flex items-center justify-between">
                      <span class="text-blue-400 font-mono text-sm">GET</span>
                      <span class="text-gray-300 font-mono text-sm">/api/analytics/:userId</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Get user analytics</p>
                  </div>
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-green-400">
                    <div class="flex items-center justify-between">
                      <span class="text-green-400 font-mono text-sm">POST</span>
                      <span class="text-gray-300 font-mono text-sm">/api/analytics/items/:itemId/prices</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Add manual price entry</p>
                  </div>
                  <div class="bg-gray-800/50 rounded-lg p-4 border-l-4 border-green-400">
                    <div class="flex items-center justify-between">
                      <span class="text-green-400 font-mono text-sm">POST</span>
                      <span class="text-gray-300 font-mono text-sm">/api/analytics/update-prices</span>
                    </div>
                    <p class="text-gray-400 text-sm mt-2">Trigger price update</p>
                  </div>
                </div>
              </div>

              <!-- Quick Tests -->
              <div class="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20">
                <h2 class="text-2xl font-bold text-white mb-6 flex items-center">
                  <i class="fas fa-flask text-orange-400 mr-3"></i>
                  Quick Tests
                </h2>
                <div class="space-y-4">
                  <a href="/health" target="_blank" 
                     class="block bg-green-600/20 hover:bg-green-600/30 border border-green-500/30 rounded-lg p-4 transition-all group">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center">
                        <i class="fas fa-heartbeat text-green-400 mr-3"></i>
                        <span class="text-white font-medium">Health Check</span>
                      </div>
                      <i class="fas fa-external-link-alt text-green-400 group-hover:translate-x-1 transition-transform"></i>
                    </div>
                    <p class="text-green-300 text-sm mt-2">Test server health and database connection</p>
                  </a>
                  
                  <a href="/api/search?query=AK-47&appId=730" target="_blank" 
                     class="block bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 rounded-lg p-4 transition-all group">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center">
                        <i class="fas fa-search text-blue-400 mr-3"></i>
                        <span class="text-white font-medium">Search Demo</span>
                      </div>
                      <i class="fas fa-external-link-alt text-blue-400 group-hover:translate-x-1 transition-transform"></i>
                    </div>
                    <p class="text-blue-300 text-sm mt-2">Search for AK-47 items in CS2</p>
                  </a>
                </div>
              </div>
            </div>

            <!-- Footer -->
            <div class="text-center pt-8 border-t border-white/20">
              <div class="flex justify-center items-center space-x-6 text-gray-400 mb-4">
                <div class="flex items-center">
                  <i class="fab fa-steam mr-2 text-steam-light"></i>
                  <span>Steam API Integration</span>
                </div>
                <div class="flex items-center">
                  <i class="fas fa-database mr-2 text-green-400"></i>
                  <span>MongoDB Storage</span>
                </div>
                <div class="flex items-center">
                  <i class="fas fa-clock mr-2 text-blue-400"></i>
                  <span>Real-time Price Tracking</span>
                </div>
              </div>
              <p class="text-gray-500">
                <i class="fas fa-code mr-2"></i>
                Built with Node.js, TypeScript & Express
              </p>
            </div>
          </div>
        </body>
        </html>
      `);
    });

    // Steam API key configuration endpoint
    this.app.post('/api/config/steam-key', (req, res) => {
      try {
        const { apiKey } = req.body;
        
        if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
          return res.status(400).json({
            success: false,
            error: 'Valid API key is required'
          });
        }

        // Basic validation - Steam API keys are typically 32 characters
        if (apiKey.length !== 32 || !/^[A-Fa-f0-9]+$/.test(apiKey)) {
          return res.status(400).json({
            success: false,
            error: 'Invalid Steam API key format'
          });
        }

        // Write to .env file
        const envPath = path.join(process.cwd(), '.env');
        
        let envContent = '';
        if (fs.existsSync(envPath)) {
          envContent = fs.readFileSync(envPath, 'utf8');
        }

        // Update or add STEAM_API_KEY
        const lines = envContent.split('\n');
        let keyUpdated = false;
        
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].startsWith('STEAM_API_KEY=')) {
            lines[i] = `STEAM_API_KEY=${apiKey}`;
            keyUpdated = true;
            break;
          }
        }
        
        if (!keyUpdated) {
          lines.push(`STEAM_API_KEY=${apiKey}`);
        }
        
        fs.writeFileSync(envPath, lines.join('\n'));
        
        // Reload environment variables from .env file
        dotenvConfig({ override: true });
        
        res.json({
          success: true,
          message: 'Steam API key saved and activated successfully!'
        });
      } catch (error) {
        console.error('Error saving Steam API key:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to save API key'
        });
      }
    });

    // Get current API key status
    this.app.get('/api/config/steam-key-status', (req, res) => {
      const hasKey = !!process.env.STEAM_API_KEY;
      res.json({
        success: true,
        hasApiKey: hasKey,
        keyPreview: hasKey ? `${process.env.STEAM_API_KEY!.substring(0, 8)}...` : null
      });
    });

    // Steam inventory endpoints
    const steamInventoryHandler = async (req: express.Request, res: express.Response) => {
      try {
        const { steamId, appId = '730' } = req.params; // Default to CS2 (730)
        
        if (!process.env.STEAM_API_KEY) {
          return res.status(400).json({
            success: false,
            error: 'Steam API key not configured. Please add your Steam API key first.'
          });
        }

        if (!steamId || !/^\d{17}$/.test(steamId)) {
          return res.status(400).json({
            success: false,
            error: 'Valid Steam ID (17 digits) is required'
          });
        }

        // Fetch inventory from Steam API
        const steamApiUrl = `http://steamcommunity.com/inventory/${steamId}/${appId}/2?l=english&count=5000`;
        
        console.log('Fetching Steam inventory:', steamApiUrl);
        
        const response = await fetch(steamApiUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          }
        });
        
        if (!response.ok) {
          if (response.status === 403) {
            return res.status(403).json({
              success: false,
              error: 'Steam inventory is private. Please make sure your Steam inventory is set to public.'
            });
          }
          if (response.status === 429) {
            return res.status(429).json({
              success: false,
              error: 'Rate limited by Steam API. Please try again in a few minutes.'
            });
          }
          if (response.status === 404) {
            return res.status(404).json({
              success: false,
              error: 'Steam ID not found. Please check your Steam ID is correct.'
            });
          }
          if (response.status === 400) {
            return res.status(400).json({
              success: false,
              error: 'Invalid Steam ID or the user has no inventory for this game. Please verify your Steam ID and try again.'
            });
          }
          console.error(`Steam API error: ${response.status} - ${response.statusText}`);
          throw new Error(`Steam API responded with ${response.status} - ${response.statusText}`);
        }

        const data = await response.json() as any;
        
        if (!data.assets || !data.descriptions) {
          return res.json({
            success: true,
            data: [],
            message: 'No items found in inventory'
          });
        }

        // Process items
        const items = data.assets.map((asset: any, index: number) => {
          const description = data.descriptions.find((desc: any) => 
            desc.classid === asset.classid && desc.instanceid === asset.instanceid
          );
          
          if (!description) return null;

          // Extract item info
          const name = description.market_hash_name || description.name || 'Unknown Item';
          const rarity = description.tags?.find(tag => tag.category === 'Rarity')?.localized_tag_name || 'Unknown';
          const condition = description.tags?.find(tag => tag.category === 'Exterior')?.localized_tag_name || '';
          const type = description.tags?.find(tag => tag.category === 'Type')?.localized_tag_name || 'Item';
          
          // Build image URL
          const imageUrl = description.icon_url ? 
            `https://community.akamai.steamstatic.com/economy/image/${description.icon_url}/` : null;

          return {
            id: asset.assetid || `item-${index}`,
            name: name,
            game: appId === '730' ? 'CS2' : `App ${appId}`,
            currentPrice: 0, // Would need market API for real prices
            purchasePrice: 0, // Unknown without user input
            purchaseDate: new Date().toISOString().split('T')[0],
            rarity: rarity,
            condition: condition || 'N/A',
            image: imageUrl,
            type: type,
            marketable: description.marketable === 1,
            tradable: description.tradable === 1
          };
        }).filter(Boolean);

        res.json({
          success: true,
          data: items,
          total: items.length,
          steamId: steamId,
          appId: appId
        });

      } catch (error) {
        console.error('Error fetching Steam inventory:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to fetch Steam inventory. Please try again.'
        });
      }
    };

    // Register the routes
    this.app.get('/api/steam-inventory/:steamId/:appId', steamInventoryHandler);
    this.app.get('/api/steam-inventory/:steamId', steamInventoryHandler);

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

  private async setupServices(): Promise<void> {
    const inventoryModel = new InventoryItemModel(
      this.database.getClient(),
      appConfig.database.databaseName
    );
    
    const steamApiService = new SteamApiService(appConfig.steam);
    
    const priceTrackingService = new PriceTrackingService(inventoryModel, steamApiService);
    this.priceTrackingService = priceTrackingService;
    
    const inventoryService = new InventoryService(
      inventoryModel,
      steamApiService,
      priceTrackingService
    );

    const inventoryController = new InventoryController(inventoryService);
    const analyticsController = new AnalyticsController(priceTrackingService);

    // Setup routes
    this.app.use('/api', createInventoryRoutes(inventoryController));
    this.app.use('/api', createAnalyticsRoutes(analyticsController));

    // Start price tracking (every 2 hours)
    priceTrackingService.startPriceTracking('0 */2 * * *');
  }

  private setupErrorHandling(): void {
    // 404 handler
    this.app.use((req, res) => {
      res.status(404).json({
        success: false,
        error: 'Endpoint not found',
      });
    });

    // Global error handler
    this.app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error('Unhandled error:', err);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    });
  }

  async start(): Promise<void> {
    try {
      validateConfig();
      
      await this.database.connect();
      await this.setupServices();
      this.setupErrorHandling();

      const server = this.app.listen(appConfig.port, () => {
        console.log(`🚀 Steam Market Pulse server running on port ${appConfig.port}`);
        console.log(`📊 API endpoints available at http://localhost:${appConfig.port}/api`);
        console.log(`❤️  Health check: http://localhost:${appConfig.port}/health`);
      });

      // Graceful shutdown
      const gracefulShutdown = async (signal: string) => {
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

    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  }
}

// Start the server
const server = new SteamMarketPulseServer();
server.start().catch(console.error);