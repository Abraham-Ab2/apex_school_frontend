import { Route } from 'react-router-dom';
import ProtectedRoute from '../components/shared/ProtectedRoute';
import RoleProtectedRoute from '../components/shared/RoleProtectedRoute';

/**
 * A reusable component for creating protected routes
 * Combines ProtectedRoute (auth check) with optional RoleProtectedRoute
 */
export const ProtectedRouteWrapper = ({ 
  path, 
  element, 
  requiredRole = null
}) => {
  let wrappedElement = element;

  // Wrap with role protection if required
  if (requiredRole) {
    wrappedElement = (
      <RoleProtectedRoute requiredRole={requiredRole}>
        {wrappedElement}
      </RoleProtectedRoute>
    );
  }

  // Always wrap with basic auth protection
  wrappedElement = (
    <ProtectedRoute>
      {wrappedElement}
    </ProtectedRoute>
  );

  return <Route path={path} element={wrappedElement} />;
};

/**
 * Shorthand for role-protected routes
 */
export const RoleRoute = ({ path, element, role }) => (
  <ProtectedRouteWrapper 
    path={path} 
    element={element} 
    requiredRole={role} 
  />
);

/**
 * Shorthand for basic protected routes (auth only)
 */
export const AuthRoute = ({ path, element }) => (
  <ProtectedRouteWrapper 
    path={path} 
    element={element} 
  />
);
