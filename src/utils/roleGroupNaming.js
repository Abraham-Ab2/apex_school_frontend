// Centralized helpers for role/group name transformations matching backend heuristics.

export function pluralizeRoleName(role) {
  if (!role) return '';
  const lower = role.toLowerCase();
  const irregular = { person: 'People', man: 'Men', woman: 'Women', child: 'Children', staff: 'Staff', administrator: 'Administrators', cashier: 'Cashiers' };
  if (irregular[lower]) return irregular[lower];
  if (/(s|x|z|ch|sh)$/i.test(lower)) return role + 'es';
  if (/[^aeiou]y$/i.test(lower)) return role.slice(0, -1) + 'ies';
  if (/fe$/i.test(lower)) return role.slice(0, -2) + 'ves';
  if (/[^f]f$/i.test(lower)) return role.slice(0, -1) + 'ves';
  return role + 's';
}

export function singularizeGroupName(name) {
  if (!name) return '';
  const lower = name.toLowerCase();
  const irregular = { people: 'Person', men: 'Man', women: 'Woman', children: 'Child', staff: 'Staff', administrators: 'Administrator', cashiers: 'Cashier' };
  if (irregular[lower]) return irregular[lower];
  if (lower.endsWith('ies') && name.length > 3) return name.slice(0, -3) + 'y';
  if (lower.endsWith('ves') && name.length > 3) {
    const stem = name.slice(0, -3);
    if ('aeiou'.includes(stem.slice(-1).toLowerCase())) return stem + 'f';
    return stem + 'fe';
  }
  if (/(s|x|z|ch|sh)es$/i.test(lower)) return name.slice(0, -2);
  if (lower.endsWith('s') && !lower.endsWith('ss')) return name.slice(0, -1);
  return name;
}
