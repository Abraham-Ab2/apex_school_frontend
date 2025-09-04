// TypeScript type definitions for API responses and requests

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined: string;
  last_login?: string;
}

export interface Profile {
  id: number;
  user: User;
  phone?: string;
  address?: string;
  profile_pic?: string;
  role?: Role;
  status: 'active' | 'inactive' | 'suspended';
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: number;
  name: string;
  description?: string;
  permissions: Permission[];
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: number;
  name: string;
  component_name?: string;
  url_name?: string;
  description?: string;
  category?: PermissionCategory;
}

export interface PermissionCategory {
  id: number;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

// Authentication types
export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
  profile?: Profile;
  message?: string;
}

// Sales and POS types
export interface Product {
  id: number;
  name: string;
  sku: string;
  barcode?: string;
  price: number;
  cost?: number;
  quantity: number;
  category?: ProductCategory;
  description?: string;
  image?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: number;
  transaction_type: 'sale' | 'return' | 'exchange';
  items: TransactionItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  payment_method: 'cash' | 'card' | 'mobile' | 'other';
  cashier: User;
  customer?: Customer;
  timestamp: string;
  notes?: string;
  status: 'completed' | 'pending' | 'cancelled';
}

export interface TransactionItem {
  id: number;
  product: Product;
  quantity: number;
  unit_price: number;
  total_price: number;
  discount?: number;
}

export interface Customer {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  created_at: string;
  updated_at: string;
}

// Reports types
export interface SalesReport {
  period: string;
  total_sales: number;
  total_transactions: number;
  average_transaction: number;
  top_products: TopProduct[];
  sales_by_hour: HourlySales[];
  sales_by_day: DailySales[];
}

export interface TopProduct {
  product: Product;
  quantity_sold: number;
  revenue: number;
}

export interface HourlySales {
  hour: number;
  sales: number;
  transactions: number;
}

export interface DailySales {
  date: string;
  sales: number;
  transactions: number;
}

export interface InventoryReport {
  total_products: number;
  total_value: number;
  low_stock_items: Product[];
  out_of_stock_items: Product[];
  top_selling_items: TopProduct[];
}

export interface StaffPerformance {
  user: User;
  total_sales: number;
  total_transactions: number;
  average_transaction: number;
  period: string;
}

// API Response wrappers
export interface ApiResponse<T> {
  data: T;
  message?: string;
  status: number;
}

export interface PaginatedResponse<T> {
  results: T[];
  count: number;
  next?: string;
  previous?: string;
}

// API Options
export interface ApiOptions {
  useCache?: boolean;
  cacheKey?: string;
  queueWhenOffline?: boolean;
  optimisticUpdate?: boolean;
}

// Enhanced API method signatures
export interface EnhancedAPIMethod {
  get<T>(endpoint: string, options?: ApiOptions): Promise<T>;
  mutate<T>(endpoint: string, data: any, method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE', options?: ApiOptions): Promise<T>;
}

// Form data types
export interface ProfileFormData {
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
  role?: number;
  profile_pic?: File;
  status?: 'active' | 'inactive' | 'suspended';
}

export interface ProductFormData {
  name: string;
  sku: string;
  barcode?: string;
  price: number;
  cost?: number;
  quantity: number;
  category?: number;
  description?: string;
  image?: File;
  is_active?: boolean;
}

export interface TransactionFormData {
  items: {
    product_id: number;
    quantity: number;
    unit_price: number;
  }[];
  payment_method: 'cash' | 'card' | 'mobile' | 'other';
  customer_id?: number;
  discount?: number;
  notes?: string;
}

// Error types
export interface ApiError {
  message: string;
  status?: number;
  field_errors?: Record<string, string[]>;
  non_field_errors?: string[];
}

// Cache types
export interface CacheData<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

// Sync Manager types
export interface QueuedOperation {
  id: string;
  type: string;
  endpoint: string;
  method: string;
  data: any;
  timestamp: number;
  retries: number;
}

export interface SyncStatus {
  isOnline: boolean;
  syncInProgress: boolean;
  queueLength: number;
  lastSyncTime?: number;
}

// Permission check types
export interface PermissionCheck {
  permission: string;
  hasPermission: boolean;
}

export interface BulkPermissionCheck {
  permissions: string[];
  results: Record<string, boolean>;
  hasAll: boolean;
  hasAny: boolean;
}
