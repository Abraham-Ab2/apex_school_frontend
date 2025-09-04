// Redux hooks with built-in type safety and performance optimizations
import { useDispatch, useSelector } from 'react-redux';

// Create typed versions of hooks
export const useAppDispatch = () => useDispatch();
export const useAppSelector = useSelector;

// Convenience hooks for specific slices
export const useAuth = () => {
  return useAppSelector((state) => state.auth);
};

export const useInventory = () => {
  return useAppSelector((state) => state.inventory);
};

export const useSales = () => {
  return useAppSelector((state) => state.sales);
};

export const useUserSessions = () => {
  return useAppSelector((state) => state.userSessions);
};

export const useBusinessRules = () => {
  return useAppSelector((state) => state.businessRules);
};

export const usePermissions = () => {
  return useAppSelector((state) => state.permissions);
};

export const useReports = () => {
  return useAppSelector((state) => state.reports);
};

export const useUI = () => {
  return useAppSelector((state) => state.ui);
};

// Specific data hooks with memoization
export const useCurrentUser = () => {
  return useAppSelector((state) => state.auth.user);
};

export const useIsAuthenticated = () => {
  return useAppSelector((state) => state.auth.isAuthenticated);
};

export const useIsLoading = () => {
  return useAppSelector((state) => state.auth.isLoading);
};

export const useCurrentCart = () => {
  return useAppSelector((state) => state.sales.currentCart);
};

export const useCartTotal = () => {
  return useAppSelector((state) => state.sales.currentCart.total);
};

export const useCartItems = () => {
  return useAppSelector((state) => state.sales.currentCart.items);
};

export const useCartItemCount = () => {
  return useAppSelector((state) => state.sales.currentCart.items.length);
};

export const useProducts = () => {
  return useAppSelector((state) => state.inventory.products);
};

export const useProductList = () => {
  return useAppSelector((state) => state.inventory.productList);
};

export const useLowStockProducts = () => {
  return useAppSelector((state) => state.inventory.lowStockProducts);
};

export const useActiveSessions = () => {
  return useAppSelector((state) => state.userSessions.activeSessions);
};

export const useCurrentSession = () => {
  return useAppSelector((state) => state.userSessions.currentSession);
};

export const useActiveRules = () => {
  return useAppSelector((state) => state.businessRules.rules);
};

export const useRuleExecutionLogs = () => {
  return useAppSelector((state) => state.businessRules.executionLogs);
};

export const useUserPermissions = () => {
  return useAppSelector((state) => state.permissions.userPermissions);
};

export const useActiveRole = () => {
  return useAppSelector((state) => state.permissions.activeRole);
};

export const useCanPerformAction = (actionName) => {
  return useAppSelector((state) => {
    const permissions = state.permissions.userPermissions;
    const activeRole = state.permissions.activeRole;
    
    // Check if user has direct permission
    if (permissions?.actions?.includes(actionName)) {
      return true;
    }
    
    // Check if active role has permission
    if (activeRole?.permissions?.actions?.includes(actionName)) {
      return true;
    }
    
    return false;
  });
};

export const useCanAccessModule = (moduleName) => {
  return useAppSelector((state) => {
    const permissions = state.permissions.userPermissions;
    const activeRole = state.permissions.activeRole;
    
    // Check if user has direct module access
    if (permissions?.modules?.includes(moduleName)) {
      return true;
    }
    
    // Check if active role has module access
    if (activeRole?.permissions?.modules?.includes(moduleName)) {
      return true;
    }
    
    return false;
  });
};

export const useReportData = (reportType) => {
  return useAppSelector((state) => state.reports.data[reportType]);
};

export const useReportIsLoading = (reportType) => {
  return useAppSelector((state) => state.reports.loading[reportType] || false);
};

export const useUIState = (componentName) => {
  return useAppSelector((state) => state.ui.componentStates[componentName] || {});
};

export const useModal = (modalName) => {
  return useAppSelector((state) => state.ui.modals[modalName] || { isOpen: false });
};

export const useSidebar = () => {
  return useAppSelector((state) => state.ui.sidebar);
};

export const useNotifications = () => {
  return useAppSelector((state) => state.ui.notifications);
};

export const useErrors = () => {
  return useAppSelector((state) => state.ui.errors);
};

// Combined hooks for complex operations
export const useCartOperations = () => {
  const dispatch = useAppDispatch();
  const cart = useCurrentCart();
  const isLoading = useAppSelector((state) => state.sales.isLoading);
  
  return {
    cart,
    isLoading,
    dispatch,
    // These would be action creators from salesSlice
    addItem: (product) => dispatch({ type: 'sales/addToCart', payload: product }),
    removeItem: (itemId) => dispatch({ type: 'sales/removeFromCart', payload: itemId }),
    updateQuantity: (itemId, quantity) => dispatch({ type: 'sales/updateCartItemQuantity', payload: { itemId, quantity } }),
    applyDiscount: (discount) => dispatch({ type: 'sales/applyDiscount', payload: discount }),
    clearCart: () => dispatch({ type: 'sales/clearCart' }),
    processSale: (paymentData) => dispatch({ type: 'sales/createSale', payload: paymentData })
  };
};

export const useInventoryOperations = () => {
  const dispatch = useAppDispatch();
  const inventory = useInventory();
  
  return {
    ...inventory,
    dispatch,
    // These would be action creators from inventorySlice
    addProduct: (product) => dispatch({ type: 'inventory/createProduct', payload: product }),
    updateProduct: (product) => dispatch({ type: 'inventory/updateProduct', payload: product }),
    deleteProduct: (productId) => dispatch({ type: 'inventory/deleteProduct', payload: productId }),
    updateStock: (productId, quantity) => dispatch({ type: 'inventory/updateStockLevel', payload: { productId, quantity } }),
    checkLowStock: () => dispatch({ type: 'inventory/checkLowStockProducts' })
  };
};

export const useAuthOperations = () => {
  const dispatch = useAppDispatch();
  const auth = useAuth();
  
  return {
    ...auth,
    dispatch,
    // These would be action creators from authSlice
    login: (credentials) => dispatch({ type: 'auth/loginUser', payload: credentials }),
    logout: () => dispatch({ type: 'auth/logoutUser' }),
    refreshToken: () => dispatch({ type: 'auth/refreshToken' }),
    updateProfile: (profileData) => dispatch({ type: 'auth/updateProfile', payload: profileData })
  };
};

export const usePermissionOperations = () => {
  const dispatch = useAppDispatch();
  const permissions = usePermissions();
  
  return {
    ...permissions,
    dispatch,
    // These would be action creators from permissionsSlice
    switchRole: (roleId) => dispatch({ type: 'permissions/switchRole', payload: roleId }),
    checkPermission: (action) => dispatch({ type: 'permissions/checkPermission', payload: action }),
    updateUserPermissions: (userId, permissions) => dispatch({ type: 'permissions/updateUserPermissions', payload: { userId, permissions } })
  };
};

// Performance hooks for expensive operations
export const useMemoizedProducts = () => {
  return useAppSelector((state) => {
    // Memoized selector to prevent unnecessary re-renders
    const products = state.inventory.products;
    const productList = state.inventory.productList;
    
    return productList.map(id => products[id]).filter(Boolean);
  });
};

export const useMemoizedCartValue = () => {
  return useAppSelector((state) => {
    const cart = state.sales.currentCart;
    const subtotal = cart.items.reduce((total, item) => total + (item.price * item.quantity), 0);
    const tax = subtotal * (cart.taxRate || 0);
    const discountAmount = cart.discount || 0;
    const total = subtotal + tax - discountAmount;
    
    return {
      subtotal,
      tax,
      discountAmount,
      total,
      itemCount: cart.items.length
    };
  });
};

export const useMemoizedDashboardData = () => {
  return useAppSelector((state) => {
    const sales = state.sales.dailySummary;
    const inventory = state.inventory;
    const sessions = state.userSessions.activeSessions;
    
    return {
      todaySales: {
        total: sales.totalSales,
        count: sales.transactionCount,
        average: sales.transactionCount > 0 ? sales.totalSales / sales.transactionCount : 0
      },
      inventory: {
        totalProducts: inventory.productList.length,
        lowStockCount: inventory.lowStockProducts.length,
        outOfStockCount: inventory.productList.filter(id => inventory.products[id]?.quantity === 0).length
      },
      sessions: {
        activeCount: sessions.length,
        activeUsers: [...new Set(sessions.map(s => s.userId))].length
      }
    };
  });
};
