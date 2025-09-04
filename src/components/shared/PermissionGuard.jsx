import { usePermissions } from '../../hooks/usePermissions.jsx';

// Permission-based component wrapper
export const PermissionGuard = ({ 
  permission, 
  children, 
  fallback = null,
  showLoading = true 
}) => {
  const { hasPermission, loading } = usePermissions();

  if (loading && showLoading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-sm text-gray-600">Checking permissions...</span>
      </div>
    );
  }

  if (!hasPermission(permission)) {
    return fallback;
  }

  return children;
};

export default PermissionGuard;
