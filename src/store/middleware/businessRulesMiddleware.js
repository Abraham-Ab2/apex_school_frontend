import { logRuleExecution, executeRule } from '../slices/businessRulesSlice';

// Business rules middleware for automatic rule execution
export const businessRulesMiddleware = (store) => (next) => (action) => {
  const result = next(action);
  const state = store.getState();
  const { dispatch } = store;
  
  // Get active business rules
  const activeRules = state.businessRules?.activeRules || {};
  
  // Define rule triggers based on actions
  const ruleTriggers = {
    // Sales-related triggers
    'sales/addItemToCart': ['pricing', 'inventory', 'sales'],
    'sales/createSale/pending': ['sales', 'tax', 'compliance'],
    'sales/applyDiscount': ['pricing', 'sales', 'user'],
    
    // Inventory triggers
    'inventory/updateStockLevel/fulfilled': ['inventory', 'sales'],
    'inventory/createProduct/fulfilled': ['inventory', 'pricing'],
    
    // User/Auth triggers
    'auth/loginUser/fulfilled': ['user', 'compliance'],
    'userSessions/initializeSession': ['user', 'compliance'],
    
    // General triggers
    'ui/addAlert': ['compliance', 'user']
  };
  
  // Check if this action should trigger any rules
  const triggeredCategories = ruleTriggers[action.type] || [];
  
  if (triggeredCategories.length > 0) {
    // Find applicable rules
    const applicableRules = Object.values(activeRules).filter(rule => 
      triggeredCategories.includes(rule.category) &&
      rule.trigger === action.type
    );
    
    // Execute applicable rules
    applicableRules.forEach(rule => {
      executeBusinessRule(dispatch, rule, action, state);
    });
  }
  
  return result;
};

const executeBusinessRule = async (dispatch, rule, triggerAction, state) => {
  const startTime = Date.now();
  
  try {
    // Build execution context
    const context = buildExecutionContext(triggerAction, state, rule);
    
    // Check if rule conditions are met
    if (!evaluateRuleConditions(rule.conditions, context)) {
      return;
    }
    
    // Execute rule actions
    const ruleResult = await executeRuleActions(rule.actions, context, dispatch);
    
    const executionTime = Date.now() - startTime;
    
    // Log successful execution
    dispatch(logRuleExecution({
      ruleId: rule.id,
      ruleName: rule.name,
      triggerAction: triggerAction.type,
      success: true,
      executionTime,
      context: {
        trigger: triggerAction.type,
        payload: triggerAction.payload
      },
      result: ruleResult
    }));
    
  } catch (error) {
    const executionTime = Date.now() - startTime;
    
    // Log failed execution
    dispatch(logRuleExecution({
      ruleId: rule.id,
      ruleName: rule.name,
      triggerAction: triggerAction.type,
      success: false,
      executionTime,
      error: error.message,
      context: {
        trigger: triggerAction.type,
        payload: triggerAction.payload
      }
    }));
    
    console.error(`Business rule execution failed: ${rule.name}`, error);
  }
};

const buildExecutionContext = (triggerAction, state, rule) => {
  const context = {
    // Action context
    action: {
      type: triggerAction.type,
      payload: triggerAction.payload
    },
    
    // Current state context
    user: state.auth.user,
    currentSession: state.userSessions.currentSession,
    currentCart: state.sales.currentCart,
    
    // Time context
    timestamp: new Date().toISOString(),
    date: new Date().toISOString().split('T')[0],
    time: new Date().toLocaleTimeString(),
    dayOfWeek: new Date().getDay(),
    
    // Business context
    dailySummary: state.sales.dailySummary,
    activeSessions: state.userSessions.sessionsList.length,
    lowStockAlerts: state.inventory.lowStockAlerts.length,
    
    // Rule context
    rule: {
      id: rule.id,
      category: rule.category,
      priority: rule.priority
    }
  };
  
  // Add specific context based on action type
  switch (triggerAction.type) {
    case 'sales/addItemToCart': {
      const { productId } = triggerAction.payload;
      context.product = state.inventory.products[productId];
      context.cartTotal = state.sales.currentCart.total;
      context.cartItemCount = state.sales.currentCart.items.length;
      break;
    }
      
    case 'inventory/updateStockLevel/fulfilled': {
      const { productId: stockProductId, newQuantity } = triggerAction.payload;
      context.product = state.inventory.products[stockProductId];
      context.newStockLevel = newQuantity;
      context.lowStockThreshold = state.inventory.stockThresholds.low;
      break;
    }
      
    case 'sales/createSale/pending': {
      context.transaction = state.sales.currentCart;
      context.transactionTotal = state.sales.currentCart.total;
      context.paymentMethod = state.sales.currentCart.paymentMethod;
      break;
    }
  }
  
  return context;
};

const evaluateRuleConditions = (conditions, context) => {
  if (!conditions || conditions.length === 0) {
    return true; // No conditions means always execute
  }
  
  return conditions.every(condition => {
    try {
      return evaluateCondition(condition, context);
    } catch (error) {
      console.error('Error evaluating condition:', condition, error);
      return false;
    }
  });
};

const evaluateCondition = (condition, context) => {
  const { field, operator, value } = condition;
  
  // Get field value from context
  const fieldValue = getFieldValue(field, context);
  
  // Evaluate based on operator
  switch (operator) {
    case 'equals':
      return fieldValue === value;
    case 'not_equals':
      return fieldValue !== value;
    case 'greater_than':
      return fieldValue > value;
    case 'less_than':
      return fieldValue < value;
    case 'greater_than_or_equal':
      return fieldValue >= value;
    case 'less_than_or_equal':
      return fieldValue <= value;
    case 'contains':
      return String(fieldValue).toLowerCase().includes(String(value).toLowerCase());
    case 'starts_with':
      return String(fieldValue).toLowerCase().startsWith(String(value).toLowerCase());
    case 'in':
      return Array.isArray(value) && value.includes(fieldValue);
    case 'not_in':
      return Array.isArray(value) && !value.includes(fieldValue);
    case 'exists':
      return fieldValue !== null && fieldValue !== undefined;
    case 'not_exists':
      return fieldValue === null || fieldValue === undefined;
    default:
      console.warn('Unknown operator:', operator);
      return false;
  }
};

const getFieldValue = (field, context) => {
  // Parse dot notation field paths
  const path = field.split('.');
  let value = context;
  
  for (const key of path) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key];
    } else {
      return undefined;
    }
  }
  
  return value;
};

const executeRuleActions = async (actions, context, dispatch) => {
  const results = [];
  
  for (const action of actions) {
    try {
      const result = await executeRuleAction(action, context, dispatch);
      results.push(result);
    } catch (error) {
      console.error('Error executing rule action:', action, error);
      results.push({ success: false, error: error.message });
    }
  }
  
  return results;
};

const executeRuleAction = async (action, context, dispatch) => {
  const { type, parameters } = action;
  
  switch (type) {
    case 'apply_discount':
      dispatch({
        type: 'sales/applyDiscount',
        payload: {
          type: parameters.discountType || 'percentage',
          value: parameters.value
        }
      });
      return { success: true, action: 'discount_applied', value: parameters.value };
      
    case 'apply_surcharge':
      // Implement surcharge logic
      return { success: true, action: 'surcharge_applied', value: parameters.value };
      
    case 'block_transaction':
      dispatch({
        type: 'ui/addAlert',
        payload: {
          type: 'error',
          title: 'Transaction Blocked',
          message: parameters.reason || 'Transaction blocked by business rule',
          severity: 'high'
        }
      });
      return { success: true, action: 'transaction_blocked', reason: parameters.reason };
      
    case 'require_approval':
      dispatch({
        type: 'ui/addNotification',
        payload: {
          type: 'warning',
          title: 'Approval Required',
          message: parameters.message || 'Manager approval required for this action',
          persistent: true
        }
      });
      return { success: true, action: 'approval_required' };
      
    case 'send_notification':
      dispatch({
        type: 'ui/addNotification',
        payload: {
          type: parameters.notificationType || 'info',
          title: parameters.title,
          message: parameters.message
        }
      });
      return { success: true, action: 'notification_sent' };
      
    case 'update_inventory':
      // Implement inventory update logic
      return { success: true, action: 'inventory_updated' };
      
    case 'log_event':
      console.log('Business Rule Event:', parameters);
      return { success: true, action: 'event_logged' };
      
    case 'escalate_to_manager':
      dispatch({
        type: 'userSessions/addNotification',
        payload: {
          type: 'urgent',
          title: 'Manager Escalation',
          message: parameters.message || 'Situation requires manager attention',
          escalated: true,
          context: context
        }
      });
      return { success: true, action: 'escalated_to_manager' };
      
    case 'apply_tax_exemption':
      // Implement tax exemption logic
      return { success: true, action: 'tax_exemption_applied' };
      
    case 'generate_report':
      dispatch(executeRule({
        ruleId: 'generate_report',
        context: {
          reportType: parameters.reportType,
          parameters: parameters.reportParameters
        }
      }));
      return { success: true, action: 'report_generation_queued' };
      
    default:
      console.warn('Unknown rule action type:', type);
      return { success: false, error: 'Unknown action type' };
  }
};
