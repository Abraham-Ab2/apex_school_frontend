import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { queryKeys, staleTimeConfig, refetchIntervals } from '../lib/queryClient';
import { api } from '../api/index.js';

// ============================================================================
// INVENTORY QUERIES
// ============================================================================

/**
 * Fetch all products with caching and real-time updates
 */
export const useProducts = (filters = {}) => {
  return useQuery({
    queryKey: queryKeys.inventory.products(),
    queryFn: async () => {
      const response = await api.get('/inventory/products/', { params: filters });
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
    refetchInterval: refetchIntervals.normal,
    refetchOnWindowFocus: true,
  });
};

/**
 * Fetch a single product by ID
 */
export const useProduct = (productId) => {
  return useQuery({
    queryKey: queryKeys.inventory.product(productId),
    queryFn: async () => {
      const response = await api.get(`/inventory/products/${productId}/`);
      return response.data;
    },
    enabled: !!productId, // Only run if productId exists
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch low stock products with real-time updates
 */
export const useLowStockProducts = () => {
  return useQuery({
    queryKey: queryKeys.inventory.lowStock(),
    queryFn: async () => {
      const response = await api.get('/inventory/products/low-stock/');
      return response.data;
    },
    staleTime: staleTimeConfig.realTime,
    refetchInterval: refetchIntervals.critical, // Update every 30 seconds
    refetchOnWindowFocus: true,
  });
};

/**
 * Search products with debounced queries
 */
export const useProductSearch = (searchQuery, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.inventory.search(searchQuery),
    queryFn: async () => {
      if (!searchQuery || searchQuery.length < 2) return [];
      const response = await api.get('/inventory/products/search/', {
        params: { q: searchQuery }
      });
      return response.data;
    },
    enabled: enabled && searchQuery && searchQuery.length >= 2,
    staleTime: staleTimeConfig.frequent,
  });
};

/**
 * Fetch product categories
 */
export const useProductCategories = () => {
  return useQuery({
    queryKey: queryKeys.inventory.categories(),
    queryFn: async () => {
      const response = await api.get('/inventory/categories/');
      return response.data;
    },
    staleTime: staleTimeConfig.static, // Categories change infrequently
  });
};

// ============================================================================
// INVENTORY MUTATIONS
// ============================================================================

/**
 * Create a new product
 */
export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async (productData) => {
      const response = await api.post('/inventory/products/', productData);
      return response.data;
    },
    onSuccess: (newProduct) => {
      // Invalidate and refetch products list
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.products() });
      
      // Optionally update Redux store for immediate UI updates
      dispatch({ 
        type: 'inventory/productCreated', 
        payload: newProduct 
      });
      
      // Show success notification
      console.log('Product created successfully:', newProduct);
    },
    onError: (error) => {
      console.error('Failed to create product:', error);
      // You can dispatch an error action to Redux here
      dispatch({ 
        type: 'ui/showNotification', 
        payload: { 
          type: 'error', 
          message: 'Failed to create product' 
        }
      });
    },
  });
};

/**
 * Update an existing product
 */
export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async ({ productId, updates }) => {
      const response = await api.patch(`/inventory/products/${productId}/`, updates);
      return response.data;
    },
    onSuccess: (updatedProduct) => {
      // Update the specific product in cache
      queryClient.setQueryData(
        queryKeys.inventory.product(updatedProduct.id),
        updatedProduct
      );
      
      // Invalidate products list to ensure consistency
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.products() });
      
      // Update Redux if needed
      dispatch({ 
        type: 'inventory/productUpdated', 
        payload: updatedProduct 
      });
    },
    onError: (error) => {
      console.error('Failed to update product:', error);
    },
  });
};

/**
 * Delete a product
 */
export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async (productId) => {
      await api.delete(`/inventory/products/${productId}/`);
      return productId;
    },
    onSuccess: (deletedProductId) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: queryKeys.inventory.product(deletedProductId) });
      
      // Invalidate products list
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.products() });
      
      // Update Redux
      dispatch({ 
        type: 'inventory/productDeleted', 
        payload: deletedProductId 
      });
    },
    onError: (error) => {
      console.error('Failed to delete product:', error);
    },
  });
};

/**
 * Update stock level with optimistic updates
 */
export const useUpdateStockLevel = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async ({ productId, newQuantity, reason }) => {
      const response = await api.patch(`/inventory/products/${productId}/stock/`, {
        quantity: newQuantity,
        reason: reason || 'Manual adjustment'
      });
      return response.data;
    },
    
    // Optimistic update - immediately update UI before server responds
    onMutate: async ({ productId, newQuantity }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.inventory.product(productId) });
      
      // Snapshot the previous value
      const previousProduct = queryClient.getQueryData(queryKeys.inventory.product(productId));
      
      // Optimistically update to the new value
      if (previousProduct) {
        queryClient.setQueryData(queryKeys.inventory.product(productId), {
          ...previousProduct,
          quantity: newQuantity,
        });
      }
      
      // Return a context object with the snapshotted value
      return { previousProduct };
    },
    
    onSuccess: (updatedProduct) => {
      // Update cache with server response
      queryClient.setQueryData(
        queryKeys.inventory.product(updatedProduct.id),
        updatedProduct
      );
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.products() });
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.lowStock() });
      
      // Update Redux for real-time notifications
      dispatch({ 
        type: 'inventory/stockLevelUpdated', 
        payload: updatedProduct 
      });
    },
    
    onError: (error, variables, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousProduct) {
        queryClient.setQueryData(
          queryKeys.inventory.product(variables.productId),
          context.previousProduct
        );
      }
      
      console.error('Failed to update stock level:', error);
      dispatch({ 
        type: 'ui/showNotification', 
        payload: { 
          type: 'error', 
          message: 'Failed to update stock level' 
        }
      });
    },
    
    // Always refetch after error or success
    onSettled: (data, error, { productId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.product(productId) });
    },
  });
};

/**
 * Bulk update multiple products
 */
export const useBulkUpdateProducts = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async (updates) => {
      const response = await api.post('/inventory/products/bulk-update/', { updates });
      return response.data;
    },
    onSuccess: (updatedProducts) => {
      // Invalidate all inventory queries to ensure consistency
      queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all });
      
      // Update Redux
      dispatch({ 
        type: 'inventory/bulkProductsUpdated', 
        payload: updatedProducts 
      });
    },
    onError: (error) => {
      console.error('Failed to bulk update products:', error);
    },
  });
};

// ============================================================================
// PREFETCHING UTILITIES
// ============================================================================

/**
 * Prefetch product data for better UX
 */
export const usePrefetchProduct = () => {
  const queryClient = useQueryClient();
  
  return (productId) => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.inventory.product(productId),
      queryFn: async () => {
        const response = await api.get(`/inventory/products/${productId}/`);
        return response.data;
      },
      staleTime: staleTimeConfig.normal,
    });
  };
};

/**
 * Background sync for inventory data
 */
export const useInventoryBackgroundSync = () => {
  const queryClient = useQueryClient();
  
  // Periodically sync critical inventory data
  const syncInventory = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.inventory.products() });
    queryClient.invalidateQueries({ queryKey: queryKeys.inventory.lowStock() });
  };
  
  return { syncInventory };
};
