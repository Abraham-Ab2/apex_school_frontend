import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getUserRole } from '../../utils/dashboardUtils';
import AdministratorDashboard from '../dashboards/AdministratorDashboard';
import DirectorDashboard from '../dashboards/DirectorDashboard';
import ManagerDashboard from '../dashboards/ManagerDashboard';
import SellerDashboard from '../dashboards/SellerDashboard';
import DefaultDashboard from '../dashboards/DefaultDashboard';

const RoleBasedDashboard = () => {
  const { user } = useAuth();

  // Debug logging to understand user structure
  console.log('RoleBasedDashboard - User object:', user);
  console.log('RoleBasedDashboard - User profile:', user?.profile);
  console.log('RoleBasedDashboard - User role:', user?.profile?.role);
  console.log('RoleBasedDashboard - Role type:', typeof user?.profile?.role);

  const userRole = getUserRole(user);
  console.log('RoleBasedDashboard - Determined role:', userRole);

  // Render appropriate dashboard based on user role
  switch (userRole) {
    case 'administrator':
      return <AdministratorDashboard />;
    case 'director':
      return <DirectorDashboard />;
    case 'manager':
      return <ManagerDashboard />;
    case 'seller':
      return <SellerDashboard />;
    default:
      return <DefaultDashboard />;
  }
};

export default RoleBasedDashboard;
