import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { posAPI } from '../../api/sales.js';

// Async thunks for sales operations
export const createSale = createAsyncThunk(
  'sales/createSale',
  async (saleData, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const userId = state.auth.user?.user_id;
      
      const response = await posAPI.createTransaction({
        ...saleData,
        cashier_id: userId,
        transaction_type: 'sale',
        timestamp: new Date().toISOString()
      });
      
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create sale');
    }
  }
);

export const fetchSales = createAsyncThunk(
  'sales/fetchSales',
  async ({ filters = {}, pagination = {} }, { rejectWithValue }) => {
    try {
      const response = await posAPI.getTransactions({
        ...filters,
        ...pagination,
        transaction_type: 'sale'
      });
      
      return {
        sales: response.data || response.results || response,
        totalCount: response.count || response.length || 0,
        pagination
      };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch sales');
    }
  }
);

export const voidSale = createAsyncThunk(
  'sales/voidSale',
  async ({ saleId, reason }, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const userId = state.auth.user?.user_id;
      
      const response = await posAPI.voidTransaction(saleId, {
        reason,
        voided_by: userId,
        voided_at: new Date().toISOString()
      });
      
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to void sale');
    }
  }
);

export const processReturn = createAsyncThunk(
  'sales/processReturn',
  async (returnData, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const userId = state.auth.user?.user_id;
      
      const response = await posAPI.createReturn({
        ...returnData,
        processed_by: userId,
        timestamp: new Date().toISOString()
      });
      
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to process return');
    }
  }
);

// Cart management
export const addToCart = createAsyncThunk(
  'sales/addToCart',
  async ({ productId, quantity = 1, customPrice = null }, { getState }) => {
    const state = getState();
    const product = state.inventory.products[productId];
    
    if (!product) {
      throw new Error('Product not found');
    }
    
    if (product.quantity < quantity) {
      throw new Error('Insufficient stock');
    }
    
    return {
      productId,
      product,
      quantity,
      customPrice,
      lineTotal: (customPrice || product.price) * quantity,
      timestamp: new Date().toISOString()
    };
  }
);

// Initial state
const initialState = {
  // Current transaction/cart
  currentCart: {
    items: [],
    subtotal: 0,
    tax: 0,
    discount: 0,
    total: 0,
    customer: null,
    paymentMethod: 'cash',
    notes: ''
  },
  
  // Sales history
  sales: {},
  salesList: [],
  returns: {},
  returnsList: [],
  
  // Real-time sales from other terminals
  realtimeSales: [],
  
  // Daily summary
  dailySummary: {
    totalSales: 0,
    totalTransactions: 0,
    totalReturns: 0,
    averageTicket: 0,
    topProducts: [],
    hourlyBreakdown: []
  },
  
  // Payment tracking
  paymentMethods: {
    cash: { count: 0, total: 0 },
    card: { count: 0, total: 0 },
    digital: { count: 0, total: 0 },
    store_credit: { count: 0, total: 0 }
  },
  
  // Filters and pagination
  filters: {
    dateRange: {
      start: new Date().toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
    },
    cashier: '',
    paymentMethod: '',
    status: 'all', // 'completed', 'voided', 'returned'
    minAmount: '',
    maxAmount: ''
  },
  pagination: {
    page: 1,
    limit: 50,
    totalCount: 0
  },
  
  // Loading states
  loading: {
    createSale: false,
    fetchSales: false,
    voidSale: false,
    processReturn: false,
    addToCart: false
  },
  
  // Error states
  errors: {
    createSale: null,
    fetchSales: null,
    voidSale: null,
    processReturn: null,
    cart: null
  },
  
  // Tax settings
  taxSettings: {
    rate: 0.08, // 8% default
    includedInPrice: false,
    taxExemptCategories: []
  },
  
  // Discount settings
  discountSettings: {
    maxPercentage: 50,
    requiresManagerApproval: 25,
    availableDiscounts: []
  }
};

const salesSlice = createSlice({
  name: 'sales',
  initialState,
  reducers: {
    // Cart management
    addItemToCart: (state, action) => {
      const { productId, product, quantity, customPrice } = action.payload;
      const existingItemIndex = state.currentCart.items.findIndex(
        item => item.productId === productId && item.customPrice === customPrice
      );
      
      if (existingItemIndex >= 0) {
        // Update existing item
        state.currentCart.items[existingItemIndex].quantity += quantity;
        state.currentCart.items[existingItemIndex].lineTotal = 
          (customPrice || product.price) * state.currentCart.items[existingItemIndex].quantity;
      } else {
        // Add new item
        state.currentCart.items.push({
          productId,
          product,
          quantity,
          customPrice,
          unitPrice: customPrice || product.price,
          lineTotal: (customPrice || product.price) * quantity,
          timestamp: new Date().toISOString()
        });
      }
      
      // Recalculate totals
      salesSlice.caseReducers.recalculateCart(state);
    },
    
    removeItemFromCart: (state, action) => {
      const itemIndex = action.payload;
      state.currentCart.items.splice(itemIndex, 1);
      salesSlice.caseReducers.recalculateCart(state);
    },
    
    updateCartItemQuantity: (state, action) => {
      const { itemIndex, quantity } = action.payload;
      if (state.currentCart.items[itemIndex]) {
        state.currentCart.items[itemIndex].quantity = quantity;
        state.currentCart.items[itemIndex].lineTotal = 
          state.currentCart.items[itemIndex].unitPrice * quantity;
        salesSlice.caseReducers.recalculateCart(state);
      }
    },
    
    updateCartItemPrice: (state, action) => {
      const { itemIndex, price } = action.payload;
      if (state.currentCart.items[itemIndex]) {
        state.currentCart.items[itemIndex].unitPrice = price;
        state.currentCart.items[itemIndex].customPrice = price;
        state.currentCart.items[itemIndex].lineTotal = 
          price * state.currentCart.items[itemIndex].quantity;
        salesSlice.caseReducers.recalculateCart(state);
      }
    },
    
    applyDiscount: (state, action) => {
      const { type, value } = action.payload; // type: 'percentage' | 'fixed'
      if (type === 'percentage') {
        state.currentCart.discount = (state.currentCart.subtotal * value) / 100;
      } else {
        state.currentCart.discount = value;
      }
      salesSlice.caseReducers.recalculateCart(state);
    },
    
    setCustomer: (state, action) => {
      state.currentCart.customer = action.payload;
    },
    
    setPaymentMethod: (state, action) => {
      state.currentCart.paymentMethod = action.payload;
    },
    
    setCartNotes: (state, action) => {
      state.currentCart.notes = action.payload;
    },
    
    clearCart: (state) => {
      state.currentCart = initialState.currentCart;
    },
    
    // Calculate cart totals
    recalculateCart: (state) => {
      const subtotal = state.currentCart.items.reduce(
        (sum, item) => sum + item.lineTotal, 0
      );
      
      state.currentCart.subtotal = subtotal;
      
      // Calculate tax (on subtotal minus discount)
      const taxableAmount = Math.max(0, subtotal - state.currentCart.discount);
      state.currentCart.tax = taxableAmount * state.taxSettings.rate;
      
      // Calculate total
      state.currentCart.total = subtotal - state.currentCart.discount + state.currentCart.tax;
    },
    
    // Real-time updates
    addRealtimeSale: (state, action) => {
      state.realtimeSales.unshift(action.payload);
      // Keep only last 50 real-time sales
      state.realtimeSales = state.realtimeSales.slice(0, 50);
      
      // Update daily summary
      state.dailySummary.totalSales += action.payload.total;
      state.dailySummary.totalTransactions += 1;
      
      // Update payment method tracking
      const paymentMethod = action.payload.paymentMethod;
      if (state.paymentMethods[paymentMethod]) {
        state.paymentMethods[paymentMethod].count += 1;
        state.paymentMethods[paymentMethod].total += action.payload.total;
      }
    },
    
    // Filters
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    
    setPagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    
    // Settings
    updateTaxSettings: (state, action) => {
      state.taxSettings = { ...state.taxSettings, ...action.payload };
      // Recalculate current cart with new tax rate
      salesSlice.caseReducers.recalculateCart(state);
    },
    
    updateDiscountSettings: (state, action) => {
      state.discountSettings = { ...state.discountSettings, ...action.payload };
    },
    
    // Error handling
    clearError: (state, action) => {
      const errorType = action.payload;
      if (state.errors[errorType]) {
        state.errors[errorType] = null;
      }
    },
    
    // Daily summary reset
    resetDailySummary: (state) => {
      state.dailySummary = initialState.dailySummary;
      state.paymentMethods = initialState.paymentMethods;
    }
  },
  extraReducers: (builder) => {
    builder
      // Create sale
      .addCase(createSale.pending, (state) => {
        state.loading.createSale = true;
        state.errors.createSale = null;
      })
      .addCase(createSale.fulfilled, (state, action) => {
        state.loading.createSale = false;
        const sale = action.payload;
        
        // Add to sales
        state.sales[sale.id] = sale;
        state.salesList.unshift(sale);
        
        // Update daily summary
        state.dailySummary.totalSales += sale.total;
        state.dailySummary.totalTransactions += 1;
        
        // Update payment method tracking
        const paymentMethod = sale.paymentMethod || 'cash';
        if (state.paymentMethods[paymentMethod]) {
          state.paymentMethods[paymentMethod].count += 1;
          state.paymentMethods[paymentMethod].total += sale.total;
        }
        
        // Clear cart after successful sale
        state.currentCart = initialState.currentCart;
      })
      .addCase(createSale.rejected, (state, action) => {
        state.loading.createSale = false;
        state.errors.createSale = action.payload;
      })
      
      // Fetch sales
      .addCase(fetchSales.pending, (state) => {
        state.loading.fetchSales = true;
        state.errors.fetchSales = null;
      })
      .addCase(fetchSales.fulfilled, (state, action) => {
        state.loading.fetchSales = false;
        state.salesList = action.payload.sales;
        state.pagination.totalCount = action.payload.totalCount;
        
        // Update sales object for quick lookups
        state.sales = {};
        action.payload.sales.forEach(sale => {
          state.sales[sale.id] = sale;
        });
      })
      .addCase(fetchSales.rejected, (state, action) => {
        state.loading.fetchSales = false;
        state.errors.fetchSales = action.payload;
      })
      
      // Void sale
      .addCase(voidSale.pending, (state) => {
        state.loading.voidSale = true;
        state.errors.voidSale = null;
      })
      .addCase(voidSale.fulfilled, (state, action) => {
        state.loading.voidSale = false;
        const voidedSale = action.payload;
        
        // Update in both sales object and list
        state.sales[voidedSale.id] = voidedSale;
        const saleIndex = state.salesList.findIndex(s => s.id === voidedSale.id);
        if (saleIndex !== -1) {
          state.salesList[saleIndex] = voidedSale;
        }
        
        // Update daily summary (subtract voided amount)
        state.dailySummary.totalSales -= voidedSale.total;
        state.dailySummary.totalTransactions -= 1;
      })
      .addCase(voidSale.rejected, (state, action) => {
        state.loading.voidSale = false;
        state.errors.voidSale = action.payload;
      })
      
      // Process return
      .addCase(processReturn.pending, (state) => {
        state.loading.processReturn = true;
        state.errors.processReturn = null;
      })
      .addCase(processReturn.fulfilled, (state, action) => {
        state.loading.processReturn = false;
        const returnTransaction = action.payload;
        
        // Add to returns
        state.returns[returnTransaction.id] = returnTransaction;
        state.returnsList.unshift(returnTransaction);
        
        // Update daily summary
        state.dailySummary.totalReturns += returnTransaction.total;
      })
      .addCase(processReturn.rejected, (state, action) => {
        state.loading.processReturn = false;
        state.errors.processReturn = action.payload;
      })
      
      // Add to cart
      .addCase(addToCart.pending, (state) => {
        state.loading.addToCart = true;
        state.errors.cart = null;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.loading.addToCart = false;
        salesSlice.caseReducers.addItemToCart(state, action);
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.loading.addToCart = false;
        state.errors.cart = action.error.message;
      });
  },
});

// Export actions
export const {
  addItemToCart,
  removeItemFromCart,
  updateCartItemQuantity,
  updateCartItemPrice,
  applyDiscount,
  setCustomer,
  setPaymentMethod,
  setCartNotes,
  clearCart,
  recalculateCart,
  addRealtimeSale,
  setFilters,
  setPagination,
  updateTaxSettings,
  updateDiscountSettings,
  clearError,
  resetDailySummary
} = salesSlice.actions;

// Selectors
export const selectSales = (state) => state.sales;
export const selectCurrentCart = (state) => state.sales.currentCart;
export const selectSalesList = (state) => state.sales.salesList;
export const selectSalesLoading = (state) => state.sales.loading;
export const selectSalesErrors = (state) => state.sales.errors;
export const selectDailySummary = (state) => state.sales.dailySummary;
export const selectPaymentMethods = (state) => state.sales.paymentMethods;

// Computed selectors
export const selectCartTotal = (state) => state.sales.currentCart.total;
export const selectCartItemCount = (state) => 
  state.sales.currentCart.items.reduce((count, item) => count + item.quantity, 0);

export const selectTodaysSales = (state) => {
  const today = new Date().toISOString().split('T')[0];
  return state.sales.salesList.filter(sale => 
    sale.timestamp && sale.timestamp.startsWith(today)
  );
};

export default salesSlice.reducer;
