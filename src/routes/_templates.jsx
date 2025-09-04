import { AuthRoute, RoleRoute } from './ProtectedRoutes';
import { ROUTES } from './routeConfig';

// Example: Product Management Routes
// Uncomment and modify when implementing product features

/*
import ProductList from '../components/ProductList';
import AddProduct from '../components/AddProduct';
import EditProduct from '../components/EditProduct';
import ProductDetail from '../components/ProductDetail';

export const ProductRoutes = () => (
  <>
    <AuthRoute 
      path={ROUTES.PRODUCTS}
      element={<ProductList />}
    />
    
    <AuthRoute 
      path={ROUTES.PRODUCTS_ADD}
      element={<AddProduct />}
    />
    
    <AuthRoute 
      path={ROUTES.PRODUCTS_EDIT}
      element={<EditProduct />}
    />
    
    <AuthRoute 
      path={ROUTES.PRODUCTS_DETAIL}
      element={<ProductDetail />}
    />
  </>
);
*/

// Example: Sales Routes
/*
import SalesList from '../components/SalesList';
import CreateSale from '../components/CreateSale';
import SaleDetail from '../components/SaleDetail';

export const SalesRoutes = () => (
  <>
    <AuthRoute 
      path={ROUTES.SALES}
      element={<SalesList />}
    />
    
    <AuthRoute 
      path={ROUTES.SALES_ADD}
      element={<CreateSale />}
    />
    
    <AuthRoute 
      path={ROUTES.SALES_DETAIL}
      element={<SaleDetail />}
    />
  </>
);
*/

// Example: Admin-only Routes
/*
import SystemSettings from '../components/SystemSettings';
import UserRoles from '../components/UserRoles';

export const AdminRoutes = () => (
  <>
    <RoleRoute 
      path="/admin/settings"
      element={<SystemSettings />}
      role="administrator"
    />
    
    <RoleRoute 
      path="/admin/roles"
      element={<UserRoles />}
      role="administrator"
    />
  </>
);
*/

export default {};
