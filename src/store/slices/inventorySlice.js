import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { salesAPI as posAPI } from '../../api/sales.js';

// Async thunks for inventory operations
export const fetchInventory = createAsyncThunk(
  'inventory/fetchInventory',
  async ({ filters = {}, pagination = {} }, { rejectWithValue }) => {
    try {
      const response = await posAPI.getProducts({
        ...filters,
        ...pagination
      });
      return {
        products: response.data || response.results || response,
        totalCount: response.count || response.length || 0,
        pagination: pagination
      };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch inventory');
    }
  }
);

export const createProduct = createAsyncThunk(
  'inventory/createProduct',
  async (productData, { rejectWithValue }) => {
    try {
      const response = await posAPI.createProduct(productData);
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create product');
    }
  }
);

export const updateProduct = createAsyncThunk(
  'inventory/updateProduct',
  async ({ productId, productData }, { rejectWithValue }) => {
    try {
      const response = await posAPI.updateProduct(productId, productData);
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update product');
    }
  }
);

export const deleteProduct = createAsyncThunk(
  'inventory/deleteProduct',
  async (productId, { rejectWithValue }) => {
    try {
      await posAPI.deleteProduct(productId);
      return productId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete product');
    }
  }
);

export const updateStockLevel = createAsyncThunk(
  'inventory/updateStockLevel',
  async ({ productId, quantity, type = 'adjustment', reason }, { rejectWithValue }) => {
    try {
      const response = await posAPI.updateStockLevel(productId, {
        quantity,
        type, // 'adjustment', 'sale', 'purchase', 'return'
        reason
      });
      return {
        productId,
        newQuantity: response.quantity,
        transaction: response.transaction
      };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update stock level');
    }
  }
);

// Real-time stock updates (for multiple user sessions)
export const receiveStockUpdate = createAsyncThunk(
  'inventory/receiveStockUpdate',
  async (stockUpdate) => {
    // This will be called by real-time middleware
    return stockUpdate;
  }
);

// Initial state
const initialState = {
  products: {},
  productList: [],
  categories: [],
  suppliers: [],
  stockMovements: [],
  
  // Real-time updates
  realtimeUpdates: [],
  lastSyncTime: null,
  
  // UI state
  filters: {
    category: '',
    supplier: '',
    lowStock: false,
    outOfStock: false,
    searchTerm: ''
  },
  pagination: {
    page: 1,
    limit: 50,
    totalCount: 0
  },
  sorting: {
    field: 'name',
    direction: 'asc'
  },
  
  // Loading states
  loading: {
    fetch: false,
    create: false,
    update: false,
    delete: false,
    stockUpdate: false
  },
  
  // Error states
  errors: {
    fetch: null,
    create: null,
    update: null,
    delete: null,
    stockUpdate: null
  },
  
  // Low stock alerts
  lowStockAlerts: [],
  stockThresholds: {
    low: 10,
    critical: 5
  }
};

const inventorySlice = createSlice({
  name: 'inventory',
  initialState,
  reducers: {
    // Filters and UI
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = initialState.filters;
    },
    setPagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    setSorting: (state, action) => {
      state.sorting = action.payload;
    },
    
    // Real-time updates
    addRealtimeUpdate: (state, action) => {
      state.realtimeUpdates.unshift(action.payload);
      // Keep only last 100 updates
      state.realtimeUpdates = state.realtimeUpdates.slice(0, 100);
    },
    clearRealtimeUpdates: (state) => {
      state.realtimeUpdates = [];
    },
    
    // Stock alerts
    addLowStockAlert: (state, action) => {
      const exists = state.lowStockAlerts.find(alert => alert.productId === action.payload.productId);
      if (!exists) {
        state.lowStockAlerts.push(action.payload);
      }
    },
    removeLowStockAlert: (state, action) => {
      state.lowStockAlerts = state.lowStockAlerts.filter(
        alert => alert.productId !== action.payload
      );
    },
    
    // Error handling
    clearError: (state, action) => {
      const errorType = action.payload;
      if (state.errors[errorType]) {
        state.errors[errorType] = null;
      }
    },
    
    // Optimistic updates for real-time feel
    optimisticStockUpdate: (state, action) => {
      const { productId, quantity } = action.payload;
      if (state.products[productId]) {
        state.products[productId].quantity = quantity;
      }
      // Update in product list as well
      const productIndex = state.productList.findIndex(p => p.id === productId);
      if (productIndex !== -1) {
        state.productList[productIndex].quantity = quantity;
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch inventory
      .addCase(fetchInventory.pending, (state) => {
        state.loading.fetch = true;
        state.errors.fetch = null;
      })
      .addCase(fetchInventory.fulfilled, (state, action) => {
        state.loading.fetch = false;
        state.productList = action.payload.products;
        state.pagination.totalCount = action.payload.totalCount;
        state.lastSyncTime = new Date().toISOString();
        
        // Update products object for quick lookups
        state.products = {};
        action.payload.products.forEach(product => {
          state.products[product.id] = product;
          
          // Check for low stock alerts
          if (product.quantity <= state.stockThresholds.critical) {
            const alert = {
              productId: product.id,
              productName: product.name,
              currentStock: product.quantity,
              level: 'critical',
              timestamp: new Date().toISOString()
            };
            const exists = state.lowStockAlerts.find(a => a.productId === product.id);
            if (!exists) {
              state.lowStockAlerts.push(alert);
            }
          } else if (product.quantity <= state.stockThresholds.low) {
            const alert = {
              productId: product.id,
              productName: product.name,
              currentStock: product.quantity,
              level: 'low',
              timestamp: new Date().toISOString()
            };
            const exists = state.lowStockAlerts.find(a => a.productId === product.id);
            if (!exists) {
              state.lowStockAlerts.push(alert);
            }
          }
        });
      })
      .addCase(fetchInventory.rejected, (state, action) => {
        state.loading.fetch = false;
        state.errors.fetch = action.payload;
      })
      
      // Create product
      .addCase(createProduct.pending, (state) => {
        state.loading.create = true;
        state.errors.create = null;
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.loading.create = false;
        const newProduct = action.payload;
        state.products[newProduct.id] = newProduct;
        state.productList.unshift(newProduct);
        state.pagination.totalCount += 1;
      })
      .addCase(createProduct.rejected, (state, action) => {
        state.loading.create = false;
        state.errors.create = action.payload;
      })
      
      // Update product
      .addCase(updateProduct.pending, (state) => {
        state.loading.update = true;
        state.errors.update = null;
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        state.loading.update = false;
        const updatedProduct = action.payload;
        state.products[updatedProduct.id] = updatedProduct;
        
        // Update in product list
        const index = state.productList.findIndex(p => p.id === updatedProduct.id);
        if (index !== -1) {
          state.productList[index] = updatedProduct;
        }
      })
      .addCase(updateProduct.rejected, (state, action) => {
        state.loading.update = false;
        state.errors.update = action.payload;
      })
      
      // Delete product
      .addCase(deleteProduct.pending, (state) => {
        state.loading.delete = true;
        state.errors.delete = null;
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.loading.delete = false;
        const productId = action.payload;
        delete state.products[productId];
        state.productList = state.productList.filter(p => p.id !== productId);
        state.pagination.totalCount -= 1;
        
        // Remove any alerts for this product
        state.lowStockAlerts = state.lowStockAlerts.filter(
          alert => alert.productId !== productId
        );
      })
      .addCase(deleteProduct.rejected, (state, action) => {
        state.loading.delete = false;
        state.errors.delete = action.payload;
      })
      
      // Stock level updates
      .addCase(updateStockLevel.pending, (state) => {
        state.loading.stockUpdate = true;
        state.errors.stockUpdate = null;
      })
      .addCase(updateStockLevel.fulfilled, (state, action) => {
        state.loading.stockUpdate = false;
        const { productId, newQuantity, transaction } = action.payload;
        
        // Update product stock
        if (state.products[productId]) {
          state.products[productId].quantity = newQuantity;
        }
        
        // Update in product list
        const productIndex = state.productList.findIndex(p => p.id === productId);
        if (productIndex !== -1) {
          state.productList[productIndex].quantity = newQuantity;
        }
        
        // Add to stock movements
        if (transaction) {
          state.stockMovements.unshift(transaction);
        }
        
        // Update alerts based on new quantity
        const product = state.products[productId];
        if (product) {
          // Remove existing alerts for this product
          state.lowStockAlerts = state.lowStockAlerts.filter(
            alert => alert.productId !== productId
          );
          
          // Add new alert if needed
          if (newQuantity <= state.stockThresholds.critical) {
            state.lowStockAlerts.push({
              productId,
              productName: product.name,
              currentStock: newQuantity,
              level: 'critical',
              timestamp: new Date().toISOString()
            });
          } else if (newQuantity <= state.stockThresholds.low) {
            state.lowStockAlerts.push({
              productId,
              productName: product.name,
              currentStock: newQuantity,
              level: 'low',
              timestamp: new Date().toISOString()
            });
          }
        }
      })
      .addCase(updateStockLevel.rejected, (state, action) => {
        state.loading.stockUpdate = false;
        state.errors.stockUpdate = action.payload;
      })
      
      // Real-time stock updates from other users
      .addCase(receiveStockUpdate.fulfilled, (state, action) => {
        const update = action.payload;
        
        // Update the product
        if (state.products[update.productId]) {
          state.products[update.productId].quantity = update.newQuantity;
        }
        
        // Update in product list
        const productIndex = state.productList.findIndex(p => p.id === update.productId);
        if (productIndex !== -1) {
          state.productList[productIndex].quantity = update.newQuantity;
        }
        
        // Add to real-time updates log
        state.realtimeUpdates.unshift({
          ...update,
          timestamp: new Date().toISOString(),
          source: 'realtime'
        });
      });
  },
});

// Export actions
export const {
  setFilters,
  clearFilters,
  setPagination,
  setSorting,
  addRealtimeUpdate,
  clearRealtimeUpdates,
  addLowStockAlert,
  removeLowStockAlert,
  clearError,
  optimisticStockUpdate
} = inventorySlice.actions;

// Selectors
export const selectInventory = (state) => state.inventory;
export const selectProducts = (state) => state.inventory.products;
export const selectProductList = (state) => state.inventory.productList;
export const selectInventoryLoading = (state) => state.inventory.loading;
export const selectInventoryErrors = (state) => state.inventory.errors;
export const selectLowStockAlerts = (state) => state.inventory.lowStockAlerts;
export const selectRealtimeUpdates = (state) => state.inventory.realtimeUpdates;

// Computed selectors
export const selectFilteredProducts = (state) => {
  const { productList, filters, sorting } = state.inventory;
  let filtered = [...productList];
  
  // Apply filters
  if (filters.searchTerm) {
    const term = filters.searchTerm.toLowerCase();
    filtered = filtered.filter(product => 
      product.name.toLowerCase().includes(term) ||
      product.sku?.toLowerCase().includes(term)
    );
  }
  
  if (filters.category) {
    filtered = filtered.filter(product => product.category === filters.category);
  }
  
  if (filters.supplier) {
    filtered = filtered.filter(product => product.supplier === filters.supplier);
  }
  
  if (filters.lowStock) {
    filtered = filtered.filter(product => product.quantity <= 10);
  }
  
  if (filters.outOfStock) {
    filtered = filtered.filter(product => product.quantity === 0);
  }
  
  // Apply sorting
  filtered.sort((a, b) => {
    const aValue = a[sorting.field];
    const bValue = b[sorting.field];
    
    if (sorting.direction === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });
  
  return filtered;
};

export const selectCriticalStockProducts = (state) => {
  return state.inventory.productList.filter(
    product => product.quantity <= state.inventory.stockThresholds.critical
  );
};

export default inventorySlice.reducer;
