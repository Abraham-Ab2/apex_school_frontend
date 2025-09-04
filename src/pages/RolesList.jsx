import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { accountsAPI } from '../api/accounts.js';
import DataTable from '../components/ui/DataTable.jsx';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import InfoModal from '../components/ui/InfoModal.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';
import { syncManager } from '../utils/syncManager.js';
import { pluralizeRoleName } from '../utils/roleGroupNaming.js';

// Simple roles list + CRUD + bulk delete
const RolesList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'role');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));
  const [pageSize, setPageSize] = useState(() => {
    try { return parseInt(localStorage.getItem('roles_page_size') || '20', 10) || 20; } catch { return 20; }
  });
  const [roles, setRoles] = useState([]);
  const [roleCounts, setRoleCounts] = useState({}); // { roleId: count }
  const [countsLoading, setCountsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null, name: '' });
  const [deleteImpact, setDeleteImpact] = useState('');
  const [blockedModal, setBlockedModal] = useState({ open: false, name: '', members: 0 });
  const [bulkModal, setBulkModal] = useState(false);
  const [bulkImpact, setBulkImpact] = useState('');
  const [bulkImpactLoading, setBulkImpactLoading] = useState(false);
  // Bulk blocked (roles with users) modal
  const [bulkBlockedModal, setBulkBlockedModal] = useState({ open: false, items: [] }); // items: [{name, users}]
  const [creating, setCreating] = useState(false);
  const [impactLoading, setImpactLoading] = useState(false);
  // Impact caches
  const singleImpactCacheRef = useRef(new Map()); // roleId -> message
  const bulkImpactCacheRef = useRef(new Map()); // sorted ids key -> message
  const [newRole, setNewRole] = useState({ role: '', role_abbr: '' });
  const [creatingError, setCreatingError] = useState(null);
  const [creatingLoading, setCreatingLoading] = useState(false);
  // Inline edit state (replaces separate RoleEdit page usage)
  const [editingRole, setEditingRole] = useState(null); // { id, role, role_abbr }
  const [editingError, setEditingError] = useState(null);
  const [editingLoading, setEditingLoading] = useState(false);
  const editFormRef = useRef(null);
  // Bulk create state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkInput, setBulkInput] = useState('');
  const [bulkParsed, setBulkParsed] = useState([]); // [{role, role_abbr, line}]
  const [bulkErrors, setBulkErrors] = useState([]); // string messages
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0); // 0..1
  const [bulkProgressCount, setBulkProgressCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const templateCSV = 'Role,Abbreviation\nCashier,CASH\nManager,MGR';

  const handleBulkFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = String(evt.target?.result || '');
      setBulkInput(text.replace(/\r\n/g, '\n'));
    };
    reader.readAsText(file);
  };

  const parseBulk = (text) => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length);
    const parsed = []; const errors = [];
    const seen = new Set();
    lines.forEach((line, idx) => {
  if (/^role\s*,\s*abbreviation$/i.test(line)) { return; } // skip header
      // Allow comma or tab separated. Role,Abbr
      const parts = line.split(/[,\t]/).map(p => p.trim()).filter(p => p.length);
      if (parts.length < 2) {
        errors.push(`Line ${idx+1}: expected 2 columns (Role, Abbreviation)`);
        return;
      }
      const role = parts[0];
      const role_abbr = parts[1];
      if (!role || !role_abbr) {
        errors.push(`Line ${idx+1}: empty role or abbreviation`);
        return;
      }
      const key = role.toLowerCase() + '|' + role_abbr.toLowerCase();
      if (seen.has(key)) {
        errors.push(`Line ${idx+1}: duplicate combination (${role}, ${role_abbr})`);
        return;
      }
      seen.add(key);
      parsed.push({ role, role_abbr, _line: idx+1 });
    });
    setBulkParsed(parsed);
    setBulkErrors(errors);
  };

  useEffect(() => { if (bulkOpen) parseBulk(bulkInput); }, [bulkInput, bulkOpen]);

  const submitBulk = async () => {
    if (!bulkParsed.length || bulkErrors.length) return;
    setBulkSubmitting(true);
    setBulkProgress(0);
    setBulkProgressCount(0);
    try {
      const all = bulkParsed.map(({ role, role_abbr }) => ({ role, role_abbr }));
      // Chunk for progress feedback
      const CHUNK_SIZE = all.length > 400 ? 200 : all.length > 120 ? 100 : 50;
      for (let i = 0; i < all.length; i += CHUNK_SIZE) {
        const chunk = all.slice(i, i + CHUNK_SIZE);
        const created = await accountsAPI.bulkCreateRoles(chunk);
        const list = Array.isArray(created) ? created : (created?.results || created?.data || []);
        if (Array.isArray(list) && list.length) {
          setRoles(prev => {
            const combined = [...list, ...prev];
            const seenIds = new Set();
            return combined.filter(r => {
              if (r?.id == null) return true;
              if (seenIds.has(r.id)) return false;
              seenIds.add(r.id); return true;
            });
          });
        }
        const processed = Math.min(i + CHUNK_SIZE, all.length);
        setBulkProgressCount(processed);
        setBulkProgress(processed / all.length);
      }
      setBulkInput('');
      setBulkParsed([]);
      setBulkErrors([]);
      setBulkOpen(false);
    } catch (e) {
      setBulkErrors([e?.response?.data?.detail || e.message || 'Bulk create failed']);
    } finally { setBulkSubmitting(false); }
  };

  // Derived
  const filtered = useMemo(() => roles.filter(r => {
    if (!search) return true;
    const s = search.toLowerCase();
    return r.role?.toLowerCase().includes(s) || r.role_abbr?.toLowerCase().includes(s);
  }), [roles, search]);
  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (ordering.startsWith('-')) {
      const field = ordering.slice(1);
      arr.sort((a,b) => String(b[field]||'').localeCompare(String(a[field]||'')));
    } else {
      arr.sort((a,b) => String(a[ordering]||'').localeCompare(String(b[ordering]||'')));
    }
    return arr;
  }, [filtered, ordering]);
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));

  useEffect(() => {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (ordering !== 'role') sp.set('ordering', ordering);
    if (page !== 1) sp.set('page', String(page));
    if (pageSize !== 20) sp.set('page_size', String(pageSize));
    setSearchParams(sp, { replace: true });
  }, [search, ordering, page, pageSize, setSearchParams]);

  useEffect(() => {
    try { localStorage.setItem('roles_page_size', String(pageSize)); } catch { /* ignore persist error */ }
  }, [pageSize]);

  const fetchRoles = async () => {
    setLoading(true); setError(null);
    try {
      const res = await accountsAPI.getRoles();
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
      setRoles(list || []);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { fetchRoles(); }, []);

  // Fetch profiles in bulk (single large page) to compute counts per role
  const computeRoleCounts = useCallback(async () => {
    // Only fetch if roles exist and (a) counts map empty or (b) any role missing known count fields
    if (!roles.length) return;
    const needs = roles.some(r => r.users_count == null && r.user_count == null && r.members_count == null);
    if (!needs) {
      // We already have counts on the role objects themselves; seed map from them for consistent access
      const seeded = {};
      roles.forEach(r => { const c = r.users_count ?? r.user_count ?? r.members_count; if (c != null) seeded[r.id] = c; });
      setRoleCounts(seeded);
      return;
    }
    setCountsLoading(true);
    try {
      // Try a large page_size to reduce pagination; adjust if backend enforces a cap.
      const res = await accountsAPI.getProfiles({ page_size: 1000 });
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
      const counts = {};
      (list || []).forEach(p => {
        const roleId = p.role?.id || p.role_id || p.roleId;
        if (roleId != null) counts[roleId] = (counts[roleId] || 0) + 1;
      });
      setRoleCounts(counts);
    } catch (e) {
      // Non-fatal; leave counts empty
      console.warn('Failed to compute role counts', e);
    } finally { setCountsLoading(false); }
  }, [roles]);
  useEffect(() => { computeRoleCounts(); }, [computeRoleCounts]);

  // Refetch after a background sync completes to replace optimistic/pending rows with server truth
  useEffect(() => {
    const handler = (status) => {
      if (status === 'syncComplete') {
        // Only refetch if we currently show any pending/offline markers
        const hasPending = roles.some(r => r._pendingCreate || r._pendingUpdate || r._offline);
        if (hasPending) fetchRoles();
      }
    };
    syncManager.onNetworkChange(handler);
  // No cleanup API provided by syncManager; safe to leave handler registered.
  }, [roles]);

  const toggleRow = (id) => {
    setSelected(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };
  const toggleAllOnPage = () => {
    const ids = paged.map(r => r.id);
    setSelected(prev => {
      const next = new Set(prev);
      const allSelected = ids.every(id => next.has(id));
      ids.forEach(id => { if (allSelected) next.delete(id); else next.add(id); });
      return next;
    });
  };

  const requestDelete = (role) => {
    const members = role.users_count ?? role.user_count ?? role.members_count ?? roleCounts[role.id] ?? 0; // support various backend field names + computed map
    if (members > 0) {
      setBlockedModal({ open: true, name: role.role, members });
      return;
    }
    setDeleteModal({ open: true, id: role.id, name: role.role });
    setDeleteImpact('');
    const cached = singleImpactCacheRef.current.get(role.id);
    if (cached) { setDeleteImpact(cached); return; }
    setImpactLoading(true);
    computeRoleDeleteImpact(role);
  };
  const confirmDelete = async () => {
    if (!deleteModal.id) return;
    try {
      await accountsAPI.deleteRole(deleteModal.id);
      setRoles(r => r.filter(x => x.id !== deleteModal.id));
    } catch (e) {
      alert(e?.response?.data?.error || e.message || 'Delete failed');
    } finally { setDeleteModal({ open: false, id: null, name: '' }); }
  };

  const bulkDelete = async () => {
    const ids = Array.from(selected);
    if (!ids.length) return;
    try {
      await accountsAPI.bulkDeleteRoles(ids, false);
      setRoles(r => r.filter(x => !ids.includes(x.id)));
      setSelected(new Set());
      setBulkModal(false);
    } catch (e) {
      alert(e?.response?.data?.error || e.message || 'Bulk delete failed');
    }
  };

  const computeRoleDeleteImpact = async (role) => {
    try {
      if (role.id != null && accountsAPI.getRoleDeleteImpact) {
        const data = await accountsAPI.getRoleDeleteImpact(role.id);
        const payload = data?.data || data;
        const groupInfo = payload?.corresponding_group;
        if (!groupInfo) {
          const msg = `Deleting role "${role.role}" will remove only the role (no matching group found).`;
          singleImpactCacheRef.current.set(role.id, msg);
          setDeleteImpact(msg);
        } else if (groupInfo.will_delete) {
          const msg = `Deleting role "${role.role}" could also remove its group "${groupInfo.name}" (no members).`;
          singleImpactCacheRef.current.set(role.id, msg);
          setDeleteImpact(msg);
        } else {
          const msg = `Deleting role "${role.role}" will NOT delete group "${groupInfo.name}" because it has ${groupInfo.members_count} member${groupInfo.members_count === 1 ? '' : 's'}.`;
          singleImpactCacheRef.current.set(role.id, msg);
          setDeleteImpact(msg);
        }
        return;
      }
      // Fallback legacy logic
      const plural = pluralizeRoleName(role.role);
      if (!plural) return;
      const res = await accountsAPI.getGroups?.();
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
      const groupMatch = (list || []).find(g => (g.name || '').toLowerCase() === plural.toLowerCase());
      if (!groupMatch) {
        const msg = `Deleting role "${role.role}" will remove only the role (no matching group found).`;
        singleImpactCacheRef.current.set(role.id, msg);
        setDeleteImpact(msg);
        return;
      }
      const members = groupMatch.users_count ?? 0;
      if (members === 0) {
        const msg = `Deleting role "${role.role}" will also delete its corresponding group "${plural}" (group has no members).`;
        singleImpactCacheRef.current.set(role.id, msg);
        setDeleteImpact(msg);
      } else {
        const msg = `Deleting role "${role.role}" will NOT delete group "${plural}" because it has ${members} member${members === 1 ? '' : 's'}.`;
        singleImpactCacheRef.current.set(role.id, msg);
        setDeleteImpact(msg);
      }
    } catch {
      setDeleteImpact(`Deleting role "${role.role}" may also delete its corresponding group if it has no members.`);
    } finally { setImpactLoading(false); }
  };

  // Bulk impact summary effect (server first, fallback client)
  useEffect(() => {
    const compute = async () => {
      if (!bulkModal || selected.size === 0) { setBulkImpact(''); return; }
      setBulkImpactLoading(true);
      try {
        const key = Array.from(selected).sort().join(',');
        const cached = bulkImpactCacheRef.current.get(key);
        if (cached) { setBulkImpact(cached); return; }
        if (accountsAPI.getBulkRoleDeleteImpact) {
          const ids = Array.from(selected);
          const resp = await accountsAPI.getBulkRoleDeleteImpact(ids);
          const payload = resp?.data || resp;
          const results = payload?.results || [];
          const deletable = [];
          const retained = [];
          results.forEach(r => {
            if (r.group && r.group.will_delete) deletable.push(r.group.name);
            else if (r.group && !r.group.will_delete) retained.push({ group: r.group.name, members: r.group.members_count });
          });
          const parts = [];
          if (deletable.length) parts.push(`${deletable.length} group(s) will also be deleted (${deletable.slice(0,5).map(n=>`"${n}"`).join(', ')}${deletable.length>5?'…':''}).`);
          if (retained.length) parts.push(`${retained.length} group(s) kept due to members (${retained.slice(0,5).map(g=>`"${g.group}"(${g.members})`).join(', ')}${retained.length>5?'…':''}).`);
          const msg = parts.join(' ');
          bulkImpactCacheRef.current.set(key, msg);
          setBulkImpact(msg);
          return;
        }
        // Fallback client-side
        const res = await accountsAPI.getGroups?.();
        const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
        const groupsMap = new Map((list || []).map(g => [(g.name || '').toLowerCase(), g]));
        const chosen = roles.filter(r => selected.has(r.id));
        const deletable = [];
        const retained = [];
        chosen.forEach(r => {
          const plural = pluralizeRoleName(r.role).toLowerCase();
          const grp = groupsMap.get(plural);
          if (!grp) return;
          const members = grp.users_count ?? 0;
          if (members === 0) deletable.push(grp.name); else retained.push({ group: grp.name, members });
        });
        const parts = [];
        if (deletable.length) parts.push(`${deletable.length} group(s) will also be deleted (${deletable.slice(0,5).map(n=>`"${n}"`).join(', ')}${deletable.length>5?'…':''}).`);
        if (retained.length) parts.push(`${retained.length} group(s) kept due to members (${retained.slice(0,5).map(g=>`"${g.group}"(${g.members})`).join(', ')}${retained.length>5?'…':''}).`);
        const msg = parts.join(' ');
        bulkImpactCacheRef.current.set(key, msg);
        setBulkImpact(msg);
      } catch {
        setBulkImpact('Some corresponding groups may also be removed if unused.');
      } finally { setBulkImpactLoading(false); }
    };
    compute();
  }, [bulkModal, selected, roles]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newRole.role.trim() || !newRole.role_abbr.trim()) {
      setCreatingError('Role and Abbreviation are required');
      return;
    }
    setCreatingLoading(true); setCreatingError(null);
    try {
      const created = await accountsAPI.createRole(newRole);
      setRoles(r => [created, ...r]);
      setNewRole({ role: '', role_abbr: '' });
      setCreating(false);
    } catch (e) {
      setCreatingError(e?.response?.data?.role?.[0] || e?.response?.data?.role_abbr?.[0] || e.message || 'Create failed');
    } finally { setCreatingLoading(false); }
  };
  const startEdit = (roleObj) => {
    setEditingRole({ id: roleObj.id, role: roleObj.role || '', role_abbr: roleObj.role_abbr || '' });
    setEditingError(null);
    setCreating(false); // hide create if open
  };
  const cancelEdit = () => {
    setEditingRole(null);
    setEditingError(null);
  };
  const submitEdit = async (e) => {
    e.preventDefault();
    if (!editingRole) return;
    if (!editingRole.role.trim() || !editingRole.role_abbr.trim()) {
      setEditingError('Role and Abbreviation are required');
      return;
    }
    setEditingLoading(true); setEditingError(null);
    try {
      await accountsAPI.updateRole(editingRole.id, { role: editingRole.role, role_abbr: editingRole.role_abbr });
      setRoles(r => r.map(x => x.id === editingRole.id ? { ...x, role: editingRole.role, role_abbr: editingRole.role_abbr, _pendingUpdate: x._offline ? true : x._pendingUpdate } : x));
      setEditingRole(null);
    } catch (e) {
      setEditingError(e?.response?.data?.role?.[0] || e?.response?.data?.role_abbr?.[0] || e.message || 'Update failed');
    } finally { setEditingLoading(false); }
  };

  // Auto-scroll to edit form when it appears
  useEffect(() => {
    if (editingRole && editFormRef.current) {
      try {
        const container = document.getElementById('main-content');
        const el = editFormRef.current;
        if (container && container.contains(el)) {
          const headerOffset = 72; // approximate header height + padding
          const rect = el.getBoundingClientRect();
            const cRect = container.getBoundingClientRect();
          const scrollTop = container.scrollTop + (rect.top - cRect.top) - headerOffset;
          container.scrollTo({ top: scrollTop < 0 ? 0 : scrollTop, behavior: 'smooth' });
        } else {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } catch { /* ignore */ }
    }
  }, [editingRole]);

  // Header checkbox component (must be a component to use hooks)
  const HeaderCheckbox = () => {
    const allOnPage = paged.length > 0 && paged.every(r => selected.has(r.id));
    const someOnPage = paged.some(r => selected.has(r.id));
    const ref = useRef(null);
    useEffect(() => { if (ref.current) ref.current.indeterminate = someOnPage && !allOnPage; }, [someOnPage, allOnPage]);
    return (
      <input
        ref={ref}
        type="checkbox"
        aria-label="Select all on page"
        onChange={toggleAllOnPage}
        checked={allOnPage}
        className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
      />
    );
  };

  const columns = [
    {
      id: 'select',
      // Styled checkbox column similar to UserManagement/DataTable styling
      header: <HeaderCheckbox />,
      Cell: (row) => (
        <input
          type="checkbox"
          aria-label={`Select ${row.role}`}
          checked={selected.has(row.id)}
          onChange={() => toggleRow(row.id)}
          className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
        />
      ),
      width: 40,
    },
    { id: 'role', header: 'Role', Cell: r => (
      <div className="flex items-center gap-2">
        <span className="font-medium text-neutral-800 dark:text-neutral-100">{r.role}</span>
        {r._pendingCreate && (
          <span title="Pending create (queued offline)" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
            NEW
            <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
          </span>
        )}
        {r._pendingUpdate && !r._pendingCreate && (
          <span title="Pending update (queued offline)" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            EDIT
            <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
          </span>
        )}
        {r._offline && (
          <span title="Offline placeholder" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-neutral-200 text-neutral-800 dark:bg-neutral-700/40 dark:text-neutral-200 border border-dashed border-neutral-400/70 dark:border-neutral-500/70">QUEUED</span>
        )}
      </div>
    ) },
    { id: 'role_abbr', header: 'Abbr', Cell: r => r.role_abbr },
    { id: 'created_at', header: 'Created At', Cell: r => (
      r.created_at ? (
        <span className="text-xs whitespace-nowrap text-neutral-700 dark:text-neutral-300" title={new Date(r.created_at).toLocaleString()}>
          {new Date(r.created_at).toLocaleDateString()} {new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      ) : (
        <span className="text-xs text-neutral-400 italic">—</span>
      )
    ) },
    { id: 'created_by', header: 'Created By', Cell: r => {
      const cb = r.created_by;
      if (!cb) return <span className="text-xs text-neutral-400 italic">—</span>;
      const name = `${cb.first_name || ''} ${cb.last_name || ''}`.trim() || cb.username || cb.email || '—';
      return <span className="text-xs text-neutral-700 dark:text-neutral-300" title={name}>{name}</span>;
    } },
    { id: 'users_count', header: 'Users', Cell: r => {
      const direct = r.users_count ?? r.user_count ?? r.members_count;
      const computed = roleCounts[r.id];
      const val = direct != null ? direct : (computed != null ? computed : 0);
      return (
        <span title={countsLoading ? 'Computing user counts...' : undefined} className={countsLoading && direct == null && computed == null ? 'opacity-50 italic' : ''}>
          {val}
        </span>
      );
    } },
    {
      id: 'actions',
      header: 'Actions',
      Cell: (row) => (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(generateRoute(ROUTES.ROLES_DETAIL, { id: row.id }))}
            className="px-3 py-1 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-md text-xs font-medium transition-colors"
          >View</button>
          <button
            onClick={() => navigate(generateRoute(ROUTES.ROLES_USERS, { id: row.id }))}
            className="px-3 py-1 bg-amber-200 text-secondary-700 hover:bg-secondary-100 rounded-md text-xs font-medium transition-colors"
          >Users</button>
          <button
            onClick={() => startEdit(row)}
            className="px-3 py-1 bg-secondary-100 text-secondary-700 hover:bg-secondary-200 rounded-md text-xs font-medium transition-colors"
          >Edit</button>
          <button
            onClick={() => requestDelete(row)}
            className="px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md text-xs font-medium transition-colors"
          >Delete</button>
        </div>
      ),
    },
  ];

  return (
    <MainLayout title="Roles Management">
  <div className="flex items-center justify-between mb-5 gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <input
              className="peer w-48 sm:w-56 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm placeholder-transparent focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500 transition-colors"
              placeholder="Search"
              value={search}
              onChange={(e)=> { setSearch(e.target.value); setPage(1);} }
            />
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 peer-placeholder-shown:block hidden text-sm">Search</span>
          </div>
          <select
            className="bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
            value={ordering}
            onChange={(e)=> setOrdering(e.target.value)}
          >
            <option value="role">Role (A-Z)</option>
            <option value="-role">Role (Z-A)</option>
            <option value="role_abbr">Abbr (A-Z)</option>
            <option value="-role_abbr">Abbr (Z-A)</option>
          </select>
          {/* Page size control moved into unified Pagination component */}
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <button
              className="inline-flex items-center gap-1 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-red-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900 transition"
              onClick={() => {
                const chosen = roles.filter(r => selected.has(r.id));
                const blocked = chosen.filter(r => (r.users_count ?? r.user_count ?? r.members_count ?? roleCounts[r.id] ?? 0) > 0);
                if (blocked.length) {
                  setBulkBlockedModal({
                    open: true,
                    items: blocked.map(b => ({ name: b.role, users: (b.users_count ?? b.user_count ?? b.members_count ?? roleCounts[b.id] ?? 0) }))
                  });
                  return;
                }
                setBulkModal(true);
              }}
            >
              Delete Selected ({selected.size})
            </button>
          )}
          <button
            className={`inline-flex items-center gap-1 px-4 py-2 rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900 transition ${creating ? 'bg-neutral-500 hover:bg-neutral-400 active:bg-neutral-600 text-white' : 'bg-primary-600 hover:bg-primary-500 active:bg-primary-700 text-white'}`}
            onClick={() => setCreating(v=>!v)}
          >
            {creating ? 'Cancel' : 'New Role'}
          </button>
          <button
            className={`inline-flex items-center gap-1 px-4 py-2 rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-accent-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900 transition ${bulkOpen ? 'bg-neutral-500 hover:bg-neutral-400 active:bg-neutral-600 text-white' : 'bg-accent-600 hover:bg-accent-500 active:bg-accent-700 text-neutral-900 font-semibold'}`}
            onClick={() => setBulkOpen(v=>!v)}
          >
            {bulkOpen ? 'Cancel Bulk' : 'Bulk Create'}
          </button>
        </div>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="relative rounded-lg p-6 mb-6 bg-white dark:bg-neutral-800 shadow flex flex-col gap-4 max-w-xl border border-neutral-200 dark:border-neutral-700">
          <h2 className="font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 text-lg">
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
            Create Role
          </h2>
          {creatingError && <div className="text-red-600 text-sm font-medium">{creatingError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
              <span>Role Name</span>
              <input
                className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                value={newRole.role}
                onChange={e=> setNewRole(r => ({ ...r, role: e.target.value }))}
                required
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
              <span>Abbreviation</span>
              <input
                className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                value={newRole.role_abbr}
                onChange={e=> setNewRole(r => ({ ...r, role_abbr: e.target.value }))}
                required
              />
            </label>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={creatingLoading}
              className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 active:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2 rounded-md text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-primary-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900"
            >
              {creatingLoading ? 'Saving...' : 'Create'}
            </button>
            <button
              type="button"
              onClick={()=> setCreating(false)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md border border-neutral-300 dark:border-neutral-600 text-sm font-medium bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

    {editingRole && (
  <form ref={editFormRef} onSubmit={submitEdit} className="relative rounded-lg p-6 mb-6 bg-white dark:bg-neutral-800 shadow flex flex-col gap-4 max-w-xl border border-neutral-200 dark:border-neutral-700 scroll-mt-24">
          <h2 className="font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 text-lg">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            Edit Role
          </h2>
          {editingError && <div className="text-red-600 text-sm font-medium">{editingError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
              <span>Role Name</span>
              <input
                className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                value={editingRole.role}
                onChange={e=> setEditingRole(r => ({ ...r, role: e.target.value }))}
                required
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
              <span>Abbreviation</span>
              <input
                className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                value={editingRole.role_abbr}
                onChange={e=> setEditingRole(r => ({ ...r, role_abbr: e.target.value }))}
                required
              />
            </label>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={editingLoading}
              className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 active:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2 rounded-md text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-primary-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900"
            >
              {editingLoading ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md border border-neutral-300 dark:border-neutral-600 text-sm font-medium bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {bulkOpen && (
        <div className={`relative ${isDragging ? 'ring-2 ring-accent-400/60 border-accent-500' : ''} rounded-lg p-6 mb-6 bg-white dark:bg-neutral-800 shadow flex flex-col gap-4 border border-neutral-200 dark:border-neutral-700 transition-colors`}
             onDragEnter={(e)=> { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
             onDragOver={(e)=> { e.preventDefault(); e.stopPropagation(); }}
             onDragLeave={(e)=> { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }}
             onDrop={(e)=> {
               e.preventDefault(); e.stopPropagation();
               setIsDragging(false);
               if (e.dataTransfer.files && e.dataTransfer.files.length) {
                 const file = e.dataTransfer.files[0];
                 const reader = new FileReader();
                 reader.onload = (evt) => {
                   const text = String(evt.target?.result || '');
                   setBulkInput(text.replace(/\r\n/g, '\n'));
                 };
                 reader.readAsText(file);
               } else {
                 const text = e.dataTransfer.getData('text');
                 if (text) setBulkInput(prev => (prev ? prev + '\n' + text : text));
               }
             }}
        >
          <h2 className="font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 text-lg">
            <span className="w-2 h-2 rounded-full bg-accent-500" />
            Bulk Create Roles
          </h2>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Paste lines in the format: <code className="px-1 py-0.5 bg-neutral-100 dark:bg-neutral-900 rounded">Role Name,ABBR</code> (comma or tab separated). Empty lines are ignored. Duplicates within this batch are skipped.
          </p>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer transition">
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleBulkFileChange} />
              <span className="font-medium text-neutral-700 dark:text-neutral-200">Upload CSV</span>
            </label>
            <a
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(templateCSV)}`}
              download="roles_template.csv"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-accent-400/60 bg-accent-100 hover:bg-accent-200 text-neutral-900 font-medium transition shadow-sm"
            >
              Download Template
            </a>
            <span className="text-neutral-500 dark:text-neutral-400">Header row optional: Role,Abbreviation</span>
            <span className="text-neutral-500 dark:text-neutral-400 hidden sm:inline">Drag & drop CSV file or text here</span>
          </div>
          <textarea
            value={bulkInput}
            onChange={(e)=> setBulkInput(e.target.value)}
            rows={6}
            placeholder={`Cashier,CASH\nManager,MGR`}
            className="w-full font-mono text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-accent-500 resize-y"
          />
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="text-neutral-700 dark:text-neutral-300">Parsed: <strong>{bulkParsed.length}</strong></span>
            {bulkErrors.length > 0 && <span className="text-red-600">Errors: {bulkErrors.length}</span>}
            {bulkSubmitting && (
              <span className="text-accent-700 dark:text-accent-400 font-medium">Uploading {bulkProgressCount} / {bulkParsed.length}</span>
            )}
          </div>
          {bulkSubmitting && (
            <div className="w-full h-2 rounded bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
              <div className="h-full bg-accent-500 transition-all" style={{ width: `${Math.round(bulkProgress*100)}%` }} />
            </div>
          )}
          {bulkErrors.length > 0 && (
            <ul className="text-xs text-red-600 space-y-1 max-h-32 overflow-auto pr-1">
              {bulkErrors.slice(0,15).map((err,i)=>(<li key={i}>• {err}</li>))}
              {bulkErrors.length > 15 && <li>...and {bulkErrors.length - 15} more</li>}
            </ul>
          )}
          {bulkParsed.length > 0 && (
            <div className="max-h-40 overflow-auto border border-neutral-200 dark:border-neutral-700 rounded-md bg-neutral-50 dark:bg-neutral-900/40">
              <table className="w-full text-xs">
                <thead className="bg-neutral-200/60 dark:bg-neutral-700/60 text-neutral-700 dark:text-neutral-200">
                  <tr>
                    <th className="text-left px-2 py-1 font-medium">Line</th>
                    <th className="text-left px-2 py-1 font-medium">Role</th>
                    <th className="text-left px-2 py-1 font-medium">Abbr</th>
                  </tr>
                </thead>
                <tbody>
                  {bulkParsed.map(r => (
                    <tr key={r._line} className="odd:bg-white even:bg-neutral-100/70 dark:odd:bg-neutral-800 dark:even:bg-neutral-800/60">
                      <td className="px-2 py-1 text-neutral-500">{r._line}</td>
                      <td className="px-2 py-1">{r.role}</td>
                      <td className="px-2 py-1">{r.role_abbr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex gap-3 pt-1">
            <button
              disabled={!bulkParsed.length || bulkErrors.length > 0 || bulkSubmitting}
              onClick={submitBulk}
              className="inline-flex items-center gap-2 bg-accent-600 hover:bg-accent-500 active:bg-accent-700 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-900 px-5 py-2 rounded-md text-sm font-semibold shadow focus:outline-none focus:ring-2 focus:ring-accent-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900"
              type="button"
            >
              {bulkSubmitting ? 'Creating...' : `Create ${bulkParsed.length || ''}`}
            </button>
            <button
              type="button"
              onClick={()=> { setBulkInput(''); setBulkParsed([]); setBulkErrors([]); setBulkOpen(false); }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md border border-neutral-300 dark:border-neutral-600 text-sm font-medium bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 transition"
            >Cancel</button>
          </div>
        </div>
      )}

  {error && <div className="p-4 mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-400 font-medium">{error}</div>}

  <div className="rounded-lg bg-transparent dark:bg-transparent md:bg-white md:dark:bg-neutral-800 md:overflow-hidden md:shadow md:border md:border-neutral-200 md:dark:border-neutral-700">
        <DataTable
          data={paged}
          columns={columns}
          loading={loading}
          emptyMessage={loading ? 'Loading roles...' : 'No roles found'}
          selectable={false} // we provide our own selection column
        />
      </div>

      <div className="mt-5">
        <Pagination
          page={page}
          totalPages={totalPages}
          pageSize={pageSize}
          pageSizeOptions={[10,20,50,100]}
          itemCountOnPage={paged.length}
          totalCount={sorted.length}
          onPageChange={(p)=> setPage(Math.min(Math.max(1, p), totalPages))}
          onPageSizeChange={(sz)=> { setPageSize(sz); setPage(1); }}
        />
      </div>

      <ConfirmationModal
        isOpen={deleteModal.open}
        title="Delete Role"
        message={(
          <div className="space-y-2">
            {impactLoading && (
              <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
                Computing impact...
              </div>
            )}
            <p>{deleteImpact || `Are you sure you want to delete role "${deleteModal.name}"?`}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">This action cannot be undone.</p>
          </div>
        )}
        confirmLabel="Delete"
        onCancel={() => { setDeleteModal({ open: false, id: null, name: '' }); setImpactLoading(false); setDeleteImpact(''); }}
        onConfirm={confirmDelete}
        type="danger"
      />

      <ConfirmationModal
        isOpen={bulkModal}
        title="Bulk Delete Roles"
        message={(
          <div className="space-y-2">
            <p>Delete {selected.size} selected role(s)? Roles with assigned users may be skipped.</p>
            {bulkImpactLoading && (
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
                Computing impact...
              </div>
            )}
            {bulkImpact && !bulkImpactLoading && <p className="text-xs text-gray-500 dark:text-gray-400">Impact: {bulkImpact}</p>}
          </div>
        )}
        confirmLabel="Delete"
        onCancel={() => setBulkModal(false)}
        onConfirm={bulkDelete}
        type="danger"
      />
      <InfoModal
        isOpen={blockedModal.open}
        title="Cannot Delete Role"
        message={`Role "${blockedModal.name}" has ${blockedModal.members} assigned user${blockedModal.members === 1 ? '' : 's'} and cannot be deleted. Reassign or remove users first.`}
        onClose={() => setBlockedModal({ open: false, name: '', members: 0 })}
      />
      <InfoModal
        isOpen={bulkBlockedModal.open}
        title="Cannot Bulk Delete"
        message={bulkBlockedModal.items.length ? `The selection includes ${bulkBlockedModal.items.length} role(s) with users and cannot be bulk deleted:\n` + bulkBlockedModal.items.slice(0,8).map(i=>`• ${i.name} (${i.users})`).join('\n') + (bulkBlockedModal.items.length>8?`\n...and ${bulkBlockedModal.items.length-8} more`:'') : 'Selected roles include users and cannot be deleted.'}
        onClose={() => setBulkBlockedModal({ open: false, items: [] })}
      />
    </MainLayout>
  );
};

export default RolesList;
