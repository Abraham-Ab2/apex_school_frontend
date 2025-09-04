import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissionNavigation } from '../hooks/usePermissions';

/**
 * PermissionTester - A utility component to test and debug permission mappings
 * This component can be temporarily added to any page to test permission navigation
 */
const PermissionTester = () => {
  const navigate = useNavigate();
  const { 
    userPermissions, 
    loading, 
    error, 
    navigateToPermission,
    getPermissionMappingStatus 
  } = usePermissionNavigation();

  // Get mapping status for debugging
  const mappingStatus = getPermissionMappingStatus();

  if (loading) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 m-4">
        <p className="text-blue-700">Loading permissions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 m-4">
        <p className="text-red-700">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 m-4">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">Permission Navigation Tester</h3>
      
      {/* Mapping Status */}
      <div className="mb-6">
        <h4 className="font-medium text-gray-700 mb-2">Mapping Status:</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-green-100 p-2 rounded">
            <span className="font-medium text-green-800">Mapped: </span>
            <span className="text-green-700">{mappingStatus.mapped.length}</span>
          </div>
          <div className="bg-yellow-100 p-2 rounded">
            <span className="font-medium text-yellow-800">Unmapped: </span>
            <span className="text-yellow-700">{mappingStatus.unmapped.length}</span>
          </div>
          <div className="bg-blue-100 p-2 rounded">
            <span className="font-medium text-blue-800">Total: </span>
            <span className="text-blue-700">{mappingStatus.totalPermissions}</span>
          </div>
        </div>
      </div>

      {/* Mapped Permissions */}
      {mappingStatus.mapped.length > 0 && (
        <div className="mb-6">
          <h4 className="font-medium text-green-700 mb-2">✅ Mapped Permissions:</h4>
          <div className="space-y-2">
            {mappingStatus.mapped.map(({ urlName, route }) => (
              <div key={urlName} className="flex items-center justify-between bg-green-50 p-2 rounded">
                <span className="text-sm font-mono text-green-800">{urlName}</span>
                <span className="text-xs text-green-600">→ {route}</span>
                <button
                  onClick={() => navigateToPermission(urlName, navigate)}
                  className="ml-2 px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                >
                  Test
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unmapped Permissions */}
      {mappingStatus.unmapped.length > 0 && (
        <div className="mb-6">
          <h4 className="font-medium text-yellow-700 mb-2">⚠️ Unmapped Permissions (will use fallback):</h4>
          <div className="space-y-2">
            {mappingStatus.unmapped.map(({ urlName, fallbackRoute }) => (
              <div key={urlName} className="flex items-center justify-between bg-yellow-50 p-2 rounded">
                <span className="text-sm font-mono text-yellow-800">{urlName}</span>
                <span className="text-xs text-yellow-600">→ {fallbackRoute}</span>
                <button
                  onClick={() => navigateToPermission(urlName, navigate)}
                  className="ml-2 px-2 py-1 bg-yellow-600 text-white text-xs rounded hover:bg-yellow-700"
                >
                  Test
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All User Permissions by Category */}
      <div>
        <h4 className="font-medium text-gray-700 mb-2">All User Permissions by Category:</h4>
        {Object.entries(userPermissions).map(([category, permissions]) => (
          <div key={category} className="mb-4">
            <h5 className="font-medium text-gray-600 mb-1">{category}:</h5>
            <div className="space-y-1 ml-4">
              {permissions.map((permission) => (
                <div key={permission.id} className="flex items-center justify-between bg-white p-2 rounded border">
                  <div className="flex items-center space-x-2">
                    <i className={permission.icon_class || 'fas fa-circle'}></i>
                    <span className="text-sm">{permission.label}</span>
                    <span className="text-xs text-gray-500 font-mono">
                      ({permission.component_name})
                    </span>
                  </div>
                  <button
                    onClick={() => navigateToPermission(permission.component_name, navigate)}
                    className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                  >
                    Navigate
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PermissionTester;
