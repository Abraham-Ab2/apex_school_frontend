import { createContext } from 'react';

export const PermissionsContext = createContext({
  permissions: [],
  loading: true,
  hasPermission: () => false,
  hasAllPermissions: () => false,
  hasSomePermissions: () => false,
  refreshPermissions: () => {},
  getPermissionsByCategory: () => [],
  getUserPermissions: () => [],
  checkTemplateAccess: () => false,
});
