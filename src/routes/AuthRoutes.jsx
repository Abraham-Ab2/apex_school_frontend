import { Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Login, ForgotPassword, ResetPassword } from '../pages';
import { ROUTES } from './routeConfig';

/**
 * Authentication related routes
 * Handles login and redirects for authenticated users
 */
export const AuthRoutes = () => {
  const { isAuthenticated } = useAuth();

  return (
    <>
      {/* Login route - redirect to dashboard if already authenticated */}
      <Route 
        path={ROUTES.LOGIN}
        element={
          isAuthenticated ? 
            <Navigate to={ROUTES.DASHBOARD} replace /> : 
            <Login />
        } 
      />
      
      {/* Forgot Password route - redirect to dashboard if already authenticated */}
      <Route 
        path={ROUTES.FORGOT_PASSWORD}
        element={
          isAuthenticated ? 
            <Navigate to={ROUTES.DASHBOARD} replace /> : 
            <ForgotPassword />
        } 
      />
      
      {/* Reset Password route - redirect to dashboard if already authenticated */}
      <Route 
        path={ROUTES.RESET_PASSWORD}
        element={
          isAuthenticated ? 
            <Navigate to={ROUTES.DASHBOARD} replace /> : 
            <ResetPassword />
        } 
      />
      
      {/* Catch all route - redirect to login */}
      <Route 
        path="*" 
        element={<Navigate to={ROUTES.LOGIN} replace />} 
      />
    </>
  );
};

export default AuthRoutes;
