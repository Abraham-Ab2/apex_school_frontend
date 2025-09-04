import {
  FaUsers,
  FaShoppingCart,
  FaBoxes,
  FaChartBar,
  FaCogs,
  FaTachometerAlt,
  FaDollarSign,
  FaCube,
  FaReceipt,
  FaUserFriends,
  FaHome,
  FaUserPlus,
  FaFlask,
  FaCircle,
  FaShieldAlt,
  FaListAlt,
  FaTags,
  FaKey,
  FaUserShield,
  FaChurch,
  FaUsersCog,
  FaFileAlt,
} from 'react-icons/fa';

// Normalize FA class strings to current FA v6/v7 equivalents
export const normalizeFaClass = (input = '') => {
  const tokens = String(input).trim().split(/\s+/).filter(Boolean);
  let style = null;
  const iconTokens = [];

  const styleMap = {
    fas: 'fa-solid',
    'fa-solid': 'fa-solid',
    far: 'fa-regular',
    'fa-regular': 'fa-regular',
    fab: 'fa-brands',
    'fa-brands': 'fa-brands',
    // Unsupported/pro-only or legacy styles -> default to solid
    fal: 'fa-solid',
    fad: 'fa-solid',
    fat: 'fa-solid',
    'fa-light': 'fa-solid',
    'fa-duotone': 'fa-solid',
    'fa-thin': 'fa-solid',
    'fa-sharp': 'fa-solid',
    'fa-sharp-light': 'fa-solid',
    'fa-sharp-regular': 'fa-regular',
    'fa-sharp-solid': 'fa-solid',
  };

  const nameMap = {
    'fa-tachometer-alt': 'fa-gauge',
    'fa-users-cog': 'fa-users-gear',
    'fa-cog': 'fa-gear',
    'fa-cogs': 'fa-gears',
    'fa-boxes': 'fa-boxes-stacked',
    'fa-percentage': 'fa-percent',
    'fa-user-friends': 'fa-user-group',
    'fa-trending-up': 'fa-arrow-trend-up',
  };

  for (const t of tokens) {
    if (styleMap[t]) {
      style = styleMap[t];
    } else if (t.startsWith('fa-')) {
      iconTokens.push(nameMap[t] || t);
    }
  }

  if (!style) style = 'fa-solid';

  const uniq = Array.from(new Set(iconTokens));
  return [style, ...uniq].join(' ').trim();
};

// Map FontAwesome class names to React Icon components (compat helpers)
// NOTE: Keep keys as originally supplied by backend (legacy FA5 style)
export const iconMap = {
  'fas fa-users': FaUsers,
  'fas fa-shopping-cart': FaShoppingCart,
  'fas fa-boxes': FaBoxes,
  'fas fa-chart-bar': FaChartBar,
  'fas fa-cogs': FaCogs,
  'fas fa-tachometer-alt': FaTachometerAlt,
  'fas fa-dollar-sign': FaDollarSign,
  'fas fa-cube': FaCube,
  'fas fa-receipt': FaReceipt,
  'fas fa-user-friends': FaUserFriends,
  'fas fa-home': FaHome,
  'fas fa-user-plus': FaUserPlus,
  'fas fa-flask': FaFlask,
  'fas fa-circle': FaCircle,
  // Added shield mapping (legacy fa-shield-alt)
  'fas fa-shield-alt': FaShieldAlt,
  'fa-solid fa-shield-alt': FaShieldAlt,
};

// Auto-add normalized variants (fa-solid etc) so either style resolves to same component
try {
  Object.entries({ ...iconMap }).forEach(([raw, Comp]) => {
    const normalized = normalizeFaClass(raw);
    if (!iconMap[normalized]) {
      // @ts-ignore - extend at runtime for convenience
      iconMap[normalized] = Comp;
    }
  });
} catch {
  // fail-safe: ignore if mutation blocked
}

// Get React Icon component for category name
export const getCategoryReactIcon = (categoryName) => {
  if (!categoryName) return FaCircle;
  const original = String(categoryName).trim();
  const norm = original.toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();

  // Direct canonical map (case-insensitive)
  const directMap = new Map([
    ['user management', FaUsers],
    ['users', FaUsers],
    ['accounts', FaUsers],
    ['sales', FaShoppingCart],
    ['orders', FaReceipt],
    ['order management', FaReceipt],
    ['inventory', FaBoxes],
    ['stock', FaBoxes],
    ['reports', FaChartBar],
    ['analytics', FaChartBar],
    ['settings', FaCogs],
    ['configuration', FaCogs],
    ['dashboard', FaTachometerAlt],
    ['finance', FaDollarSign],
    ['billing', FaDollarSign],
    ['payments', FaDollarSign],
    ['products', FaCube],
    ['product management', FaCube],
    ['customers', FaUserFriends],
    ['clients', FaUserFriends],
    ['security', FaShieldAlt],
    ['audit', FaFileAlt],
    ['logs', FaFileAlt],
    ['activity logs', FaFileAlt],
    ['user logs', FaFileAlt],
    ['audit logs', FaFileAlt],
    ['template categories', FaListAlt],
    ['template category', FaListAlt],
    ['template permissions', FaKey],
    ['template permission', FaKey],
    ['permissions', FaKey],
    ['permission management', FaKey],
    ['groups', FaUsers],
    ['group management', FaUsers],
    ['roles', FaUsersCog],
    ['role management', FaUsersCog],
    ['access control', FaUserShield],
    ['churches', FaChurch],
    ['church', FaChurch],
    ['experiments', FaFlask],
  ]);

  if (directMap.has(norm)) return directMap.get(norm);

  // Keyword heuristics (ordered)
  const heuristics = [
    [/user|account/, FaUsers],
    [/group|role/, FaUsersCog],
    (/perm|access/.test(norm) ? FaKey : null),
    [/template.*categor/, FaListAlt],
    [/template.*perm|perm.*template/, FaKey],
    [/invent|stock/, FaBoxes],
    [/product/, FaCube],
    [/report|analytic|metric/, FaChartBar],
    [/dash/, FaTachometerAlt],
    [/sale|order|transact/, FaShoppingCart],
    [/finance|bill|pay|invoice/, FaDollarSign],
    [/customer|client/, FaUserFriends],
    [/log|audit|activity/, FaFileAlt],
    [/secur|shield|auth/, FaShieldAlt],
    [/church/, FaChurch],
    [/experiment|lab|test/, FaFlask],
    [/setting|config/, FaCogs],
  ].filter(Boolean);

  for (const h of heuristics) {
    if (h instanceof Array) {
      const [regex, Icon] = h;
      if (regex.test(norm)) return Icon;
    } else if (typeof h === 'function') {
      try { const Icon = h(norm); if (Icon) return Icon; } catch { /* ignore */ }
    } else if (h && typeof h !== 'string') {
      // direct component (from ternary above)
      return h;
    }
  }

  // Fallback to FA circle
  return FaCircle;
};
