import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
// Switched to react-icons for reliable rendering (FontAwesome React V7 icons were not displaying)
// Reverted to Font Awesome CSS icons for reliability
import { fixInsecureAssetUrl } from '../utils/url.js';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { accountsAPI } from '../api/accounts.js';
import MainLayout from '../components/layout/MainLayout.jsx';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import { useDjangoPermissions } from '../hooks/useDjangoPermissions.js';
import { useAuth } from '../hooks/useAuth.js';
import Pagination from '../components/ui/Pagination.jsx';
import DataTable from '../components/ui/DataTable.jsx';

const UserManagement = () => {
  // Export state
  const [exporting, setExporting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user: authUser } = useAuth();
  
  // Django permissions
  const { hasPermission } = useDjangoPermissions();
  
  // State management
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRole, setFilterRole] = useState('all');
  const [roles, setRoles] = useState([]);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [userToSuspend, setUserToSuspend] = useState(null);
  const [showActivateModal, setShowActivateModal] = useState(false);
  const [userToActivate, setUserToActivate] = useState(null);
  const [showSelfActionModal, setShowSelfActionModal] = useState(false);
  const [attemptedSelfAction, setAttemptedSelfAction] = useState(null);
  const [selectedUserIds, setSelectedUserIds] = useState(new Set());
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkAction, setBulkAction] = useState(null); // 'delete' | 'suspend' | 'activate'
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [selectAllMode, setSelectAllMode] = useState('page'); // 'page' | 'filtered'
  const [bulkConfirmPage, setBulkConfirmPage] = useState(1);
  const BULK_CONFIRM_PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => {
    const stored = localStorage.getItem('user_page_size');
    return stored ? parseInt(stored) || 20 : 20;
  });
  const [totalCount, setTotalCount] = useState(0);
  const [baseTotalCount, setBaseTotalCount] = useState(0);

  const firstLoadRef = useRef(true);
  const fetchUsers = useCallback(async () => {
    const initial = firstLoadRef.current;
    try {
      if (initial) setLoading(true); else setIsFetching(true);
      setError(null);
      const params = {
        page: currentPage,
        page_size: pageSize,
        status: filterStatus !== 'all' ? filterStatus : undefined,
        role: filterRole !== 'all' ? filterRole : undefined,
        ordering: sortOrder === 'asc' ? sortBy : `-${sortBy}`,
        search: debouncedSearch || undefined,
      };
      const response = await accountsAPI.getProfiles(params);
      let usersData;
      if (response && response.results) {
        usersData = response.results;
        if (typeof response.count === 'number') setTotalCount(response.count);
      } else if (Array.isArray(response)) {
        usersData = response;
        setTotalCount(response.length);
      } else if (response && response.data) {
        usersData = Array.isArray(response.data) ? response.data : response.data.results || [];
      } else {
        usersData = [];
      }
      setUsers(Array.isArray(usersData) ? usersData : []);
      const isUnfiltered = filterStatus === 'all' && filterRole === 'all' && !debouncedSearch;
      if (isUnfiltered && typeof response?.count === 'number') {
        setBaseTotalCount(response.count);
      } else if (isUnfiltered && Array.isArray(usersData)) {
        setBaseTotalCount(usersData.length);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users. Please try again.');
      if (firstLoadRef.current) setUsers([]);
    } finally {
      if (firstLoadRef.current) firstLoadRef.current = false;
      setLoading(false);
      setIsFetching(false);
    }
  }, [currentPage, pageSize, filterStatus, filterRole, sortBy, sortOrder, debouncedSearch]);

  useEffect(() => { localStorage.setItem('user_page_size', String(pageSize)); }, [pageSize]);
  useEffect(() => { const h = setTimeout(() => setDebouncedSearch(searchTerm), 400); return () => clearTimeout(h); }, [searchTerm]);
  useEffect(() => { fetchUsers(); }, [fetchUsers]);
  useEffect(() => {
    let mounted = true;
    accountsAPI.getRoles().then(res => {
      if (!mounted) return;
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : [];
      setRoles(list);
    }).catch(() => {/* ignore */});
    return () => { mounted = false; };
  }, []);
  useEffect(() => { if (location.state?.message) { setSuccessMessage(location.state.message); navigate(location.pathname, { replace: true }); } }, [location, navigate]);

  const handleConfirmBulkAction = useCallback(async () => {
    if (!bulkAction || selectedUserIds.size === 0) return;
    setBulkProcessing(true);
    const ids = Array.from(selectedUserIds);
    try {
      if (bulkAction === 'delete') {
        await accountsAPI.bulkDeleteProfiles(ids);
        setUsers(prev => (Array.isArray(prev) ? prev : []).filter(u => !ids.includes(u.id)));
      } else if (bulkAction === 'suspend' || bulkAction === 'activate') {
        const newStatus = bulkAction === 'suspend' ? 'suspended' : 'active';
        const res = await accountsAPI.bulkUpdateProfileStatus(ids, newStatus);
        const offline = res && res._offline;
        setUsers(prev => (Array.isArray(prev) ? prev : []).map(u => ids.includes(u.id) ? { ...u, status: newStatus, _pendingUpdate: offline ? true : u._pendingUpdate } : u));
      }
      setError(null);
      if ((selectedUserIds.size > users.length || selectAllMode === 'filtered') && navigator.onLine) {
        try { await fetchUsers(); } catch { /* ignore */ }
      }
    } catch (err) {
      console.error('Bulk action error:', err);
      setError(`Bulk ${bulkAction} failed. Please try again.`);
    } finally {
      setBulkProcessing(false);
      setShowBulkModal(false);
      setBulkAction(null);
      setSelectedUserIds(new Set());
    }
  }, [bulkAction, selectedUserIds, users, selectAllMode, fetchUsers]);

  const retryFetchUsers = useCallback(() => {
    setError(null);
    fetchUsers();
  }, [fetchUsers]);


  // Sort users only (server already applies filters); memoize to avoid work each keystroke
  const filteredUsers = useMemo(() => {
    const currentIsSuper = !!authUser?.is_superuser;
    return (Array.isArray(users) ? users : [])
      .filter(u => u && u.user)
      // Exclude superusers if current auth user is not a superuser. Some APIs may omit is_superuser, so fall back to role naming heuristics.
      .filter(u => {
        if (currentIsSuper) return true; // show all
        const isFlagSuper = u.user?.is_superuser === true; // explicit flag
        const roleName = (u.role?.role || u.role_name || '').toString().toLowerCase();
        const looksLikeSuperRole = roleName.includes('super') && roleName.includes('user');
        return !(isFlagSuper || looksLikeSuperRole);
      })
      .slice() // copy before sort
      .sort((a, b) => {
        if (!a || !a.user || !b || !b.user) return 0;
        let aValue, bValue;
        switch (sortBy) {
          case 'username':
            aValue = (a.user.username || '').toLowerCase();
            bValue = (b.user.username || '').toLowerCase();
            break;
          case 'email':
            aValue = (a.user.email || '').toLowerCase();
            bValue = (b.user.email || '').toLowerCase();
            break;
          case 'status':
            aValue = a.status || '';
            bValue = b.status || '';
            break;
          case 'created_at':
            aValue = new Date(a.user.date_joined || 0).getTime();
            bValue = new Date(b.user.date_joined || 0).getTime();
            break;
          default:
            return 0;
        }
        if (sortOrder === 'asc') return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      });
  }, [users, sortBy, sortOrder, authUser?.is_superuser]);

  // Names displayed in bulk confirmation modal
  const selectedBulkUserNames = useMemo(() => {
    return filteredUsers
      .filter(u => selectedUserIds.has(u.id))
      .map(u => `${u.user?.first_name || ''} ${u.user?.last_name || ''}`.trim() || (u.user?.username || 'unknown'));
  }, [filteredUsers, selectedUserIds]);

  // Columns for DataTable
  const userColumns = useMemo(() => [
    {
      id: 'user',
      header: 'User',
      className: 'whitespace-nowrap',
      sortable: true,
      sortKey: 'username',
      Cell: (row) => (
        <div className="flex items-center">
          <div className="h-9 w-9 2xs:h-10 2xs:w-10 sm:h-11 sm:w-11 bg-neutral-300 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
            {row.profile_pic ? (
              <img
                src={fixInsecureAssetUrl(row.profile_pic)}
                alt={`${row.user?.first_name || ''} ${row.user?.last_name || ''}`}
                className="h-full w-full object-cover"
                onError={(e) => {
                  const initials = row.user?.first_name?.charAt(0) || row.user?.username?.charAt(0) || 'U';
                  e.target.outerHTML = `<span class='text-sm font-medium text-neutral-700 flex items-center justify-center h-full w-full'>${initials}</span>`;
                }}
              />
            ) : (
              <span className="text-sm font-medium text-neutral-700">
                {row.user?.first_name?.charAt(0) || row.user?.username?.charAt(0) || 'U'}
              </span>
            )}
          </div>
          <div className="ml-2 min-w-0">
            <div className="text-[13px] font-semibold text-neutral-900 dark:text-white max-w-[8rem] 2xs:max-w-[9.5rem] truncate" title={`${row.user?.first_name || ''} ${row.user?.last_name || ''}`.trim()}>
              <button
                onClick={() => navigate(`/users/detail/${row.id}`)}
                className="hover:text-primary-400 dark:hover:text-primary-400 transition-colors duration-200 cursor-pointer bg-transparent dark:bg-transparent hover:bg-transparent dark:hover:bg-transparent focus:bg-transparent active:bg-transparent border-none outline-none p-0 text-left font-semibold text-[13px] text-neutral-900 dark:text-white"
              >
                {row.user?.first_name || ''} {row.user?.last_name || ''}
              </button>
            </div>
            <div className="text-[11px] 2xs:text-[12px] text-start text-neutral-500 dark:text-neutral-400 truncate max-w-[8rem] 2xs:max-w-[9.5rem]" title={`@${row.user?.username || 'unknown'}`}>
              @{row.user?.username || 'unknown'}
            </div>
            {(row._pendingCreate || row._pendingUpdate) && (
              <div className="mt-0.5 flex items-center gap-1">
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide ${row._pendingCreate ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'}`}>
                  {row._pendingCreate ? 'Queued' : 'Pending Sync'}
                  <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
                </span>
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'email',
      header: 'Email',
      className: 'whitespace-nowrap',
      accessor: (row) => row.user?.email || 'N/A',
      label: 'Email',
  sortable: true,
  sortKey: 'email',
  mobileTruncate: 22,
  mobileNoTruncate: true,
    },
    {
      id: 'status',
      header: 'Status',
      className: 'whitespace-nowrap',
      Cell: (row) => (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
          row.status === 'active'
            ? 'bg-primary-100 text-primary-800'
            : 'bg-red-100 text-red-800'
        }`}>
          {row.status || 'unknown'}
        </span>
      ),
      label: 'Status',
      mobileTruncate: 12,
  sortable: true,
  sortKey: 'status',
    },
    {
      id: 'role',
      header: 'Role',
      className: 'whitespace-nowrap',
      accessor: (row) => row.role?.role || row.role_name || 'No Role',
      label: 'Role',
      mobileTruncate: 18,
      sortable: true,
      sortKey: 'role',
    },
    {
      id: 'phone',
      header: 'Phone',
      className: 'whitespace-nowrap',
      accessor: (row) => row.phone1 || 'N/A',
      label: 'Phone',
      mobileHidden: true,
    },
    {
      id: 'created_at',
      header: 'Created',
      className: 'whitespace-nowrap',
      Cell: (row) => (
        <span className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-nowrap">{new Date(row.user?.date_joined || row.created_at || 0).toLocaleString()}</span>
      ),
      label: 'Created',
      mobileNoTruncate: true,
      sortable: true,
      sortKey: 'created_at',
    },
  ], [navigate]);

  // Handle status toggle
  const handleStatusToggle = async (userId, currentStatus) => {
    const user = users.find(u => u.id === userId);
    // Prevent suspending self
    if (currentStatus === 'active' && user && authUser) {
      const authUserId = authUser.user_id || authUser.id;
      if (user.user?.id === authUserId) {
        setAttemptedSelfAction('suspend');
        setShowSelfActionModal(true);
        return; // Block action
      }
    }
    
    // If user is trying to suspend, show suspend confirmation modal
    if (currentStatus === 'active') {
      setUserToSuspend(user);
      setShowSuspendModal(true);
      return;
    }
    
    // If user is trying to activate, show activate confirmation modal
    if (currentStatus === 'suspended') {
      setUserToActivate(user);
      setShowActivateModal(true);
      return;
    }
  };

  // Handle confirmed suspension
  const handleConfirmSuspend = async () => {
    if (!userToSuspend) return;
    
    try {
      await accountsAPI.updateProfileStatus(userToSuspend.id, 'suspended');
      setUsers(prevUsers => 
        (Array.isArray(prevUsers) ? prevUsers : []).map(user => 
          user.id === userToSuspend.id ? { ...user, status: 'suspended' } : user
        )
      );
    } catch (err) {
      console.error('Error suspending user:', err);
      setError('Failed to suspend user. Please try again.');
    } finally {
      setUserToSuspend(null);
      setShowSuspendModal(false);
    }
  };

  // Handle cancel suspension
  const handleCancelSuspend = () => {
    setUserToSuspend(null);
    setShowSuspendModal(false);
  };

  // Handle confirmed activation
  const handleConfirmActivate = async () => {
    if (!userToActivate) return;
    
    try {
      await accountsAPI.updateProfileStatus(userToActivate.id, 'active');
      setUsers(prevUsers => 
        (Array.isArray(prevUsers) ? prevUsers : []).map(user => 
          user.id === userToActivate.id ? { ...user, status: 'active' } : user
        )
      );
    } catch (err) {
      console.error('Error activating user:', err);
      setError('Failed to activate user. Please try again.');
    } finally {
      setUserToActivate(null);
      setShowActivateModal(false);
    }
  };

  // Handle cancel activation
  const handleCancelActivate = () => {
    setUserToActivate(null);
    setShowActivateModal(false);
  };

  // Build export header info
  const buildHeaderInfo = (mode /* 'Export' | 'Print' */) => {
    const title = `User Management — ${mode}`;
    const parts = [];
    if (filterStatus && filterStatus !== 'all') parts.push(`Status: ${filterStatus}`);
    if (filterRole && filterRole !== 'all') {
      const r = roles?.find?.(x => String(x.id) === String(filterRole));
      parts.push(`Role: ${r?.role || filterRole}`);
    }
    if (debouncedSearch) parts.push(`Search: "${debouncedSearch}"`);
    const subtitle = parts.length ? parts.join('  |  ') : 'All users';
    return { title, subtitle };
  };

  // Fetch all users matching current filters (no pagination) for export
  const fetchAllForExport = async () => {
    let all = [];
    let pageNum = 1;
    const batchSize = 500;
    const baseParams = {
      page: undefined,
      page_size: undefined,
      status: filterStatus !== 'all' ? filterStatus : undefined,
      role: filterRole !== 'all' ? filterRole : undefined,
      search: debouncedSearch || undefined,
      sort_by: sortBy || undefined,
      sort_order: sortOrder || undefined,
    };
  while (true) {
      const data = await accountsAPI.getProfiles({ ...baseParams, page: pageNum, page_size: batchSize });
      const results = (data && data.results) ? data.results : (Array.isArray(data) ? data : []);
      all = all.concat(results);
      const doneByCount = data?.count && all.length >= data.count;
      const noNext = !data?.next;
      if (doneByCount || noNext || results.length === 0) break;
      pageNum += 1;
      if (pageNum > 400) break; // safety cap
    }
    return all;
  };

  // Helper: fetch image URL as data URL (base64) for embedding in PDF
  const toDataURL = async (url) => {
    try {
      const res = await fetch(fixInsecureAssetUrl(url), { mode: 'cors', cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      return await new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onerror = reject;
        fr.onload = () => resolve(fr.result);
        fr.readAsDataURL(blob);
      });
    } catch {
      return null;
    }
  };

  // Helper: preload profile pictures with simple concurrency limit
  const preloadAvatars = async (items, concurrency = 10) => {
    const map = new Map();
    let index = 0;
    const workers = Array.from({ length: Math.max(1, concurrency) }, async () => {
      while (index < items.length) {
        const i = index++;
        const u = items[i];
        const url = u?.profile_pic;
        let dataUrl = null;
        if (url) {
          dataUrl = await toDataURL(url);
        }
        map.set(u?.id, dataUrl);
      }
    });
    await Promise.all(workers);
    return map;
  };

  const exportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const dataset = await fetchAllForExport();
      const headers = ['Profile ID','Username','Full Name','Email','Status','Role','Phone'];
      const rows = dataset.map(u => {
        const username = u?.user?.username || '';
        const fullName = `${u?.user?.first_name || ''} ${u?.user?.last_name || ''}`.trim();
        const email = u?.user?.email || '';
        const status = u?.status || '';
        const roleName = (u?.role?.role) || u?.role_name || '';
        const phone = u?.phone1 || '';
        return [u?.id ?? '', username, fullName, email, status, roleName, phone];
      });
      const esc = (v) => '"' + String(v).replace(/"/g, '""') + '"';
      const csv = [headers.join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `users_${Date.now()}.csv`; a.click(); URL.revokeObjectURL(url);
    } catch (e) {
      console.error('CSV export failed', e);
      alert('CSV export failed. Check console for details.');
    } finally {
      setExporting(false);
    }
  };

  const exportPdf = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const [jsPdfModule, autoTableModule] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
      ]);
      const jsPDF = jsPdfModule.jsPDF || jsPdfModule.default || jsPdfModule;
      const autoTableFn = autoTableModule.default || autoTableModule.autoTable || (doc => doc.autoTable);
      const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const centerX = pageWidth / 2; const marginX = 40; let cursorY = 25;
      const { title, subtitle } = buildHeaderInfo('Export'); const logoWidth = 120; const logoHeight = 40; const spacing = 16;
      doc.setFont('helvetica','bold'); doc.setFontSize(20);
      const titleWidth = doc.getTextWidth(title);
      try {
        const logoPath = '/logo3.png';
        const img = await fetch(logoPath).then(r=> r.ok? r.blob():Promise.reject()).then(b=> new Promise(res=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.readAsDataURL(b); }));
        const groupWidth = logoWidth + spacing + titleWidth; const startX = Math.max(marginX, centerX - groupWidth/2);
        doc.addImage(img, 'PNG', startX, cursorY, logoWidth, logoHeight); const baseline = cursorY + logoHeight/2 + 7; doc.text(title, startX + logoWidth + spacing, baseline);
      } catch {
        const placeholder = 'LOGO'; doc.setFontSize(12); const placeholderWidth = doc.getTextWidth(placeholder)+12; const groupWidth = placeholderWidth + spacing + titleWidth; const startX = Math.max(marginX, centerX - groupWidth/2);
        doc.setDrawColor(180); doc.setFillColor(245,245,245); doc.rect(startX, cursorY, placeholderWidth, logoHeight, 'F'); doc.setTextColor(80); doc.text(placeholder, startX + placeholderWidth/2, cursorY + logoHeight/2 + 4, { align:'center' }); doc.setFontSize(20); doc.setFont('helvetica','bold'); const baseline = cursorY + logoHeight/2 + 7; doc.text(title, startX + placeholderWidth + spacing, baseline);
      }
      cursorY += logoHeight + 8;
      if (subtitle) { doc.setFont('helvetica','normal'); doc.setFontSize(11); doc.setTextColor(60); doc.text(subtitle, centerX, cursorY, { align:'center' }); cursorY += 18; }
      const dataset = await fetchAllForExport();
      const meta = `Generated: ${new Date().toLocaleString()}    |    Rows: ${dataset.length}`; doc.setFontSize(10); doc.setTextColor(60); doc.text(meta, centerX, cursorY, { align:'center' });
      cursorY += 18; doc.setDrawColor(200); doc.line(marginX, cursorY - 8, pageWidth - marginX, cursorY - 8);
      // Preload avatars
      const avatarMap = await preloadAvatars(dataset, 10);
      const columns = [
        { header: 'Photo', dataKey: 'photo' },
        { header: 'Profile ID', dataKey: 'id' },
        { header: 'Username', dataKey: 'username' },
        { header: 'Full Name', dataKey: 'full_name' },
        { header: 'Email', dataKey: 'email' },
        { header: 'Status', dataKey: 'status' },
        { header: 'Role', dataKey: 'role' },
        { header: 'Phone', dataKey: 'phone' },
      ];
      const rows = dataset.map(u => ({
        photo: '', // drawn manually
        id: u?.id ?? '',
        username: u?.user?.username || '',
        full_name: `${u?.user?.first_name || ''} ${u?.user?.last_name || ''}`.trim(),
        email: u?.user?.email || '',
        status: u?.status || '',
        role: (u?.role?.role) || u?.role_name || '',
        phone: u?.phone1 || '',
        _initial: (u?.user?.first_name?.charAt(0) || u?.user?.username?.charAt(0) || 'U').toUpperCase(),
        _id: u?.id,
      }));
      const autoTableOptions = {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        columns,
        body: rows,
        styles: { fontSize: 8, cellPadding: 3, overflow: 'line', valign: 'middle' },
        headStyles: { fillColor: [10,112,41], halign: 'left', fontSize: 9, fontStyle: 'bold', textColor: 255 },
        columnStyles: { photo: { cellWidth: 42, halign: 'center' } },
        alternateRowStyles: { fillColor: [245,245,245] },
        didDrawCell: (data) => {
          if (data.section === 'body' && data.column.dataKey === 'photo') {
            const raw = data.row.raw || {};
            const id = raw._id;
            const img = avatarMap.get(id);
            const imgSize = Math.min(28, data.cell.height - 6);
            const cx = data.cell.x + (data.cell.width / 2);
            const cy = data.cell.y + (data.cell.height / 2);
            const r = imgSize / 2;
            if (img) {
              const format = img.startsWith('data:image/png') ? 'PNG' : 'JPEG';
              try {
                // Draw subtle border behind
                doc.setDrawColor(210); doc.setLineWidth(0.6); doc.setFillColor(255,255,255);
                doc.circle(cx, cy, r, 'DF');
                // Clip to circle and draw image
                if (typeof doc.saveGraphicsState === 'function') {
                  doc.saveGraphicsState();
                  if (typeof doc.beginPath === 'function') doc.beginPath();
                  doc.circle(cx, cy, r);
                  if (typeof doc.clip === 'function') doc.clip();
                  doc.addImage(img, format, cx - r, cy - r, imgSize, imgSize, undefined, 'FAST');
                  doc.restoreGraphicsState();
                } else {
                  // Fallback without clip
                  doc.addImage(img, format, cx - r, cy - r, imgSize, imgSize, undefined, 'FAST');
                }
              } catch { /* ignore */ }
            } else {
              // Placeholder circular avatar with initial
              try {
                doc.setDrawColor(210); doc.setLineWidth(0.6); doc.setFillColor(235,235,235);
                doc.circle(cx, cy, r, 'DF');
                doc.setTextColor(90); doc.setFontSize(9);
                const ch = String(raw._initial || 'U');
                doc.text(ch, cx, cy + 3, { align: 'center' });
              } catch { /* ignore */ }
            }
          }
        },
        didDrawPage: (data) => {
          const pageCount = doc.internal.getNumberOfPages(); doc.setFontSize(8); doc.setTextColor(120);
          const str = `Page ${data.pageNumber} / ${pageCount}`; doc.text(str, data.settings.margin.left, doc.internal.pageSize.getHeight() - 20);
        }
      };
      if (typeof autoTableFn === 'function') { try { autoTableFn(doc, autoTableOptions); } catch { if (typeof doc.autoTable === 'function') doc.autoTable(autoTableOptions); else throw new Error('autoTable failed'); } }
      else if (typeof doc.autoTable === 'function') { doc.autoTable(autoTableOptions); }
      doc.save(`users_${Date.now()}.pdf`);
    } catch (e) {
      console.error('PDF export failed', e);
      alert('PDF export failed. Open console for details.');
    } finally {
      setExporting(false);
    }
  };

  const printPdf = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const [jsPdfModule, autoTableModule] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
      ]);
      const jsPDF = jsPdfModule.jsPDF || jsPdfModule.default || jsPdfModule; const autoTableFn = autoTableModule.default || autoTableModule.autoTable || (doc => doc.autoTable);
      const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth(); const centerX = pageWidth / 2; const marginX = 40; let cursorY = 25;
      const { title, subtitle } = buildHeaderInfo('Print'); const logoWidth = 120; const logoHeight = 40; const spacing = 16;
      doc.setFont('helvetica','bold'); doc.setFontSize(20); const titleWidth = doc.getTextWidth(title);
      try {
        const logoPath = '/logo3.png'; const img = await fetch(logoPath).then(r=> r.ok? r.blob():Promise.reject()).then(b=> new Promise(res=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.readAsDataURL(b); }));
        const groupWidth = logoWidth + spacing + titleWidth; const startX = Math.max(marginX, centerX - groupWidth/2); doc.addImage(img, 'PNG', startX, cursorY, logoWidth, logoHeight); const baseline = cursorY + logoHeight/2 + 7; doc.text(title, startX + logoWidth + spacing, baseline);
      } catch {
        const placeholder = 'LOGO'; doc.setFontSize(12); const placeholderWidth = doc.getTextWidth(placeholder)+12; const groupWidth = placeholderWidth + spacing + titleWidth; const startX = Math.max(marginX, centerX - groupWidth/2); doc.setDrawColor(180); doc.setFillColor(245,245,245); doc.rect(startX, cursorY, placeholderWidth, logoHeight, 'F'); doc.setTextColor(80); doc.text(placeholder, startX + placeholderWidth/2, cursorY + logoHeight/2 + 4, { align:'center' }); doc.setFontSize(20); doc.setFont('helvetica','bold'); const baseline = cursorY + logoHeight/2 + 7; doc.text(title, startX + placeholderWidth + spacing, baseline);
      }
      cursorY += logoHeight + 8; if (subtitle) { doc.setFont('helvetica','normal'); doc.setFontSize(11); doc.setTextColor(60); doc.text(subtitle, centerX, cursorY, { align:'center' }); cursorY += 18; }
      const dataset = await fetchAllForExport(); const meta = `Generated: ${new Date().toLocaleString()}    |    Rows: ${dataset.length}`; doc.setFontSize(10); doc.setTextColor(60); doc.text(meta, centerX, cursorY, { align:'center' });
      cursorY += 18; doc.setDrawColor(200); doc.line(marginX, cursorY - 8, pageWidth - marginX, cursorY - 8);
      // Preload avatars
      const avatarMap = await preloadAvatars(dataset, 10);
      const columns = [
        { header: 'Photo', dataKey: 'photo' },
        { header: 'Profile ID', dataKey: 'id' },
        { header: 'Username', dataKey: 'username' },
        { header: 'Full Name', dataKey: 'full_name' },
        { header: 'Email', dataKey: 'email' },
        { header: 'Status', dataKey: 'status' },
        { header: 'Role', dataKey: 'role' },
        { header: 'Phone', dataKey: 'phone' },
      ];
      const rows = dataset.map(u => ({
        photo: '',
        id: u?.id ?? '',
        username: u?.user?.username || '',
        full_name: `${u?.user?.first_name || ''} ${u?.user?.last_name || ''}`.trim(),
        email: u?.user?.email || '',
        status: u?.status || '',
        role: (u?.role?.role) || u?.role_name || '',
        phone: u?.phone1 || '',
        _initial: (u?.user?.first_name?.charAt(0) || u?.user?.username?.charAt(0) || 'U').toUpperCase(),
        _id: u?.id,
      }));
      const autoTableOptions = {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        columns,
        body: rows,
        styles: { fontSize: 8, cellPadding: 3, overflow: 'line', valign: 'middle' },
        headStyles: { fillColor: [10,112,41], halign: 'left', fontSize: 9, fontStyle: 'bold', textColor: 255 },
        columnStyles: { photo: { cellWidth: 28, halign: 'center' } },
        alternateRowStyles: { fillColor: [245,245,245] },
        didDrawCell: (data) => {
          if (data.section === 'body' && data.column.dataKey === 'photo') {
            const raw = data.row.raw || {};
            const id = raw._id;
            const img = avatarMap.get(id);
            const imgSize = Math.min(22, data.cell.height - 4);
            const x = data.cell.x + 4;
            const y = data.cell.y + (data.cell.height - imgSize) / 2;
            if (img) {
              const format = img.startsWith('data:image/png') ? 'PNG' : 'JPEG';
              try { doc.addImage(img, format, x, y, imgSize, imgSize, undefined, 'FAST'); } catch { /* ignore */ }
            } else {
              try {
                doc.setDrawColor(200); doc.setFillColor(235,235,235);
                doc.circle(x + imgSize/2, y + imgSize/2, imgSize/2, 'F');
                doc.setTextColor(90); doc.setFontSize(8);
                const ch = String(raw._initial || 'U');
                doc.text(ch, x + imgSize/2, y + imgSize/2 + 2, { align: 'center' });
              } catch { /* ignore */ }
            }
          }
        },
        didDrawPage: (data) => { const pageCount = doc.internal.getNumberOfPages(); doc.setFontSize(8); doc.setTextColor(120); const str = `Page ${data.pageNumber} / ${pageCount}`; doc.text(str, data.settings.margin.left, doc.internal.pageSize.getHeight() - 20); }
      };
      if (typeof autoTableFn === 'function') { try { autoTableFn(doc, autoTableOptions); } catch { if (typeof doc.autoTable === 'function') doc.autoTable(autoTableOptions); else throw new Error('autoTable failed'); } } else if (typeof doc.autoTable === 'function') { doc.autoTable(autoTableOptions); }
      const blob = doc.output('blob'); const url = URL.createObjectURL(blob);
      const iframe = document.createElement('iframe'); iframe.style.position = 'fixed'; iframe.style.right = '0'; iframe.style.bottom = '0'; iframe.style.width = '1px'; iframe.style.height = '1px'; iframe.style.opacity = '0'; iframe.src = url; iframe.onload = () => { const win = iframe.contentWindow; if (!win) return; setTimeout(() => { const cleanup = () => { try { document.body.removeChild(iframe); } catch { /* ignore */ } URL.revokeObjectURL(url); }; try { win.onafterprint = cleanup; } catch { /* ignore */ } try { win.focus(); win.print(); } catch { setTimeout(cleanup, 5000); } setTimeout(() => { try { if (document.body.contains(iframe)) document.body.removeChild(iframe); } catch { /* ignore */ } URL.revokeObjectURL(url); }, 60000); }, 600); };
      document.body.appendChild(iframe);
    } catch (e) {
      console.error('Print PDF failed', e);
      alert('Print PDF failed. Check console for details.');
    } finally {
      setExporting(false);
    }
  };

  // Handle delete user
  const handleDeleteUser = (user) => {
    // Prevent deleting self
    if (user && authUser) {
      const authUserId = authUser.user_id || authUser.id;
      if (user.user?.id === authUserId) {
        setAttemptedSelfAction('delete');
        setShowSelfActionModal(true);
        return; // Block action
      }
    }
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  // Handle confirmed delete
  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    
    try {
      // Pass true for deleteUser parameter to delete both profile and user account
      await accountsAPI.deleteProfile(userToDelete.id, true);
      setUsers(prevUsers => (Array.isArray(prevUsers) ? prevUsers : []).filter(user => user.id !== userToDelete.id));
      setError(null); // Clear any existing errors
    } catch (err) {
      console.error('Error deleting user:', err);
      setError('Failed to delete user. Please try again.');
    } finally {
      setUserToDelete(null);
      setShowDeleteModal(false);
    }
  };

  // Handle cancel delete
  const handleCancelDelete = () => {
    setUserToDelete(null);
    setShowDeleteModal(false);
  };

  if (loading) {
    return (
      <MainLayout title="User Management" subtitle="Loading users...">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <svg className="animate-spin h-8 w-8 text-primary-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-neutral-600 dark:text-neutral-400">Loading users...</p>
          </div>
        </div>
      </MainLayout>
    );
  }
  // MAIN RENDER
  return (
    <>
    <MainLayout title="User Management" subtitle="Manage user accounts and profiles">
      <div className="max-w-7xl mx-auto ">
        <div className="space-y-6">
          {/* Action Row: Search + Add User */}
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            {/* Search Users */}
            <div className="w-full md:flex-1">
              
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-4 w-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1010.5 18.5a7.5 7.5 0 006.15-3.85z" />
                  </svg>
                </span>
                <input
                  id="user-search"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search user by name, username, or email..."
                  className="w-full pl-9 pr-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                />
                {(isFetching && !loading) && (
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    <svg className="animate-spin h-4 w-4 text-neutral-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </span>
                )}
              </div>
            </div>
            <div className="flex md:justify-end">
              <button
                onClick={() => navigate('/users/add')}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors duration-200 flex items-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add User
              </button>
            </div>
          </div>

          {/* Export buttons (desktop + mobile) */}
          <div className="mt-2">
            <div className="flex flex-col md:flex-row md:items-end gap-2 md:gap-3">
              {/* Desktop */}
              <div className="hidden md:flex flex-col gap-1 flex-1 min-w-[260px] max-w-[520px]">
                
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={exportCsv}
                    disabled={exporting}
                    className="h-9 sm:h-10 px-3 sm:px-4 rounded-lg border text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span>{exporting ? 'Please wait…' : 'Export CSV'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportPdf}
                    disabled={exporting}
                    className="h-9 sm:h-10 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 border border-primary-600 dark:border-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span>{exporting ? 'Generating…' : 'Export PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={printPdf}
                    disabled={exporting}
                    className="h-9 sm:h-10 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium border bg-primary-50 text-primary-700 border-primary-200 hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 dark:bg-primary-900/20 dark:text-primary-300 dark:border-primary-800 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span>{exporting ? 'Generating…' : 'Print'}</span>
                  </button>
                </div>
              </div>
              {/* Mobile */}
              <div className="md:hidden flex flex-col gap-1">
                <label className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Export</label>
                <div className="flex gap-2">
                  <button type="button" onClick={exportCsv} disabled={exporting} className="flex-1 h-9 sm:h-10 px-3 sm:px-4 rounded-lg border text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed">{exporting ? 'Please wait…' : 'Export CSV'}</button>
                  <button type="button" onClick={exportPdf} disabled={exporting} className="flex-1 h-9 sm:h-10 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 border border-primary-600 dark:border-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 disabled:opacity-60 disabled:cursor-not-allowed">{exporting ? 'Generating…' : 'Export PDF'}</button>
                  <button type="button" onClick={printPdf} disabled={exporting} className="flex-1 h-9 sm:h-10 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium border bg-primary-50 text-primary-700 border-primary-200 hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 dark:bg-primary-900/20 dark:text-primary-300 dark:border-primary-800 disabled:opacity-60 disabled:cursor-not-allowed">{exporting ? 'Generating…' : 'Print'}</button>
                </div>
              </div>
            </div>
          </div>

          {successMessage && (
            <div className="p-4 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-lg">
              <p className="text-primary-700 dark:text-primary-400">{successMessage}</p>
              <button
                onClick={() => setSuccessMessage(null)}
                className="mt-2 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-200"
              >
                Dismiss
              </button>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-red-700 dark:text-red-400">{error}</p>
              <div className="mt-2 flex space-x-2">
                <button
                  onClick={() => setError(null)}
                  className="text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
                >
                  Dismiss
                </button>
                <button
                  onClick={retryFetchUsers}
                  className="text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 font-medium"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Filters (Search moved above) */}
          <div className="bg-white  dark:bg-neutral-800 rounded-lg shadow p-6">
            {/* Mobile combined heading */}
            <h3 className="block md:hidden text-center text-sm font-semibold text-neutral-800 dark:text-neutral-100 mb-4 tracking-wide">
              Filter / Sort
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Status Filter */}
              <div>
                <label className="hidden md:block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Filter by Status
                </label>
                <select
                  aria-label="Filter by Status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              {/* Role Filter */}
              <div>
                <label className="hidden md:block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Filter by Role
                </label>
                <select
                  aria-label="Filter by Role"
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                >
                  <option value="all">All Roles</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>{role.role}</option>
                  ))}
                </select>
              </div>
              {/* Unified Sort */}
              <div>
                <label className="hidden md:block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Sort
                </label>
                <select
                  aria-label="Sort"
                  value={`${sortBy}:${sortOrder}`}
                  onChange={(e) => {
                    const [field, dir] = e.target.value.split(':');
                    setSortBy(field); setSortOrder(dir);
                  }}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                >
                  <option value="created_at:desc">Date Created (Newest)</option>
                  <option value="created_at:asc">Date Created (Oldest)</option>
                  <option value="username:asc">Username (A-Z)</option>
                  <option value="username:desc">Username (Z-A)</option>
                  <option value="email:asc">Email (A-Z)</option>
                  <option value="email:desc">Email (Z-A)</option>
                  <option value="status:asc">Status (A-Z)</option>
                  <option value="status:desc">Status (Z-A)</option>
                </select>
                <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 hidden md:block">Tip: Click column headers to sort too.</p>
              </div>
            </div>
           </div>

          {/* Users Table */}
          <div className="bg-transparent dark:bg-transparent md:bg-white md:dark:bg-neutral-800 rounded-lg md:shadow md:overflow-hidden">
            {/* Bulk action toolbar */}
            {selectedUserIds.size > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-neutral-50 dark:bg-neutral-700 border-b border-neutral-200 dark:border-neutral-600">
                <div className="text-sm text-neutral-700 dark:text-neutral-300 font-medium">
                  {selectedUserIds.size} selected
                  {selectAllMode === 'filtered' && (
                    <span className="ml-2 text-xs text-neutral-500 dark:text-neutral-400">(across all filtered results)</span>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap">
                  {/* Selection scope toggle */}
                  <div className="flex items-center gap-1 mr-2">
                    <label className="text-xs text-neutral-600 dark:text-neutral-300">Scope:</label>
                    <select
                      className="text-xs px-2 py-1 border rounded bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600"
                      value={selectAllMode}
                      onChange={(e) => {
                        const mode = e.target.value;
                        setSelectAllMode(mode);
                        if (mode === 'filtered') {
                          accountsAPI.profileIds({
                            status: filterStatus !== 'all' ? filterStatus : undefined,
                            role: filterRole !== 'all' ? filterRole : undefined,
                            search: debouncedSearch || undefined,
                          }).then(data => {
                            setSelectedUserIds(new Set((data.ids || [])));
                            if (data.truncated) {
                              setError(`Selection truncated to ${data.max_return} items (server cap).`);
                            }
                          }).catch(() => setError('Failed to load full selection IDs'));
                        } else {
                          setSelectedUserIds(new Set());
                        }
                      }}
                    >
                      <option value="page">Current Page</option>
                      <option value="filtered">All Filtered</option>
                    </select>
                  </div>
                  {hasPermission('accounts.change_profile') && (
                    <>
                      <button
                        disabled={bulkProcessing}
                        onClick={() => {
                          const selfProfileId = authUser?.profile?.id;
                          if (selfProfileId && selectedUserIds.has(selfProfileId)) {
                            setAttemptedSelfAction('bulk-suspend');
                            setShowSelfActionModal(true);
                            return;
                          }
                          setBulkAction('suspend');
                          setShowBulkModal(true);
                        }}
                        className="px-3 py-1 rounded-md text-xs font-medium bg-accent-100 text-accent-700 hover:bg-accent-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Suspend
                      </button>
                      <button
                        disabled={bulkProcessing}
                        onClick={() => { setBulkAction('activate'); setShowBulkModal(true); }}
                        className="px-3 py-1 rounded-md text-xs font-medium bg-primary-100  text-primary-700 hover:bg-primary-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Activate
                      </button>
                    </>
                  )}
                  {hasPermission('accounts.delete_profile') && (
                    <button
                      disabled={bulkProcessing}
                      onClick={() => {
                        const selfProfileId = authUser?.profile?.id;
                        if (selfProfileId && selectedUserIds.has(selfProfileId)) {
                          setAttemptedSelfAction('bulk-delete');
                          setShowSelfActionModal(true);
                          return;
                        }
                        setBulkAction('delete');
                        setShowBulkModal(true);
                      }}
                      className="px-3 py-1 rounded-md text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Delete
                    </button>
                  )}
                  <button
                    disabled={bulkProcessing}
                    onClick={() => setSelectedUserIds(new Set())}
                    className="px-3 py-1 rounded-md text-xs font-medium bg-neutral-200 dark:bg-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-300 dark:hover:bg-neutral-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
            <DataTable
              columns={userColumns}
              data={filteredUsers}
              keyField="id"
              loading={loading}
              emptyMessage={searchTerm || filterStatus !== 'all' || filterRole !== 'all' ? 'No users match your search criteria.' : 'No users found.'}
              selectable={true}
              selected={selectedUserIds}
              mobileCardLayout="stacked"
              mobileCardStyle="elevated"
              stickyCheckbox={true}
              stickyFirstDataColumn={true}
              sortField={sortBy}
              sortDirection={sortOrder}
              onSortChange={(field, direction) => {
                setSortBy(field);
                setSortOrder(direction);
              }}
              onToggleRow={(id) => setSelectedUserIds(prev => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id); else next.add(id);
                return next;
              })}
              onToggleAllPage={() => setSelectedUserIds(prev => {
                const idsOnPage = filteredUsers.map(u => u.id);
                const allSelected = idsOnPage.every(id => prev.has(id));
                if (allSelected) {
                  const next = new Set(prev);
                  idsOnPage.forEach(id => next.delete(id));
                  return next;
                }
                const next = new Set(prev);
                idsOnPage.forEach(id => next.add(id));
                return next;
              })}
              rowActions={(user) => (
                <>
                  {/* Mobile (text buttons) */}
                  <div className="flex md:hidden items-center gap-2">
                    <button
                      onClick={() => navigate(`/users/detail/${user.id}`)}
                      className="px-3 py-1 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-md text-xs font-medium transition-colors duration-200"
                    >View</button>
                    {hasPermission('accounts.change_profile') && (
                      <button
                        onClick={() => handleStatusToggle(user.id, user.status)}
                        className={`px-3 py-1 rounded-md text-xs font-medium ${user.status === 'active' ? 'bg-accent-100 text-accent-700 hover:bg-accent-200' : 'bg-primary-100 text-primary-700 hover:bg-primary-200'} transition-colors duration-200`}
                      >{user.status === 'active' ? 'Suspend' : 'Activate'}</button>
                    )}
                    {hasPermission('accounts.change_profile') && (
                      <button
                        onClick={() => navigate(`/users/edit/${user.id}`)}
                        className="px-3 py-1 bg-secondary-100 text-secondary-700 hover:bg-secondary-200 rounded-md text-xs font-medium transition-colors duration-200"
                      >Edit</button>
                    )}
                    {hasPermission('accounts.delete_profile') && (
                      <button
                        onClick={() => handleDeleteUser(user)}
                        className="px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md text-xs font-medium transition-colors duration-200"
                      >Delete</button>
                    )}
                  </div>
                  {/* Desktop (icon buttons with tooltips) */}
                  <div className="hidden md:flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/users/detail/${user.id}`)}
                      title="View"
                      className="h-9 w-9 flex items-center justify-center rounded-md bg-primary-600 hover:bg-primary-500 active:bg-primary-700 text-white shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400/60 focus:ring-offset-1 dark:focus:ring-offset-neutral-800"
                    >
                      <i className="fa-solid fa-eye text-white text-base leading-none" aria-hidden="true"></i>
                      <span className="sr-only">View</span>
                    </button>
                    {hasPermission('accounts.change_profile') && (
                      <button
                        onClick={() => handleStatusToggle(user.id, user.status)}
                        title={user.status === 'active' ? 'Suspend User' : 'Activate User'}
                        className={`h-9 w-9 flex items-center justify-center rounded-md shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400/60 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 ${user.status === 'active' ? 'bg-accent-600 hover:bg-accent-500 active:bg-accent-700' : 'bg-primary-600 hover:bg-primary-500 active:bg-primary-700'} text-white`}
                      >
                        <i className={`fa-solid ${user.status === 'active' ? 'fa-user-slash' : 'fa-user-check'} text-white text-base leading-none`} aria-hidden="true"></i>
                        <span className="sr-only">{user.status === 'active' ? 'Suspend' : 'Activate'}</span>
                      </button>
                    )}
                    {hasPermission('accounts.change_profile') && (
                      <button
                        onClick={() => navigate(`/users/edit/${user.id}`)}
                        title="Edit"
                        className="h-9 w-9 flex items-center justify-center rounded-md bg-secondary-600 hover:bg-secondary-500 active:bg-secondary-700 text-white shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-secondary-300/60 focus:ring-offset-1 dark:focus:ring-offset-neutral-800"
                      >
                        <i className="fa-solid fa-pen-to-square text-white text-base leading-none" aria-hidden="true"></i>
                        <span className="sr-only">Edit</span>
                      </button>
                    )}
                    {hasPermission('accounts.delete_profile') && (
                      <button
                        onClick={() => handleDeleteUser(user)}
                        title="Delete"
                        className="h-9 w-9 flex items-center justify-center rounded-md bg-red-600 hover:bg-red-500 active:bg-red-700 text-white shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-red-400/60 focus:ring-offset-1 dark:focus:ring-offset-neutral-800"
                      >
                        <i className="fa-solid fa-trash text-white text-base leading-none" aria-hidden="true"></i>
                        <span className="sr-only">Delete</span>
                      </button>
                    )}
                  </div>
                </>
              )}
              getRowClassName={(user) => {
                const classes = [];
                if (selectedUserIds.has(user.id)) {
                  classes.push('bg-primary-50/40 dark:bg-neutral-700/40');
                }
                if (user.status === 'active') {
                  classes.push('ring-1 ring-green-400/50');
                } else if (user.status === 'suspended') {
                  classes.push('ring-1 ring-red-400/60');
                }
                if (user._pendingCreate) classes.push('border border-amber-300 dark:border-amber-500');
                if (user._pendingUpdate) classes.push('border border-blue-300 dark:border-blue-500');
                return classes.join(' ');
              }}
            />
          </div>

          {/* Delete Confirmation Modal */}
          <ConfirmationModal
            isOpen={showDeleteModal}
            onClose={handleCancelDelete}
            onConfirm={handleConfirmDelete}
            title="Delete User"
            message="Are you sure you want to delete"
            userName={userToDelete && userToDelete.user ? 
              `${userToDelete.user.first_name || ''} ${userToDelete.user.last_name || ''} (@${userToDelete.user.username || 'unknown'})`.trim() : 
              "this user"
            }
            confirmText="OK"
            cancelText="Cancel"
            confirmButtonClass="bg-red-600 hover:bg-red-700"
          />

          {/* Suspend Confirmation Modal */}
          <ConfirmationModal
            isOpen={showSuspendModal}
            onClose={handleCancelSuspend}
            onConfirm={handleConfirmSuspend}
            title="Suspend User Access"
            message={`The user ${userToSuspend && userToSuspend.user ? 
              `${userToSuspend.user.first_name || ''} ${userToSuspend.user.last_name || ''} (@${userToSuspend.user.username || 'unknown'})`.trim() : 
              "this user"
            } will no longer be able to access the system if suspension is confirmed. Are you sure you want to continue`}
            userName=""
            confirmText="OK"
            cancelText="Cancel"
            confirmButtonClass="bg-accent-600 hover:bg-accent-700"
          />

          {/* Activate Confirmation Modal */}
          <ConfirmationModal
            isOpen={showActivateModal}
            onClose={handleCancelActivate}
            onConfirm={handleConfirmActivate}
            title="Activate User Access"
            message={`The user ${userToActivate && userToActivate.user ? 
              `${userToActivate.user.first_name || ''} ${userToActivate.user.last_name || ''} (@${userToActivate.user.username || 'unknown'})`.trim() : 
              "this user"
            } will regain access to the system if activation is confirmed. Are you sure you want to continue`}
            userName=""
            confirmText="OK"
            cancelText="Cancel"
            confirmButtonClass="bg-primary-600 hover:bg-primary-700"
          />

          {/* Self-action restriction info modal */}
          {showSelfActionModal && typeof window !== 'undefined' && typeof document !== 'undefined' && createPortal(
            <div className="fixed inset-0 z-[1200] flex items-center justify-center px-4 py-6 bg-neutral-900/60 backdrop-blur-sm">
              <div className="bg-white dark:bg-neutral-800 w-full max-w-md rounded-xl shadow-2xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
                <div className="px-6 pt-6 pb-4">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                      <svg className="h-6 w-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M4.93 19h14.14c1.04 0 1.74-1.12 1.2-2.04L13.2 4.96c-.52-.9-1.88-.9-2.4 0L3.73 16.96c-.54.92.16 2.04 1.2 2.04z" /></svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Action Not Allowed</h3>
                      <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                        You cannot {attemptedSelfAction?.includes('suspend') ? 'suspend' : 'delete'} your own account while you are logged in. If you need your account {attemptedSelfAction?.includes('suspend') ? 'suspended' : 'deleted'}, please contact another administrator.
                      </p>
                      {(attemptedSelfAction === 'bulk-suspend' || attemptedSelfAction === 'bulk-delete') && (
                        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">Your account was part of the selected users. Remove it from the selection to continue.</p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="px-6 py-4 bg-neutral-50 dark:bg-neutral-700 flex justify-end gap-3 border-t border-neutral-200 dark:border-neutral-600">
                  <button onClick={() => { setShowSelfActionModal(false); setAttemptedSelfAction(null); }} className="px-4 py-2 rounded-md text-sm font-medium bg-primary-600 hover:bg-primary-500 text-white shadow">
                    OK
                  </button>
                </div>
              </div>
            </div>, document.body)}

          {/* Custom Bulk Action Confirmation Modal */}
          {showBulkModal && typeof window !== 'undefined' && typeof document !== 'undefined' && createPortal(
            <div className="fixed inset-0 z-[1000] w-screen h-screen min-h-[100dvh] bg-neutral-900/70 backdrop-blur-sm flex overflow-y-auto">
              <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
                <div className="bg-white dark:bg-neutral-800 w-full max-w-lg rounded-xl shadow-2xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4 bg-neutral-100 dark:bg-neutral-700/40 border-b border-neutral-200 dark:border-neutral-600">
                    <div className="h-10 w-10 rounded-full bg-neutral-200 dark:bg-neutral-600 flex items-center justify-center">
                      <svg className="h-5 w-5 text-neutral-700 dark:text-neutral-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M12 18a6 6 0 110-12 6 6 0 010 12z" /></svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white capitalize tracking-tight">Confirm {bulkAction}</h3>
                      <p className="text-xs text-neutral-600 dark:text-neutral-300">Review affected users below</p>
                    </div>
                    <button disabled={bulkProcessing} onClick={() => { if (!bulkProcessing) { setShowBulkModal(false); setBulkAction(null); } }} className="text-white hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors" aria-label="Close">
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <div className="px-6 pt-5 pb-4">
                    <p className="text-sm text-neutral-700 dark:text-neutral-300 mb-4">
                      {bulkAction === 'suspend' && 'The following users will be suspended and will no longer have access to the system if suspension is confirmed.'}
                      {bulkAction === 'activate' && 'The following users will be activated and will regain access to the system if activation is confirmed.'}
                      {bulkAction === 'delete' && 'The following users will be permanently deleted and their access removed if deletion is confirmed.'}
                    </p>
                    {(() => {
                      const total = selectedBulkUserNames.length;
                      const totalPages = Math.max(1, Math.ceil(total / BULK_CONFIRM_PAGE_SIZE));
                      const safePage = Math.min(bulkConfirmPage, totalPages);
                      const start = (safePage - 1) * BULK_CONFIRM_PAGE_SIZE;
                      const end = Math.min(start + BULK_CONFIRM_PAGE_SIZE, total);
                      const pageItems = selectedBulkUserNames.slice(start, end);
                      return (
                        <>
                          <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50/60 dark:bg-neutral-700/30 max-h-60 overflow-y-auto mb-3">
                            <ol className="list-decimal list-inside divide-y divide-neutral-200 dark:divide-neutral-700 text-left">
                              {pageItems.map((name, idx) => (
                                <li key={start + idx} className="px-4 py-2 text-sm text-neutral-800 dark:text-neutral-200 text-left">{name}</li>
                              ))}
                            </ol>
                          </div>
                          {totalPages > 1 && (
                            <div className="flex items-center justify-between mb-4 text-xs text-neutral-600 dark:text-neutral-300">
                              <span className="font-medium text-neutral-700 dark:text-neutral-200">{start + 1}-{end}</span>
                              <div className="flex items-center gap-2 px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-700">
                                <button onClick={() => setBulkConfirmPage(p => Math.max(1, p - 1))} disabled={safePage === 1} className="px-2 py-1 rounded text-white hover:text-primary-600 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-800/40 disabled:opacity-30">Prev</button>
                                <span className="text-neutral-500 dark:text-neutral-300">Page <span className="font-semibold text-neutral-700 dark:text-neutral-100">{safePage}</span>/<span>{totalPages}</span></span>
                                <button onClick={() => setBulkConfirmPage(p => (p < totalPages ? p + 1 : p))} disabled={safePage >= totalPages} className="px-2 py-1 rounded text-white hover:text-primary-600 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-800/40 disabled:opacity-30">Next</button>
                              </div>
                              <span className="hidden md:inline text-neutral-500 dark:text-neutral-300">of {total} users</span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                    <p className="text-sm text-neutral-700 dark:text-neutral-300 font-medium mb-4">Are you sure you want to continue? This action cannot be undone.</p>
                    <div className="flex justify-end gap-3 border-t border-neutral-200 dark:border-neutral-700 pt-4">
                      <button
                        onClick={() => { if (!bulkProcessing) { setShowBulkModal(false); setBulkAction(null); } }}
                        disabled={bulkProcessing}
                        className="px-4 py-2 rounded-md text-sm font-medium bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-800 dark:text-neutral-100 disabled:opacity-50"
                      >Cancel</button>
                      <button
                        onClick={handleConfirmBulkAction}
                        disabled={bulkProcessing}
                        className={`${bulkAction === 'delete' ? 'bg-red-600 hover:bg-red-500' : bulkAction === 'suspend' ? 'bg-accent-600 hover:bg-accent-500' : 'bg-primary-600 hover:bg-primary-500'} px-5 py-2 rounded-md text-sm font-semibold text-white shadow disabled:opacity-50 flex items-center gap-2`}
                      >{bulkProcessing && <span className="inline-block h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}<span>{bulkProcessing ? 'Processing...' : 'OK'}</span></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>, document.body)}
          <Pagination
            page={currentPage}
            totalPages={Math.max(1, Math.ceil(totalCount / pageSize))}
            pageSize={pageSize}
            itemCountOnPage={(() => {
              const isFiltered = filterStatus !== 'all' || filterRole !== 'all' || !!debouncedSearch;
              if (isFiltered) return totalCount; // filtered view shows filtered total
              return filteredUsers.length;
            })()}
            totalCount={(baseTotalCount || totalCount) || 0}
            onPageChange={(p) => setCurrentPage(p)}
            onPageSizeChange={(sz) => { setPageSize(sz); setCurrentPage(1); }}
          />
        </div>
      </div>
  </MainLayout>
  </>
  );
};

export default UserManagement;
