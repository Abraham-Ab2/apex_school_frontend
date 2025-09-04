import DashboardRedirect from '../components/shared/DashboardRedirect';
import AdministratorDashboard from '../components/dashboards/AdministratorDashboard';
import DirectorDashboard from '../components/dashboards/DirectorDashboard';
import ManagerDashboard from '../components/dashboards/ManagerDashboard';
import SellerDashboard from '../components/dashboards/SellerDashboard';
import ProjectOfficerDashboard from '../components/dashboards/ProjectOfficerDashboard';
import DefaultDashboard from '../components/dashboards/DefaultDashboard';
import { AuthRoute, RoleRoute } from './ProtectedRoutes';
import { ROUTES } from './routeConfig';

/**
 * Dashboard related routes
 * Includes main dashboard redirect and role-specific dashboards
 */
export const DashboardRoutes = () => (
  <>
    {/* Protected dashboard route - redirects to role-specific dashboard */}
    <AuthRoute 
      path={ROUTES.DASHBOARD}
      element={<DashboardRedirect />}
    />

    {/* Role-specific dashboard routes */}
    <RoleRoute 
      path={ROUTES.DASHBOARD_ADMINISTRATOR}
      element={<AdministratorDashboard />}
      role="administrator"
    />
    
    <RoleRoute 
      path={ROUTES.DASHBOARD_DIRECTOR}
      element={<DirectorDashboard />}
      role="director"
    />
    
    <RoleRoute 
      path={ROUTES.DASHBOARD_MANAGER}
      element={<ManagerDashboard />}
      role="manager"
    />
    
    <RoleRoute 
      path={ROUTES.DASHBOARD_SELLER}
      element={<SellerDashboard />}
      role="seller"
    />
    
    <RoleRoute 
      path={ROUTES.DASHBOARD_PROJECT_OFFICER}
      element={<ProjectOfficerDashboard />}
      role="project officer"
    />
    
    <RoleRoute 
      path={ROUTES.DASHBOARD_DEFAULT}
      element={<DefaultDashboard />}
      role="default"
    />
  </>
);

export default DashboardRoutes;
