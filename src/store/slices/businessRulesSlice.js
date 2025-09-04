import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { salesAPI as posAPI } from '../../api/sales.js';

// Async thunks for business rules management
export const fetchBusinessRules = createAsyncThunk(
  'businessRules/fetchBusinessRules',
  async (_, { rejectWithValue }) => {
    try {
      const response = await posAPI.getBusinessRules();
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch business rules');
    }
  }
);

export const createBusinessRule = createAsyncThunk(
  'businessRules/createBusinessRule',
  async (ruleData, { rejectWithValue }) => {
    try {
      const response = await posAPI.createBusinessRule(ruleData);
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create business rule');
    }
  }
);

export const updateBusinessRule = createAsyncThunk(
  'businessRules/updateBusinessRule',
  async ({ ruleId, ruleData }, { rejectWithValue }) => {
    try {
      const response = await posAPI.updateBusinessRule(ruleId, ruleData);
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update business rule');
    }
  }
);

export const executeRule = createAsyncThunk(
  'businessRules/executeRule',
  async ({ ruleId, context }, { rejectWithValue }) => {
    try {
      const response = await posAPI.executeBusinessRule(ruleId, context);
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to execute business rule');
    }
  }
);

// Initial state
const initialState = {
  // Rule definitions
  rules: {},
  rulesList: [],
  ruleCategories: [],
  
  // Rule execution
  executionHistory: [],
  executionResults: {},
  activeRules: {},
  
  // Rule types and their configurations
  ruleTypes: {
    // Pricing rules
    pricing: {
      discountRules: [],
      surchargeRules: [],
      tieredPricing: [],
      bundleRules: []
    },
    
    // Inventory rules
    inventory: {
      stockValidation: [],
      autoReorder: [],
      stockMovement: [],
      expirationRules: []
    },
    
    // Sales rules
    sales: {
      transactionLimits: [],
      paymentRules: [],
      refundRules: [],
      loyaltyRules: []
    },
    
    // User/Permission rules
    user: {
      accessRules: [],
      approvalRules: [],
      escalationRules: [],
      auditRules: []
    },
    
    // Tax rules
    tax: {
      taxCalculation: [],
      exemptionRules: [],
      jurisdictionRules: []
    },
    
    // Compliance rules
    compliance: {
      reportingRules: [],
      dataRetention: [],
      securityRules: [],
      auditTrail: []
    }
  },
  
  // Rule engine configuration
  engineConfig: {
    enableLogging: true,
    enableCaching: true,
    maxExecutionTime: 5000, // milliseconds
    defaultPriority: 100,
    conflictResolution: 'priority', // 'priority', 'first', 'last'
  },
  
  // Rule conditions and actions
  availableConditions: [
    'product.category',
    'product.price',
    'product.quantity',
    'customer.type',
    'customer.loyalty_level',
    'transaction.total',
    'transaction.time',
    'transaction.items_count',
    'user.role',
    'user.permissions',
    'date.current',
    'date.day_of_week',
    'inventory.stock_level',
    'sales.daily_total'
  ],
  
  availableActions: [
    'apply_discount',
    'apply_surcharge',
    'block_transaction',
    'require_approval',
    'send_notification',
    'update_inventory',
    'log_event',
    'escalate_to_manager',
    'apply_tax_exemption',
    'generate_report'
  ],
  
  // Rule validation
  validationResults: {},
  
  // Rule performance metrics
  performance: {
    averageExecutionTime: 0,
    totalExecutions: 0,
    successRate: 0,
    errorRate: 0,
    slowRules: []
  },
  
  // Loading states
  loading: {
    fetch: false,
    create: false,
    update: false,
    execute: false,
    validate: false
  },
  
  // Error states
  errors: {
    fetch: null,
    create: null,
    update: null,
    execute: null,
    validation: null
  }
};

const businessRulesSlice = createSlice({
  name: 'businessRules',
  initialState,
  reducers: {
    // Rule management
    addRule: (state, action) => {
      const rule = action.payload;
      state.rules[rule.id] = rule;
      state.rulesList.push(rule);
      
      // Add to appropriate category
      const category = rule.category || 'general';
      if (!state.ruleTypes[category]) {
        state.ruleTypes[category] = [];
      }
      state.ruleTypes[category].push(rule);
    },
    
    removeRule: (state, action) => {
      const ruleId = action.payload;
      const rule = state.rules[ruleId];
      
      if (rule) {
        // Remove from rules
        delete state.rules[ruleId];
        state.rulesList = state.rulesList.filter(r => r.id !== ruleId);
        
        // Remove from category
        const category = rule.category || 'general';
        if (state.ruleTypes[category]) {
          state.ruleTypes[category] = state.ruleTypes[category].filter(r => r.id !== ruleId);
        }
        
        // Remove from active rules
        delete state.activeRules[ruleId];
      }
    },
    
    activateRule: (state, action) => {
      const ruleId = action.payload;
      const rule = state.rules[ruleId];
      
      if (rule) {
        state.activeRules[ruleId] = {
          ...rule,
          activatedAt: new Date().toISOString(),
          status: 'active'
        };
        
        // Update rule status
        state.rules[ruleId].status = 'active';
        const ruleIndex = state.rulesList.findIndex(r => r.id === ruleId);
        if (ruleIndex !== -1) {
          state.rulesList[ruleIndex].status = 'active';
        }
      }
    },
    
    deactivateRule: (state, action) => {
      const ruleId = action.payload;
      
      if (state.activeRules[ruleId]) {
        delete state.activeRules[ruleId];
        
        // Update rule status
        if (state.rules[ruleId]) {
          state.rules[ruleId].status = 'inactive';
        }
        const ruleIndex = state.rulesList.findIndex(r => r.id === ruleId);
        if (ruleIndex !== -1) {
          state.rulesList[ruleIndex].status = 'inactive';
        }
      }
    },
    
    // Rule execution
    logRuleExecution: (state, action) => {
      const execution = {
        id: Date.now().toString(),
        ...action.payload,
        timestamp: new Date().toISOString()
      };
      
      state.executionHistory.unshift(execution);
      // Keep only last 1000 executions
      state.executionHistory = state.executionHistory.slice(0, 1000);
      
      // Update performance metrics
      state.performance.totalExecutions += 1;
      
      if (execution.success) {
        state.performance.successRate = 
          (state.performance.successRate * (state.performance.totalExecutions - 1) + 1) / 
          state.performance.totalExecutions;
      } else {
        state.performance.errorRate = 
          (state.performance.errorRate * (state.performance.totalExecutions - 1) + 1) / 
          state.performance.totalExecutions;
      }
      
      // Update average execution time
      if (execution.executionTime) {
        state.performance.averageExecutionTime = 
          (state.performance.averageExecutionTime * (state.performance.totalExecutions - 1) + 
           execution.executionTime) / state.performance.totalExecutions;
        
        // Track slow rules
        if (execution.executionTime > state.engineConfig.maxExecutionTime * 0.8) {
          const slowRule = state.performance.slowRules.find(r => r.ruleId === execution.ruleId);
          if (slowRule) {
            slowRule.count += 1;
            slowRule.averageTime = (slowRule.averageTime + execution.executionTime) / 2;
          } else {
            state.performance.slowRules.push({
              ruleId: execution.ruleId,
              ruleName: execution.ruleName,
              count: 1,
              averageTime: execution.executionTime
            });
          }
        }
      }
    },
    
    storeExecutionResult: (state, action) => {
      const { executionId, result } = action.payload;
      state.executionResults[executionId] = result;
    },
    
    // Rule validation
    validateRule: (state, action) => {
      const { ruleId, validationResult } = action.payload;
      state.validationResults[ruleId] = {
        ...validationResult,
        timestamp: new Date().toISOString()
      };
    },
    
    // Engine configuration
    updateEngineConfig: (state, action) => {
      state.engineConfig = { ...state.engineConfig, ...action.payload };
    },
    
    // Rule conditions and actions
    addCustomCondition: (state, action) => {
      const condition = action.payload;
      if (!state.availableConditions.includes(condition)) {
        state.availableConditions.push(condition);
      }
    },
    
    addCustomAction: (state, action) => {
      const action_type = action.payload;
      if (!state.availableActions.includes(action_type)) {
        state.availableActions.push(action_type);
      }
    },
    
    // Error handling
    clearError: (state, action) => {
      const errorType = action.payload;
      if (state.errors[errorType]) {
        state.errors[errorType] = null;
      }
    },
    
    // Performance monitoring
    resetPerformanceMetrics: (state) => {
      state.performance = initialState.performance;
      state.executionHistory = [];
    },
    
    // Rule conflict resolution
    resolveRuleConflict: (state, action) => {
      const { conflictId, resolution } = action.payload;
      // Handle rule conflicts based on engine configuration
      // This would be implemented based on specific conflict resolution strategies
      console.log(`Resolving conflict ${conflictId} with resolution:`, resolution);
      // Implementation would update state based on resolution strategy
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch business rules
      .addCase(fetchBusinessRules.pending, (state) => {
        state.loading.fetch = true;
        state.errors.fetch = null;
      })
      .addCase(fetchBusinessRules.fulfilled, (state, action) => {
        state.loading.fetch = false;
        const rules = action.payload;
        
        // Update rules
        state.rules = {};
        state.rulesList = rules;
        
        // Organize by categories
        const ruleTypes = { ...initialState.ruleTypes };
        
        rules.forEach(rule => {
          state.rules[rule.id] = rule;
          
          const category = rule.category || 'general';
          if (!ruleTypes[category]) {
            ruleTypes[category] = [];
          }
          ruleTypes[category].push(rule);
          
          // Add to active rules if enabled
          if (rule.status === 'active') {
            state.activeRules[rule.id] = rule;
          }
        });
        
        state.ruleTypes = ruleTypes;
      })
      .addCase(fetchBusinessRules.rejected, (state, action) => {
        state.loading.fetch = false;
        state.errors.fetch = action.payload;
      })
      
      // Create business rule
      .addCase(createBusinessRule.pending, (state) => {
        state.loading.create = true;
        state.errors.create = null;
      })
      .addCase(createBusinessRule.fulfilled, (state, action) => {
        state.loading.create = false;
        businessRulesSlice.caseReducers.addRule(state, action);
      })
      .addCase(createBusinessRule.rejected, (state, action) => {
        state.loading.create = false;
        state.errors.create = action.payload;
      })
      
      // Update business rule
      .addCase(updateBusinessRule.pending, (state) => {
        state.loading.update = true;
        state.errors.update = null;
      })
      .addCase(updateBusinessRule.fulfilled, (state, action) => {
        state.loading.update = false;
        const updatedRule = action.payload;
        
        // Update rule
        state.rules[updatedRule.id] = updatedRule;
        const ruleIndex = state.rulesList.findIndex(r => r.id === updatedRule.id);
        if (ruleIndex !== -1) {
          state.rulesList[ruleIndex] = updatedRule;
        }
        
        // Update in category
        const category = updatedRule.category || 'general';
        if (state.ruleTypes[category]) {
          const categoryIndex = state.ruleTypes[category].findIndex(r => r.id === updatedRule.id);
          if (categoryIndex !== -1) {
            state.ruleTypes[category][categoryIndex] = updatedRule;
          }
        }
        
        // Update active rules if applicable
        if (updatedRule.status === 'active') {
          state.activeRules[updatedRule.id] = updatedRule;
        } else {
          delete state.activeRules[updatedRule.id];
        }
      })
      .addCase(updateBusinessRule.rejected, (state, action) => {
        state.loading.update = false;
        state.errors.update = action.payload;
      })
      
      // Execute rule
      .addCase(executeRule.pending, (state) => {
        state.loading.execute = true;
        state.errors.execute = null;
      })
      .addCase(executeRule.fulfilled, (state, action) => {
        state.loading.execute = false;
        const result = action.payload;
        
        // Store execution result
        businessRulesSlice.caseReducers.storeExecutionResult(state, {
          payload: {
            executionId: result.executionId,
            result: result
          }
        });
        
        // Log execution
        businessRulesSlice.caseReducers.logRuleExecution(state, {
          payload: {
            ruleId: result.ruleId,
            ruleName: result.ruleName,
            success: result.success,
            executionTime: result.executionTime,
            context: result.context,
            result: result.result
          }
        });
      })
      .addCase(executeRule.rejected, (state, action) => {
        state.loading.execute = false;
        state.errors.execute = action.payload;
      });
  },
});

// Export actions
export const {
  addRule,
  removeRule,
  activateRule,
  deactivateRule,
  logRuleExecution,
  storeExecutionResult,
  validateRule,
  updateEngineConfig,
  addCustomCondition,
  addCustomAction,
  clearError,
  resetPerformanceMetrics,
  resolveRuleConflict
} = businessRulesSlice.actions;

// Selectors
export const selectBusinessRules = (state) => state.businessRules;
export const selectRules = (state) => state.businessRules.rulesList;
export const selectActiveRules = (state) => state.businessRules.activeRules;
export const selectRuleTypes = (state) => state.businessRules.ruleTypes;
export const selectExecutionHistory = (state) => state.businessRules.executionHistory;
export const selectPerformance = (state) => state.businessRules.performance;
export const selectEngineConfig = (state) => state.businessRules.engineConfig;

// Computed selectors
export const selectRulesByCategory = (state) => (category) => {
  return state.businessRules.ruleTypes[category] || [];
};

export const selectRuleById = (state) => (ruleId) => {
  return state.businessRules.rules[ruleId];
};

export const selectActiveRulesByPriority = (state) => {
  return Object.values(state.businessRules.activeRules)
    .sort((a, b) => (b.priority || 100) - (a.priority || 100));
};

export const selectRecentExecutions = (state) => (limit = 20) => {
  return state.businessRules.executionHistory.slice(0, limit);
};

export const selectSlowRules = (state) => {
  return state.businessRules.performance.slowRules
    .sort((a, b) => b.averageTime - a.averageTime);
};

export default businessRulesSlice.reducer;
