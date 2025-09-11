// Route constants and mappings for the POS system
export const ROUTES = {
  // Auth routes
  LOGIN: '/',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password/:uidb64/:token',
  CHANGE_PASSWORD: '/change-password',
  
  // Dashboard routes
  DASHBOARD: '/dashboard',
  DASHBOARD_ADMINISTRATOR: '/dashboard/administrator',
  DASHBOARD_DIRECTOR: '/dashboard/director',
  DASHBOARD_MANAGER: '/dashboard/manager',
  DASHBOARD_SELLER: '/dashboard/seller',
  DASHBOARD_PROJECT_OFFICER: '/dashboard/project-officer',
  DASHBOARD_DEFAULT: '/dashboard/default',
  
  // User management routes
  USERS: '/users',
  USERS_ADD: '/users/add',
  USERS_GENERATE: '/users/generate',
  USERS_EDIT: '/users/edit/:id',
  USERS_DETAIL: '/users/detail/:id',

  // Roles routes
  ROLES: '/roles',
  ROLES_ADD: '/roles/add',
  ROLES_EDIT: '/roles/edit/:id',
  ROLES_DETAIL: '/roles/detail/:id',
  ROLES_USERS: '/roles/:id/users',

  // Groups routes
  GROUPS: '/groups',
  GROUPS_ADD: '/groups/add',
  GROUPS_EDIT: '/groups/edit/:id',
  GROUPS_DETAIL: '/groups/detail/:id',

  REPORTS: '/reports',
  SETTINGS: '/settings',
  USER_LOGS: '/user-logs',

  // Template Categories (Permissions UI)
  TEMPLATE_CATEGORIES: '/template-categories',
  TEMPLATE_CATEGORIES_ADD: '/template-categories/add',
  TEMPLATE_CATEGORIES_DETAIL: '/template-categories/:id',
  TEMPLATE_CATEGORIES_EDIT: '/template-categories/edit/:id',
  

  // Template permissions
  TEMPLATE_PERMISSIONS: '/template-permissions',
  TEMPLATE_PERMISSIONS_ADD: '/template-permissions/add',
  TEMPLATE_PERMISSIONS_DETAIL: '/template-permissions/:id',

  // User Template Permissions
  // Generic listing (no specific user id in URL) for selecting users within the page
  USER_TEMPLATE_PERMISSIONS_BASE: '/users/template-permissions',
  USER_TEMPLATE_PERMISSIONS: '/users/template-permissions',
  USER_TEMPLATE_PERMISSIONS_ADD: '/users/:id/template-permissions/add',
  USER_TEMPLATE_PERMISSIONS_EDIT: '/users/:id/template-permissions/edit',
  USER_TEMPLATE_PERMISSIONS_DELETE: '/users/:id/template-permissions',
  USER_TEMPLATE_PERMISSIONS_VIEW: '/users/:id/template-permissions',

  // Group Template Permissions
  GROUP_TEMPLATE_PERMISSIONS: '/groups/:id/template-permissions',
  GROUP_TEMPLATE_PERMISSIONS_ADD: '/groups/:id/template-permissions/add',
  GROUP_TEMPLATE_PERMISSIONS_EDIT: '/groups/:id/template-permissions/edit',
  GROUP_TEMPLATE_PERMISSIONS_DELETE: '/groups/:id/template-permissions',
  GROUP_TEMPLATE_PERMISSIONS_VIEW: '/groups/:id/template-permissions',

  // Churches
  CHURCHES: '/churches',
  CHURCHES_ADD: '/churches/add',
  CHURCHES_EDIT: '/churches/edit/:id',
  CHURCHES_DETAIL: '/churches/detail/:id',

  // Schools
  SCHOOLS: '/schools',
  SCHOOLS_ADD: '/schools/add',
  SCHOOLS_EDIT: '/schools/edit/:id',
  SCHOOLS_DETAIL: '/schools/detail/:id',

  // Academic core
  ACADEMIC_YEARS: '/academic-years',
  ACADEMIC_YEARS_ADD: '/academic-years/add',
  ACADEMIC_YEARS_EDIT: '/academic-years/edit/:id',
  ACADEMIC_YEARS_DETAIL: '/academic-years/detail/:id',

  TERMS: '/terms',
  TERMS_ADD: '/terms/add',
  TERMS_EDIT: '/terms/edit/:id',
  TERMS_DETAIL: '/terms/detail/:id',

  HOLIDAYS: '/holidays',
  HOLIDAYS_ADD: '/holidays/add',
  HOLIDAYS_EDIT: '/holidays/edit/:id',
  HOLIDAYS_DETAIL: '/holidays/detail/:id',

  // Households
  HOUSEHOLDS: '/households',
  HOUSEHOLDS_ADD: '/households/add',
  HOUSEHOLDS_EDIT: '/households/edit/:id',
  HOUSEHOLDS_DETAIL: '/households/detail/:id',

  // Education Levels
  EDUCATION_LEVELS_LIST: '/education-levels',
  EDUCATION_LEVELS_CREATE: '/education-levels/add',
  EDUCATION_LEVELS_EDIT: '/education-levels/edit/:id',
  EDUCATION_LEVELS_DETAIL: '/education-levels/detail/:id',

};

// Helper function to generate dynamic routes
export const generateRoute = (template, params = {}) => {
  let route = template;
  Object.keys(params).forEach(key => {
    route = route.replace(`:${key}`, params[key]);
  });
  return route;
};

// Route groups for easier management
export const ROUTE_GROUPS = {
  DASHBOARD: [
    ROUTES.DASHBOARD,
    ROUTES.DASHBOARD_ADMINISTRATOR,
    ROUTES.DASHBOARD_DIRECTOR,
    ROUTES.DASHBOARD_MANAGER,
    ROUTES.DASHBOARD_SELLER,
    ROUTES.DASHBOARD_PROJECT_OFFICER,
    ROUTES.DASHBOARD_DEFAULT,
  ],
  USER_MANAGEMENT: [
    ROUTES.USERS,
    ROUTES.USERS_ADD,
    ROUTES.USERS_GENERATE,
    ROUTES.USERS_EDIT,
    ROUTES.USERS_DETAIL,
  ],
  PRODUCT_CATEGORIES: [
    ROUTES.CATEGORIES,
    ROUTES.CATEGORIES_ADD,
    ROUTES.CATEGORIES_DETAIL,
  ],
  ROLES: [
    ROUTES.ROLES,
    ROUTES.ROLES_ADD,
    ROUTES.ROLES_EDIT,
  ROUTES.ROLES_DETAIL,
  ROUTES.ROLES_USERS,
  ],
  GROUPS: [
    ROUTES.GROUPS,
    ROUTES.GROUPS_ADD,
    ROUTES.GROUPS_EDIT,
  ],
  TEMPLATE_CATEGORIES: [
    ROUTES.TEMPLATE_CATEGORIES,
    ROUTES.TEMPLATE_CATEGORIES_ADD,
    ROUTES.TEMPLATE_CATEGORIES_DETAIL,
  ROUTES.TEMPLATE_CATEGORIES_EDIT,
  ],
  TEMPLATE_PERMISSIONS: [
    ROUTES.TEMPLATE_PERMISSIONS,
    ROUTES.TEMPLATE_PERMISSIONS_ADD,
    ROUTES.TEMPLATE_PERMISSIONS_DETAIL,
  ],
  CHURCHES: [
    ROUTES.CHURCHES,
    ROUTES.CHURCHES_ADD,
    ROUTES.CHURCHES_EDIT,
    ROUTES.CHURCHES_DETAIL,
  ],
  SCHOOLS: [
    ROUTES.SCHOOLS,
    ROUTES.SCHOOLS_ADD,
    ROUTES.SCHOOLS_EDIT,
    ROUTES.SCHOOLS_DETAIL,
  ],
  HOUSEHOLDS: [
    ROUTES.HOUSEHOLDS,
    ROUTES.HOUSEHOLDS_ADD,
    ROUTES.HOUSEHOLDS_EDIT,
    ROUTES.HOUSEHOLDS_DETAIL,
  ],
  EDUCATION_LEVELS: [
    ROUTES.EDUCATION_LEVELS_LIST,
    ROUTES.EDUCATION_LEVELS_CREATE,
    ROUTES.EDUCATION_LEVELS_EDIT,
    ROUTES.EDUCATION_LEVELS_DETAIL,
  ],
  ACADEMIC_YEARS: [
    ROUTES.ACADEMIC_YEARS,
    ROUTES.ACADEMIC_YEARS_ADD,
    ROUTES.ACADEMIC_YEARS_EDIT,
    ROUTES.ACADEMIC_YEARS_DETAIL,
  ],
  TERMS: [
    ROUTES.TERMS,
    ROUTES.TERMS_ADD,
    ROUTES.TERMS_EDIT,
    ROUTES.TERMS_DETAIL,
  ],
  HOLIDAYS: [
    ROUTES.HOLIDAYS,
    ROUTES.HOLIDAYS_ADD,
    ROUTES.HOLIDAYS_EDIT,
    ROUTES.HOLIDAYS_DETAIL,
  ],
};
