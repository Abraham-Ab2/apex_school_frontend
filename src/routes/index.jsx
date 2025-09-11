import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Login, ForgotPassword, ResetPassword, ChangePassword, TemplateCategoriesList, TemplateCategoryCreate, TemplateCategoryDetail, TemplateCategoryEdit, TemplatePermissionsList, TemplatePermissionCreate, TemplatePermissionDetail, UserTemplatePermissions, UserTemplatePermissionsAssign, GroupTemplatePermissions, GroupTemplatePermissionsAssign } from '../pages';
import RolesList from '../pages/RolesList.jsx';
import RoleEdit from '../pages/RoleEdit.jsx';
import RoleDetail from '../pages/RoleDetail.jsx';
import RoleUsers from '../pages/RoleUsers.jsx';
import ChurchesList from '../pages/ChurchesList.jsx';
import ChurchAdd from '../pages/ChurchAdd.jsx';
import ChurchEdit from '../pages/ChurchEdit.jsx';
import ChurchDetail from '../pages/ChurchDetail.jsx';
import SchoolsList from '../pages/SchoolsList.jsx';
import SchoolAdd from '../pages/SchoolAdd.jsx';
import SchoolEdit from '../pages/SchoolEdit.jsx';
import SchoolDetail from '../pages/SchoolDetail.jsx';
import HouseholdsList from '../pages/HouseholdsList.jsx';
import HouseHoldAdd from '../pages/HouseHoldAdd.jsx';
import HouseHoldEdit from '../pages/HouseHoldEdit.jsx';
import HouseHoldDetail from '../pages/HouseHoldDetail.jsx';
import EducationLevelsList from '../pages/EducationLevelsList.jsx';
import EducationLevelCreate from '../pages/EducationLevelCreate.jsx';
import EducationLevelEdit from '../pages/EducationLevelEdit.jsx';
import EducationLevelDetail from '../pages/EducationLevelDetail.jsx';
import AcademicYearsList from '../pages/AcademicYearsList.jsx';
import AcademicYearAdd from '../pages/AcademicYearAdd.jsx';
import AcademicYearEdit from '../pages/AcademicYearEdit.jsx';
import AcademicYearDetail from '../pages/AcademicYearDetail.jsx';
import TermsList from '../pages/TermsList.jsx';
import TermAdd from '../pages/TermAdd.jsx';
import TermEdit from '../pages/TermEdit.jsx';
import TermDetail from '../pages/TermDetail.jsx';
import HolidaysList from '../pages/HolidaysList.jsx';
import HolidayAdd from '../pages/HolidayAdd.jsx';
import HolidayEdit from '../pages/HolidayEdit.jsx';
import HolidayDetail from '../pages/HolidayDetail.jsx';
import GroupsList from '../pages/GroupsList.jsx';
import GroupEdit from '../pages/GroupEdit.jsx';
import UserLogs from '../pages/UserLogs.jsx';
import DashboardRedirect from '../components/shared/DashboardRedirect';
import AdministratorDashboard from '../components/dashboards/AdministratorDashboard';
import DirectorDashboard from '../components/dashboards/DirectorDashboard';
import ManagerDashboard from '../components/dashboards/ManagerDashboard';
import SellerDashboard from '../components/dashboards/SellerDashboard';
import ProjectOfficerDashboard from '../components/dashboards/ProjectOfficerDashboard';
import DefaultDashboard from '../components/dashboards/DefaultDashboard';
import ProtectedUserManagement from '../components/others/ProtectedUserManagement';
import ProtectedAddUser from '../components/others/ProtectedAddUser';
import ProtectedEditUser from '../components/others/ProtectedEditUser';
import ProtectedUserDetail from '../components/others/ProtectedUserDetail';
import ProtectedGenerateUser from '../components/others/ProtectedGenerateUser.jsx';
import ProtectedRoute from '../components/shared/ProtectedRoute';
import RoleProtectedRoute from '../components/shared/RoleProtectedRoute';
import { ROUTES } from './routeConfig';

/**
 * Helper function to create a protected route element
 */
const createProtectedElement = (component) => (
  <ProtectedRoute>
    {component}
  </ProtectedRoute>
);

/**
 * Helper function to create a role-protected route element
 */
const createRoleProtectedElement = (component, role) => (
  <ProtectedRoute>
    <RoleProtectedRoute requiredRole={role}>
      {component}
    </RoleProtectedRoute>
  </ProtectedRoute>
);

/**
 * Main route configuration component
 * Combines all route groups into a single Routes component
 */
export const AppRoutes = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      {/* Auth Routes */}
      <Route 
        path={ROUTES.LOGIN}
        element={
          isAuthenticated ? 
            <Navigate to={ROUTES.DASHBOARD} replace /> : 
            <Login />
        } 
      />
      
      {/* Forgot Password Route */}
      <Route 
        path={ROUTES.FORGOT_PASSWORD}
        element={
          isAuthenticated ? 
            <Navigate to={ROUTES.DASHBOARD} replace /> : 
            <ForgotPassword />
        } 
      />
      
      {/* Reset Password Route */}
      <Route 
        path={ROUTES.RESET_PASSWORD}
        element={
          isAuthenticated ? 
            <Navigate to={ROUTES.DASHBOARD} replace /> : 
            <ResetPassword />
        } 
      />
      
      {/* Change Password Route (requires auth) */}
      <Route
        path={ROUTES.CHANGE_PASSWORD}
        element={createProtectedElement(<ChangePassword />)}
      />
      {/* User Logs Route (staff / superuser) */}
      <Route
        path={ROUTES.USER_LOGS}
        element={createProtectedElement(<UserLogs />)}
      />
      
      {/* Dashboard Routes */}
      <Route 
        path={ROUTES.DASHBOARD}
        element={createProtectedElement(<DashboardRedirect />)}
      />
      
      <Route 
        path={ROUTES.DASHBOARD_ADMINISTRATOR}
        element={createRoleProtectedElement(<AdministratorDashboard />, "administrator")}
      />
      
      <Route 
        path={ROUTES.DASHBOARD_DIRECTOR}
        element={createRoleProtectedElement(<DirectorDashboard />, "director")}
      />
      
      <Route 
        path={ROUTES.DASHBOARD_MANAGER}
        element={createRoleProtectedElement(<ManagerDashboard />, "manager")}
      />
      
      <Route 
        path={ROUTES.DASHBOARD_SELLER}
        element={createRoleProtectedElement(<SellerDashboard />, "seller")}
      />
      
      <Route 
        path={ROUTES.DASHBOARD_PROJECT_OFFICER}
        element={createRoleProtectedElement(<ProjectOfficerDashboard />, "project officer")}
      />
      
      <Route 
        path={ROUTES.DASHBOARD_DEFAULT}
        element={createRoleProtectedElement(<DefaultDashboard />, "default")}
      />
      
      {/* User Management Routes */}
      <Route 
        path={ROUTES.USERS}
        element={createProtectedElement(<ProtectedUserManagement />)}
      />
      
      <Route 
        path={ROUTES.USERS_ADD}
        element={createProtectedElement(<ProtectedAddUser />)}
      />
      
      <Route 
        path={ROUTES.USERS_GENERATE}
        element={createProtectedElement(<ProtectedGenerateUser />)}
      />
      
      <Route 
        path={ROUTES.USERS_EDIT}
        element={createProtectedElement(<ProtectedEditUser />)}
      />
      
      <Route 
        path={ROUTES.USERS_DETAIL}
        element={createProtectedElement(<ProtectedUserDetail />)}
      />
      {/* User Template Permissions (generic route without user id) */}
      <Route
        path={ROUTES.USER_TEMPLATE_PERMISSIONS_BASE}
        element={createProtectedElement(<UserTemplatePermissions />)}
      />
      <Route
        path={ROUTES.USER_TEMPLATE_PERMISSIONS}
        element={createProtectedElement(<UserTemplatePermissions />)}
      />
      <Route
        path={ROUTES.USER_TEMPLATE_PERMISSIONS_ADD}
        element={createProtectedElement(<UserTemplatePermissionsAssign />)}
      />
      <Route
        path={ROUTES.GROUP_TEMPLATE_PERMISSIONS}
        element={createProtectedElement(<GroupTemplatePermissions />)}
      />
      <Route
        path={ROUTES.GROUP_TEMPLATE_PERMISSIONS_ADD}
        element={createProtectedElement(<GroupTemplatePermissionsAssign />)}
      />

  {/* Template Categories (Permissions UI) */}
      <Route
        path={ROUTES.TEMPLATE_CATEGORIES}
        element={createProtectedElement(<TemplateCategoriesList />)}
      />
      <Route
        path={ROUTES.TEMPLATE_CATEGORIES_ADD}
        element={createProtectedElement(<TemplateCategoryCreate />)}
      />
      <Route
        path={ROUTES.TEMPLATE_CATEGORIES_DETAIL}
        element={createProtectedElement(<TemplateCategoryDetail />)}
      />
      <Route
        path={ROUTES.TEMPLATE_CATEGORIES_EDIT}
  element={createProtectedElement(<TemplateCategoryEdit />)}
      />
      {/* Template Permissions */}
      <Route
        path={ROUTES.TEMPLATE_PERMISSIONS}
        element={createProtectedElement(<TemplatePermissionsList />)}
      />
      <Route
        path={ROUTES.TEMPLATE_PERMISSIONS_ADD}
        element={createProtectedElement(<TemplatePermissionCreate />)}
      />
      <Route
        path={ROUTES.TEMPLATE_PERMISSIONS_DETAIL}
        element={createProtectedElement(<TemplatePermissionDetail />)}
      />
      {/* Roles Management */}
      <Route
        path={ROUTES.ROLES}
        element={createProtectedElement(<RolesList />)}
      />
      <Route
        path={ROUTES.ROLES_EDIT}
        element={createProtectedElement(<RoleEdit />)}
      />
      <Route
        path={ROUTES.ROLES_DETAIL}
        element={createProtectedElement(<RoleDetail />)}
      />
      <Route
        path={ROUTES.ROLES_USERS}
        element={createProtectedElement(<RoleUsers />)}
      />
      {/* Groups Management */}
      <Route
        path={ROUTES.GROUPS}
        element={createProtectedElement(<GroupsList />)}
      />
      <Route
        path={ROUTES.GROUPS_EDIT}
        element={createProtectedElement(<GroupEdit />)}
      />
      {/* Churches */}
      <Route
        path={ROUTES.CHURCHES}
        element={createProtectedElement(<ChurchesList />)}
      />
      <Route
        path={ROUTES.CHURCHES_ADD}
        element={createProtectedElement(<ChurchAdd />)}
      />
      <Route
        path={ROUTES.CHURCHES_EDIT}
        element={createProtectedElement(<ChurchEdit />)}
      />
      <Route
        path={ROUTES.CHURCHES_DETAIL}
        element={createProtectedElement(<ChurchDetail />)}
      />
      {/* Schools */}
      <Route
        path={ROUTES.SCHOOLS}
        element={createProtectedElement(<SchoolsList />)}
      />
      <Route
        path={ROUTES.SCHOOLS_ADD}
        element={createProtectedElement(<SchoolAdd />)}
      />
      <Route
        path={ROUTES.SCHOOLS_EDIT}
        element={createProtectedElement(<SchoolEdit />)}
      />
      <Route
        path={ROUTES.SCHOOLS_DETAIL}
        element={createProtectedElement(<SchoolDetail />)}
      />
      {/* Households */}
      <Route
        path={ROUTES.HOUSEHOLDS}
        element={createProtectedElement(<HouseholdsList />)}
      />
      <Route
        path={ROUTES.HOUSEHOLDS_ADD}
        element={createProtectedElement(<HouseHoldAdd />)}
      />
      <Route
        path={ROUTES.HOUSEHOLDS_EDIT}
        element={createProtectedElement(<HouseHoldEdit />)}
      />
      <Route
        path={ROUTES.HOUSEHOLDS_DETAIL}
        element={createProtectedElement(<HouseHoldDetail />)}
      />
      {/* Education Levels */}
      <Route
        path={ROUTES.EDUCATION_LEVELS_LIST}
        element={createProtectedElement(<EducationLevelsList />)}
      />
      <Route
        path={ROUTES.EDUCATION_LEVELS_CREATE}
        element={createProtectedElement(<EducationLevelCreate />)}
      />
      <Route
        path={ROUTES.EDUCATION_LEVELS_EDIT}
        element={createProtectedElement(<EducationLevelEdit />)}
      />
      <Route
        path={ROUTES.EDUCATION_LEVELS_DETAIL}
        element={createProtectedElement(<EducationLevelDetail />)}
      />

      {/* Academic Core */}
      <Route
        path={ROUTES.ACADEMIC_YEARS}
        element={createProtectedElement(<AcademicYearsList />)}
      />
      <Route
        path={ROUTES.ACADEMIC_YEARS_ADD}
        element={createProtectedElement(<AcademicYearAdd />)}
      />
      <Route
        path={ROUTES.ACADEMIC_YEARS_EDIT}
        element={createProtectedElement(<AcademicYearEdit />)}
      />
      <Route
        path={ROUTES.ACADEMIC_YEARS_DETAIL}
        element={createProtectedElement(<AcademicYearDetail />)}
      />
      <Route
        path={ROUTES.TERMS}
        element={createProtectedElement(<TermsList />)}
      />
      <Route
        path={ROUTES.TERMS_ADD}
        element={createProtectedElement(<TermAdd />)}
      />
      <Route
        path={ROUTES.TERMS_EDIT}
        element={createProtectedElement(<TermEdit />)}
      />
      <Route
        path={ROUTES.TERMS_DETAIL}
        element={createProtectedElement(<TermDetail />)}
      />
      <Route
        path={ROUTES.HOLIDAYS}
        element={createProtectedElement(<HolidaysList />)}
      />
      <Route
        path={ROUTES.HOLIDAYS_ADD}
        element={createProtectedElement(<HolidayAdd />)}
      />
      <Route
        path={ROUTES.HOLIDAYS_EDIT}
        element={createProtectedElement(<HolidayEdit />)}
      />
      <Route
        path={ROUTES.HOLIDAYS_DETAIL}
        element={createProtectedElement(<HolidayDetail />)}
      />
      
      {/* Catch all route - redirect to login */}
      <Route 
        path="*" 
        element={<Navigate to={ROUTES.LOGIN} replace />} 
      />
    </Routes>
  );
};

// Export the main routes component as default
export default AppRoutes;
