// Audit middleware for tracking user actions and system events
export const auditMiddleware = (store) => (next) => (action) => {
  const stateBefore = store.getState();
  const result = next(action);
  const stateAfter = store.getState();
  
  // Only audit specific action types
  if (shouldAuditAction(action.type)) {
    const auditEntry = createAuditEntry(action, stateBefore, stateAfter);
    logAuditEntry(auditEntry);
  }
  
  return result;
};

const auditableActions = [
  // Authentication
  'auth/loginUser/fulfilled',
  'auth/logoutUser/fulfilled',
  
  // Sales operations
  'sales/createSale/fulfilled',
  'sales/voidSale/fulfilled',
  'sales/processReturn/fulfilled',
  'sales/applyDiscount',
  
  // Inventory operations
  'inventory/createProduct/fulfilled',
  'inventory/updateProduct/fulfilled',
  'inventory/deleteProduct/fulfilled',
  'inventory/updateStockLevel/fulfilled',
  
  // User management
  'permissions/updateUserPermissions/fulfilled',
  
  // Business rules
  'businessRules/createBusinessRule/fulfilled',
  'businessRules/updateBusinessRule/fulfilled',
  'businessRules/activateRule',
  'businessRules/deactivateRule',
  
  // System events
  'userSessions/terminateSession/fulfilled',
  'userSessions/broadcastMessage/fulfilled'
];

const shouldAuditAction = (actionType) => {
  return auditableActions.some(pattern => {
    if (pattern.includes('*')) {
      const regex = new RegExp(pattern.replace('*', '.*'));
      return regex.test(actionType);
    }
    return actionType === pattern;
  });
};

const createAuditEntry = (action, stateBefore, stateAfter) => {
  const user = stateBefore.auth?.user || stateAfter.auth?.user;
  const session = stateBefore.userSessions?.currentSession || stateAfter.userSessions?.currentSession;
  
  return {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    
    // User context
    userId: user?.user_id || 'system',
    username: user?.username || 'system',
    sessionId: session?.id || null,
    
    // Action details
    actionType: action.type,
    actionPayload: sanitizePayload(action.payload),
    
    // State changes
    changes: detectStateChanges(action.type, stateBefore, stateAfter),
    
    // System context
    userAgent: navigator.userAgent,
    ipAddress: null, // Would be filled by backend
    location: session?.location || null,
    
    // Audit metadata
    severity: getAuditSeverity(action.type),
    category: getAuditCategory(action.type),
    description: generateAuditDescription(action, stateBefore, stateAfter)
  };
};

const sanitizePayload = (payload) => {
  if (!payload) return null;
  
  // Remove sensitive information
  const sanitized = { ...payload };
  
  // Remove passwords
  if (sanitized.password) delete sanitized.password;
  if (sanitized.confirmPassword) delete sanitized.confirmPassword;
  
  // Remove tokens
  if (sanitized.token) delete sanitized.token;
  if (sanitized.refreshToken) delete sanitized.refreshToken;
  
  return sanitized;
};

const detectStateChanges = (actionType, stateBefore, stateAfter) => {
  const changes = {};
  
  switch (actionType) {
    case 'sales/createSale/fulfilled': {
      changes.saleCreated = {
        saleId: stateAfter.sales.salesList[0]?.id,
        total: stateAfter.sales.salesList[0]?.total,
        itemCount: stateAfter.sales.salesList[0]?.items?.length
      };
      changes.dailySales = {
        before: stateBefore.sales.dailySummary.totalSales,
        after: stateAfter.sales.dailySummary.totalSales
      };
      break;
    }
      
    case 'inventory/updateStockLevel/fulfilled': {
      const productId = stateAfter.inventory.productList[0]?.id;
      if (productId) {
        changes.stockLevel = {
          productId,
          before: stateBefore.inventory.products[productId]?.quantity,
          after: stateAfter.inventory.products[productId]?.quantity
        };
      }
      break;
    }
      
    case 'auth/loginUser/fulfilled': {
      changes.userLogin = {
        userId: stateAfter.auth.user?.user_id,
        loginTime: stateAfter.auth.loginTime
      };
      break;
    }
      
    case 'sales/applyDiscount': {
      changes.discount = {
        before: stateBefore.sales.currentCart.discount,
        after: stateAfter.sales.currentCart.discount,
        total: {
          before: stateBefore.sales.currentCart.total,
          after: stateAfter.sales.currentCart.total
        }
      };
      break;
    }
  }
  
  return changes;
};

const getAuditSeverity = (actionType) => {
  const highSeverityActions = [
    'auth/loginUser/fulfilled',
    'sales/voidSale/fulfilled',
    'inventory/deleteProduct/fulfilled',
    'businessRules/deactivateRule',
    'userSessions/terminateSession/fulfilled'
  ];
  
  const mediumSeverityActions = [
    'sales/createSale/fulfilled',
    'inventory/updateStockLevel/fulfilled',
    'sales/applyDiscount'
  ];
  
  if (highSeverityActions.includes(actionType)) return 'high';
  if (mediumSeverityActions.includes(actionType)) return 'medium';
  return 'low';
};

const getAuditCategory = (actionType) => {
  if (actionType.startsWith('auth/')) return 'authentication';
  if (actionType.startsWith('sales/')) return 'sales';
  if (actionType.startsWith('inventory/')) return 'inventory';
  if (actionType.startsWith('businessRules/')) return 'business_rules';
  if (actionType.startsWith('userSessions/')) return 'user_management';
  if (actionType.startsWith('permissions/')) return 'permissions';
  return 'system';
};

const generateAuditDescription = (action, stateBefore, stateAfter) => {
  const user = stateAfter.auth?.user?.username || 'System';
  
  switch (action.type) {
    case 'auth/loginUser/fulfilled':
      return `User ${user} logged in successfully`;
      
    case 'auth/logoutUser/fulfilled':
      return `User ${user} logged out`;
      
    case 'sales/createSale/fulfilled': {
      const sale = stateAfter.sales.salesList[0];
      return `Sale created by ${user} - Total: $${sale?.total?.toFixed(2)}, Items: ${sale?.items?.length}`;
    }
      
    case 'sales/voidSale/fulfilled':
      return `Sale voided by ${user} - Sale ID: ${action.payload?.id}`;
      
    case 'inventory/updateStockLevel/fulfilled': {
      const { productId, newQuantity } = action.payload;
      const product = stateAfter.inventory.products[productId];
      return `Stock updated by ${user} - ${product?.name}: ${newQuantity} units`;
    }
      
    case 'sales/applyDiscount': {
      const discountAmount = action.payload.value;
      return `Discount applied by ${user} - Amount: ${discountAmount}`;
    }
      
    case 'businessRules/activateRule':
      return `Business rule activated by ${user} - Rule ID: ${action.payload}`;
      
    case 'businessRules/deactivateRule':
      return `Business rule deactivated by ${user} - Rule ID: ${action.payload}`;
      
    default:
      return `Action performed: ${action.type}`;
  }
};

const logAuditEntry = (auditEntry) => {
  // Log to console in development
  if (import.meta.env.DEV) {
    console.group(`🔍 Audit Log - ${auditEntry.severity.toUpperCase()}`);
    console.log('Action:', auditEntry.actionType);
    console.log('User:', auditEntry.username);
    console.log('Description:', auditEntry.description);
    console.log('Changes:', auditEntry.changes);
    console.log('Full Entry:', auditEntry);
    console.groupEnd();
  }
  
  // In production, send to audit service (offline-aware)
  if (import.meta.env.PROD) {
    sendToAuditService(auditEntry);
  }
  
  // Store locally for offline audit trail
  storeAuditLocally(auditEntry);
};

import { enhancedAPI } from '../../api/index.js';
const sendToAuditService = async (auditEntry) => {
  try {
    await enhancedAPI.mutate('/api/accounts/audit/log/', auditEntry, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: false,
    });
  } catch (error) {
    console.error('Failed to send audit entry to server:', error);
    // Fallback: store in offline queue (local)
    storeAuditLocally(auditEntry, true);
  }
};

const storeAuditLocally = (auditEntry, isFailover = false) => {
  try {
    const storageKey = isFailover ? 'audit_failover' : 'audit_local';
    const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
    
    // Add new entry at the beginning
    existing.unshift(auditEntry);
    
    // Keep only last 100 entries locally
    const trimmed = existing.slice(0, 100);
    
    localStorage.setItem(storageKey, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Failed to store audit entry locally:', error);
  }
};

// Export utility functions for manual audit logging
export const createManualAuditEntry = (description, category = 'manual', severity = 'medium') => {
  return {
    id: `manual_audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    description,
    category,
    severity,
    manual: true
  };
};

export const logManualAudit = (description, category, severity) => {
  const auditEntry = createManualAuditEntry(description, category, severity);
  logAuditEntry(auditEntry);
};

// Export function to retrieve local audit entries
export const getLocalAuditEntries = (limit = 50) => {
  try {
    const local = JSON.parse(localStorage.getItem('audit_local') || '[]');
    const failover = JSON.parse(localStorage.getItem('audit_failover') || '[]');
    
    // Combine and sort by timestamp
    const combined = [...local, ...failover].sort((a, b) => 
      new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    return combined.slice(0, limit);
  } catch (error) {
    console.error('Failed to retrieve local audit entries:', error);
    return [];
  }
};
