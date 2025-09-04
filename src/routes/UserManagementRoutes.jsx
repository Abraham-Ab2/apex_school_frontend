import ProtectedUserManagement from '../components/others/ProtectedUserManagement';
import ProtectedAddUser from '../components/others/ProtectedAddUser';
import ProtectedEditUser from '../components/others/ProtectedEditUser';
import ProtectedUserDetail from '../components/others/ProtectedUserDetail';
import ProtectedGenerateUser from '../components/others/ProtectedGenerateUser.jsx';
import { AuthRoute } from './ProtectedRoutes';
import { ROUTES } from './routeConfig';

/**
 * User Management related routes
 * Includes CRUD operations for user management with permission protection
 */
export const UserManagementRoutes = () => (
  <>
    {/* User Management Routes - Permission Protected */}
    <AuthRoute 
      path={ROUTES.USERS}
      element={<ProtectedUserManagement />}
    />
    
    <AuthRoute 
      path={ROUTES.USERS_ADD}
      element={<ProtectedAddUser />}
    />
    
    <AuthRoute 
      path={ROUTES.USERS_GENERATE}
      element={<ProtectedGenerateUser />}
    />
    
    <AuthRoute 
      path={ROUTES.USERS_EDIT}
      element={<ProtectedEditUser />}
    />
    
    <AuthRoute 
      path={ROUTES.USERS_DETAIL}
      element={<ProtectedUserDetail />}
    />
  </>
);

export default UserManagementRoutes;
