// Main API exports - centralized access to all API modules
export { api, enhancedAPI, tokenUtils } from './index.js';
export { authAPI } from './auth.js';
export { accountsAPI } from './accounts.js';
export { salesAPI, posAPI } from './sales.js'; // posAPI is alias for backward compatibility
export { permissionsAPI } from './permissions.js';
export { reportsAPI } from './reports.js';
export { churchesAPI } from './churches.js';
export { householdsAPI } from './households.js';
export { educationLevelsAPI } from './educationLevels.js';
export { schoolsAPI } from './schools.js';

// Default export - maintains backward compatibility with existing imports
import api from './index.js';
export default api;
