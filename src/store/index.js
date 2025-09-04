import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import { combineReducers } from '@reduxjs/toolkit';

// Import slices
import authSlice from './slices/authSlice';
import inventorySlice from './slices/inventorySlice';
import salesSlice from './slices/salesSlice';
import reportsSlice from './slices/reportsSlice';
import userSessionsSlice from './slices/userSessionsSlice';
import businessRulesSlice from './slices/businessRulesSlice';
import permissionsSlice from './slices/permissionsSlice';
import uiSlice from './slices/uiSlice';

// Import middleware
import { realtimeMiddleware } from './middleware/realtimeMiddleware';
import { businessRulesMiddleware } from './middleware/businessRulesMiddleware';
import { auditMiddleware } from './middleware/auditMiddleware';
import { permissionsAutoRefetchMiddleware } from './middleware/permissionsAutoRefetchMiddleware';

// Configure persistence
const persistConfig = {
  key: 'pos-v2-root',
  storage,
  whitelist: [
    'auth', 
    'permissions', 
    'businessRules', 
    'ui'
  ], // Only persist essential state
  blacklist: [
    'inventory', 
    'sales', 
    'reports', 
    'userSessions'
  ] // Don't persist real-time data
};

// Combine reducers
const rootReducer = combineReducers({
  auth: authSlice,
  inventory: inventorySlice,
  sales: salesSlice,
  reports: reportsSlice,
  userSessions: userSessionsSlice,
  businessRules: businessRulesSlice,
  permissions: permissionsSlice,
  ui: uiSlice,
});

// Create persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    })
    .concat(realtimeMiddleware)
  .concat(permissionsAutoRefetchMiddleware)
    .concat(businessRulesMiddleware)
    .concat(auditMiddleware),
  devTools: import.meta.env.DEV,
});

// Create persistor
export const persistor = persistStore(store);

// Export types for TypeScript (if you decide to migrate later)
// export type RootState = ReturnType<typeof store.getState>;
// export type AppDispatch = typeof store.dispatch;

export default store;
