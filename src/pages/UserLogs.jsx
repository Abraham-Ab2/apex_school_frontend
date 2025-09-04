import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { api } from '../api/index.js';
import { auditAPI } from '../api/audit.js';
import { ROUTES } from '../routes/routeConfig.js';

// Professional Modal Components
const Modal = ({ isOpen, onClose, children, className = "" }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-in fade-in duration-200">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      {/* Modal */}
      <div className={`relative bg-white dark:bg-neutral-900 rounded-xl shadow-2xl border border-neutral-200 dark:border-neutral-700 max-w-md w-full mx-4 transform transition-all animate-in zoom-in-95 duration-200 ${className}`}>
        {children}
      </div>
    </div>
  );
};

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", cancelText = "Cancel", isDestructive = false, disabled = false }) => {
  const confirmButtonRef = useRef(null);

  useEffect(() => {
    if (isOpen && confirmButtonRef.current && !disabled) {
      confirmButtonRef.current.focus();
    }
  }, [isOpen, disabled]);

  return (
    <Modal isOpen={isOpen} onClose={disabled ? () => {} : onClose}>
      <div className="p-6">
        {/* Icon */}
        <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30">
          <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        
        {/* Content */}
        <div className="text-center">
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-2">
            {title}
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6 leading-relaxed">
            {message}
          </p>
        </div>
        
        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={disabled}
            className="flex-1 px-4 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 focus:ring-2 focus:ring-neutral-500 focus:ring-opacity-50 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {cancelText}
          </button>
          <button
            ref={confirmButtonRef}
            onClick={onConfirm}
            disabled={disabled}
            className={`flex-1 px-4 py-2.5 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-75 disabled:cursor-not-allowed ${
              isDestructive 
                ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500' 
                : 'bg-primary-600 hover:bg-primary-700 focus:ring-primary-500'
            } focus:ring-2 focus:ring-opacity-50 focus:outline-none`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const SuccessModal = ({ isOpen, onClose, title, message, actionText = "Continue" }) => {
  const actionButtonRef = useRef(null);

  useEffect(() => {
    if (isOpen && actionButtonRef.current) {
      actionButtonRef.current.focus();
    }
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-6">
        {/* Icon */}
        <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-primary-100 dark:bg-primary-900/30">
          <svg className="w-6 h-6 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        {/* Content */}
        <div className="text-center">
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-2">
            {title}
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6 leading-relaxed">
            {message}
          </p>
        </div>
        
        {/* Action */}
        <button
          ref={actionButtonRef}
          onClick={onClose}
          className="w-full px-4 py-2.5 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:ring-opacity-50 focus:outline-none rounded-lg transition-colors"
        >
          {actionText}
        </button>
      </div>
    </Modal>
  );
};

const ErrorModal = ({ isOpen, onClose, title, message, actionText = "Close" }) => {
  const actionButtonRef = useRef(null);

  useEffect(() => {
    if (isOpen && actionButtonRef.current) {
      actionButtonRef.current.focus();
    }
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-6">
        {/* Icon */}
        <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30">
          <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        
        {/* Content */}
        <div className="text-center">
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-2">
            {title}
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6 leading-relaxed">
            {message}
          </p>
        </div>
        
        {/* Action */}
        <button
          ref={actionButtonRef}
          onClick={onClose}
          className="w-full px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-opacity-50 focus:outline-none rounded-lg transition-colors"
        >
          {actionText}
        </button>
      </div>
    </Modal>
  );
};

// (query string building moved into auditAPI)

const EVENT_COLORS = {
  LOGIN_SUCCESS: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  LOGIN_FAILURE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  PASSWORD_CHANGE_SUCCESS: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  PASSWORD_CHANGE_FAILURE: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  PASSWORD_CHANGE_RATE_LIMIT: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  LOGOUT: 'bg-neutral-200 text-neutral-700 dark:bg-neutral-700/40 dark:text-neutral-200',
  USER_CREATE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  USER_UPDATE: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  USER_DELETE: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
  USER_VIEW: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-300',
  USER_SUSPEND: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  USER_ACTIVATE: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  AUDIT_LOGS_CLEARED: 'bg-neutral-300 text-neutral-800 dark:bg-neutral-700 dark:text-neutral-200',
  AUTO_SUSPEND: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  USER_CREDENTIALS_SENT: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  USER_CREDENTIALS_SEND_FAIL: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  // Product categories
  CATEGORY_CREATE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  CATEGORY_UPDATE: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  CATEGORY_DELETE: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
  CATEGORY_VIEW: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-300',
  CATEGORY_BULK_DELETE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  CATEGORY_BULK_REPARENT: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300'
  ,// Role events styling
  ROLE_CREATE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  ROLE_UPDATE: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  ROLE_DELETE: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
  ROLE_VIEW: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-300',
  ROLE_BULK_CREATE: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300',
  ROLE_BULK_DELETE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  ROLE_BULK_ASSIGN: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
  ROLE_BULK_UNASSIGN: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/30 dark:text-fuchsia-300'
  ,CHURCH_CREATE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
  ,CHURCH_UPDATE: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'
  ,CHURCH_DELETE: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
  ,CHURCH_VIEW: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-300'
  ,CHURCH_BULK_CREATE: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300'
  ,CHURCH_BULK_DELETE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
};
const EVENT_OPTIONS = [
  'LOGIN_SUCCESS','LOGIN_FAILURE','LOGOUT','PASSWORD_CHANGE_SUCCESS','PASSWORD_CHANGE_FAILURE','PASSWORD_CHANGE_RATE_LIMIT',
  'USER_CREATE','USER_UPDATE','USER_DELETE','USER_VIEW','AUDIT_LOGS_CLEARED'
  ,'USER_SUSPEND','USER_ACTIVATE','AUTO_SUSPEND','USER_CREDENTIALS_SENT','USER_CREDENTIALS_SEND_FAIL'
  // Product category events
  ,'CATEGORY_CREATE','CATEGORY_UPDATE','CATEGORY_DELETE','CATEGORY_VIEW','CATEGORY_BULK_DELETE','CATEGORY_BULK_REPARENT'
  // Role events
  ,'ROLE_CREATE','ROLE_UPDATE','ROLE_DELETE','ROLE_VIEW','ROLE_BULK_CREATE','ROLE_BULK_DELETE'
  ,'ROLE_BULK_ASSIGN','ROLE_BULK_UNASSIGN'
  // Church events
  ,'CHURCH_CREATE','CHURCH_UPDATE','CHURCH_DELETE','CHURCH_VIEW','CHURCH_BULK_CREATE','CHURCH_BULK_DELETE'
];

// Group constants
// (Removed CHURCH_EVENTS toggle button per request)

const UserLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [filters, setFilters] = useState({ events: [], user: '', search: '', since: '', until: '' });
  const [refreshInterval, setRefreshInterval] = useState(30000); // 30s default
  const [exporting, setExporting] = useState(false); // export in progress indicator
  // Session summary
  const [sessions, setSessions] = useState({ active: [], recent_logouts: [] });
  const [sessionsError, setSessionsError] = useState('');
  // Events dropdown state
  // Removed events dropdown; using export buttons instead
  // dropdownRef removed (events selector deprecated)
  // Clear logs state
  const [clearingLogs, setClearingLogs] = useState(false);
  
  // Modal states
  const [showConfirmClearModal, setShowConfirmClearModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  // Mobile / tablet UI state
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [showSessionsMobile, setShowSessionsMobile] = useState(true);
  const tableScrollRef = useRef(null);

  // (Mobile view is now always card view; table only appears from sm breakpoint upwards)

  const totalPages = useMemo(() => Math.ceil(total / pageSize) || 1, [total, pageSize]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
  const data = await auditAPI.getAuditLogs({
        page,
        page_size: pageSize,
        user: filters.user || undefined,
        search: filters.search || undefined,
        since: filters.since || undefined,
        until: filters.until || undefined,
        event: filters.events
      });
      setLogs(data.results || []);
      setTotal(data.count || 0);
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to load logs');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const fetchSessions = useCallback(async () => {
    try {
  const data = await auditAPI.getSessionsSummary();
  setSessions(data);
      setSessionsError('');
    } catch (e) {
      setSessionsError(e.response?.data?.detail || 'Failed to load sessions summary');
    }
  }, []);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  // Periodically refresh sessions alongside logs if auto refresh enabled
  useEffect(() => {
    if (!refreshInterval) return;
    const t = setInterval(() => { fetchLogs(); fetchSessions(); }, refreshInterval);
    return () => clearInterval(t);
  }, [fetchLogs, fetchSessions, refreshInterval]);

  // Removed dropdown close handler (events selector deprecated)

  // Auto refresh
  useEffect(() => {
    if (!refreshInterval) return;
    const t = setInterval(fetchLogs, refreshInterval);
    return () => clearInterval(t);
  }, [fetchLogs, refreshInterval]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setPage(1);
    setFilters(f => ({ ...f, [name]: value }));
  };


  const clearFilters = () => {
  setFilters({ events: [], user: '', search: '', since: '', until: '' }); // keep events key to avoid backend errors if expecting param
    setPage(1);
    // Trigger a fresh fetch of logs with cleared filters
    setTimeout(() => {
      fetchLogs();
      fetchSessions();
    }, 0);
  };

  // Removed church events quick toggle per request

  // Build dynamic header texts based on current filters and mode
  const buildHeaderInfo = useCallback((mode /* 'Export' | 'Print' */) => {
    const title = `Audit Logs — ${mode}`;
    const parts = [];
    if (filters.user) parts.push(`User ID: ${filters.user}`);
    if (filters.events && filters.events.length) {
      const list = filters.events.slice(0, 5).join(', ');
      const more = filters.events.length > 5 ? ` +${filters.events.length - 5} more` : '';
      parts.push(`Events: ${list}${more}`);
    }
    if (filters.search) parts.push(`Search: "${filters.search}"`);
    if (filters.since || filters.until) {
      const toLocal = (s) => {
        try { return new Date(s).toLocaleString(); } catch { return s; }
      };
      const range = `${filters.since ? toLocal(filters.since) : '—'} → ${filters.until ? toLocal(filters.until) : '—'}`;
      parts.push(`Range: ${range}`);
    }
    const subtitle = parts.length ? parts.join('  |  ') : 'All logs';
    return { title, subtitle };
  }, [filters]);

  // Fetch all pages for current filters (used for exports)
  const fetchAllLogsForExport = useCallback(async () => {
    let all = [];
    let pageNum = 1;
    const batchSize = 500; // tune for performance / server limits
    // Build static filter params once (excluding pagination)
    const baseParams = {
      user: filters.user || undefined,
      search: filters.search || undefined,
      since: filters.since || undefined,
      until: filters.until || undefined,
      event: filters.events
    };
    while (true) {
  const data = await auditAPI.getAuditLogs({ ...baseParams, page: pageNum, page_size: batchSize });
  const results = data.results || [];
  all = all.concat(results);
  const doneByCount = data.count && all.length >= data.count;
  const noNext = !data.next; // DRF returns next = null at end
      if (doneByCount || noNext || results.length === 0) break;
      pageNum += 1;
      // Safety valve to avoid runaway loop
      if (pageNum > 200) break; // up to 100k rows with batchSize 500
    }
    return all;
  }, [filters]);

  const exportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const dataset = await fetchAllLogsForExport();
      const headers = ['timestamp','event','user','username','full_name','ip','browser','version','os','device'];
      const rows = dataset.map(l => [
        l.timestamp,
        l.event,
        l.user || '',
        l.username || '',
        l.full_name || '',
        l.ip || '',
        l.parsed_ua?.browser || '',
        l.parsed_ua?.version || '',
        l.parsed_ua?.os || '',
        l.parsed_ua?.device || ''
      ]);
      const csv = [headers.join(','), ...rows.map(r=> r.map(v => '"'+String(v).replace(/"/g,'""')+'"').join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit_logs_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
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
      // Dynamic imports (ensure both core and plugin are loaded)
      const [jsPdfModule, autoTableModule] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
      ]);
      const jsPDF = jsPdfModule.jsPDF || jsPdfModule.default || jsPdfModule; // constructor
      // jspdf-autotable v3 exports a function; earlier versions augment doc.autoTable
      const autoTableFn = autoTableModule.default || autoTableModule.autoTable || (doc => doc.autoTable);
      const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

      // Header (logo + title in same row, centered as a group) + meta line
      const pageWidth = doc.internal.pageSize.getWidth();
      const centerX = pageWidth / 2;
      const marginX = 40; // table side margins
      let cursorY = 25; // top padding
  const logoWidth = 120;
  const logoHeight = 40;
  const spacing = 16; // gap between logo and title
  const { title, subtitle } = buildHeaderInfo('Export');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      const titleWidth = doc.getTextWidth(title);
      let groupHeight = logoHeight; // unify vertical block height
      let startX;
  // (tracking variable removed; not needed)
      try {
        const logoPath = '/logo3.png';
        const img = await fetch(logoPath)
          .then(r => r.ok ? r.blob() : Promise.reject())
          .then(b => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }));
        const groupWidth = logoWidth + spacing + titleWidth;
        startX = Math.max(marginX, centerX - (groupWidth / 2));
        // Draw logo
        doc.addImage(img, 'PNG', startX, cursorY, logoWidth, logoHeight);
        // Draw title vertically centered relative to logo
        const titleBaselineY = cursorY + (logoHeight / 2) + 7; // 7 approximates half font height for 20pt
        doc.text(title, startX + logoWidth + spacing, titleBaselineY);
      } catch {
        // Fallback: textual placeholder and title grouped
        const placeholder = 'LOGO';
        doc.setFontSize(12);
        const placeholderWidth = doc.getTextWidth(placeholder) + 12; // add padding width
        const groupWidth = placeholderWidth + spacing + titleWidth;
        startX = Math.max(marginX, centerX - (groupWidth / 2));
        // Draw placeholder box
        doc.setDrawColor(180);
        doc.setFillColor(245,245,245);
        doc.rect(startX, cursorY, placeholderWidth, logoHeight, 'F');
        doc.setTextColor(80);
        doc.setFontSize(12);
        doc.text(placeholder, startX + placeholderWidth / 2, cursorY + (logoHeight / 2) + 4, { align: 'center' });
        // Title
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        const titleBaselineY = cursorY + (logoHeight / 2) + 7;
        doc.text(title, startX + placeholderWidth + spacing, titleBaselineY);
      }
      cursorY += groupHeight + 8;
      // Subtitle with filters summary
      if (subtitle) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(60);
        doc.text(subtitle, centerX, cursorY, { align: 'center' });
        cursorY += 18;
      }
      // Meta line
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60);
  const generatedAt = new Date();
      // Fetch all rows for export (full filtered dataset)
  const dataset = await fetchAllLogsForExport();
  const meta = `Generated: ${generatedAt.toLocaleString()}    |    Rows: ${dataset.length}`;
      doc.text(meta, centerX, cursorY, { align: 'center' });
      cursorY += 18;
      // Horizontal separator line (optional)
      doc.setDrawColor(200);
      doc.line(marginX, cursorY - 8, pageWidth - marginX, cursorY - 8);
      const startY = cursorY; // table starts after header

      // Columns (all visible table columns + key metadata)
      const columns = [
        { header: 'Time', dataKey: 'timestamp' },
        { header: 'Event', dataKey: 'event' },
        { header: 'User Name', dataKey: 'user_display' },
        { header: 'User ID', dataKey: 'user' },
        { header: 'IP', dataKey: 'ip' },
        { header: 'Browser', dataKey: 'browser' },
        { header: 'Version', dataKey: 'version' },
        { header: 'OS', dataKey: 'os' },
        { header: 'Device', dataKey: 'device' },
        { header: 'Details', dataKey: 'details' }
      ];

      const buildDetails = (l) => {
        const d = [];
        const target = l.target_full_name || l.target_username || l.target_user;
        switch(l.event){
          case 'LOGIN_SUCCESS': d.push('Login successful'); break;
          case 'LOGIN_FAILED':
          case 'LOGIN_FAILURE': d.push('Login failed'); if(l.error) d.push(l.error); break;
          case 'LOGOUT': d.push('Logged out'); if(l.token_deleted==='True') d.push('Token revoked'); break;
          case 'PASSWORD_CHANGE':
          case 'PASSWORD_CHANGE_SUCCESS': d.push('Password changed'); break;
          case 'PASSWORD_CHANGE_FAILURE': d.push('Password change failed'); break;
          case 'USER_CREATE': d.push(`Created: ${target||''}`); if(l.role) d.push(`Role: ${l.role}`); break;
          case 'USER_UPDATE': d.push(`Updated: ${target||''}`); break;
          case 'USER_DELETE': d.push(`Deleted: ${target||''}`); d.push(l.include_account==='True'||l.include_account===true?'Account removed':'Profile only'); break;
          case 'USER_VIEW': if(l.action==='list') d.push(`Viewed list (count=${l.count||'n/a'})`); else d.push(`Viewed: ${target||''}`); break;
          case 'USER_SUSPEND': d.push(`Suspended: ${target||''}`); break;
          case 'AUTO_SUSPEND': d.push(`Auto-suspended due to failed logins`); if(l.attempts) d.push(`Attempts: ${l.attempts}`); break;
          case 'USER_ACTIVATE': d.push(`Activated: ${target||''}`); break;
          case 'AUDIT_LOGS_CLEARED': d.push('Audit logs cleared'); break;
          // Role events
          case 'ROLE_CREATE': d.push(`Role created: ${l.role_name || l.role || ''}`); if(l.role_abbr) d.push(`Abbr: ${l.role_abbr}`); break;
          case 'ROLE_UPDATE': {
            d.push(`Role updated: ${l.new_role || l.role_name || l.role || ''}`);
            if (l.old_role && l.new_role && l.old_role !== l.new_role) d.push(`Renamed from ${l.old_role}`);
            if (l.old_abbr && l.new_abbr && l.old_abbr !== l.new_abbr) d.push(`Abbr: ${l.old_abbr} → ${l.new_abbr}`);
            break;
          }
          case 'ROLE_DELETE': d.push(`Role deleted: ${l.role_name || l.role || ''}`); if(l.assigned_profiles) d.push(`Profiles attached: ${l.assigned_profiles}`); break;
          case 'ROLE_VIEW':
            if (l.action==='list') d.push(`Viewed roles (count=${l.count||'n/a'})`);
            else if (l.action==='detail') d.push(`Viewed role: ${l.role_name || l.role || ''}`);
            else d.push('Viewed roles');
            break;
          case 'ROLE_BULK_CREATE': d.push(`Bulk created roles: ${l.created||'n/a'}`); if(l.requested) d.push(`Requested: ${l.requested}`); break;
          case 'ROLE_BULK_DELETE': d.push(`Bulk deleted roles: ${l.deleted||'n/a'} of ${l.requested||'n/a'}`); if(l.skipped) d.push(`Skipped: ${l.skipped}`); break;
          // Category events
          case 'CATEGORY_CREATE': d.push(`Category created: ${l.category_name || l.category || ''}`); if (l.parent_name) d.push(`Parent: ${l.parent_name}`); break;
          case 'CATEGORY_UPDATE': {
            d.push(`Category updated: ${l.new_name || l.category_name || ''}`);
            if (l.old_name && l.new_name && l.old_name !== l.new_name) d.push(`Renamed from ${l.old_name}`);
            if (l.old_parent || l.new_parent) d.push(`Parent: ${l.old_parent||'—'} → ${l.new_parent||'—'}`);
            break;
          }
          case 'CATEGORY_DELETE': d.push(`Category deleted: ${l.category_name || l.category || ''}`); if (l.parent_name) d.push(`Parent: ${l.parent_name}`); break;
          case 'CATEGORY_VIEW':
            if (l.action==='list') d.push(`Viewed categories (count=${l.count||'n/a'})`);
            else if (l.action==='detail') d.push(`Viewed category: ${l.category_name || l.category || ''}`);
            else if (l.action==='id_list') d.push(`Viewed category IDs (count=${l.count||'n/a'})`);
            else d.push('Viewed categories');
            break;
          case 'CATEGORY_BULK_DELETE': d.push(`Bulk delete categories: requested=${l.requested||'n/a'}, deleted=${l.deleted||'n/a'}`); if (l.missing_count) d.push(`Missing: ${l.missing_count}`); break;
                      case 'CATEGORY_BULK_REPARENT': d.push(`Bulk move categories: moved=${l.moved||'n/a'} of ${l.requested||'n/a'}`); if (l.parent_name) d.push(`New parent: ${l.parent_name}`); break;
                      case 'ROLE_BULK_ASSIGN': d.push(`Assigned ${l.count||'n/a'} profile(s) to role ${l.role_name||l.role||l.role_id||''}`); if(l.skipped) d.push(`Skipped: ${l.skipped}`); break;
                      case 'ROLE_BULK_UNASSIGN': d.push(`Moved ${l.count||'n/a'} profile(s) ${l.role_name||l.role||l.role_id||''} → ${l.new_role_name||l.new_role_id||''}`); if(l.skipped) d.push(`Skipped: ${l.skipped}`); break;
          default: if(l.error) d.push(l.error); if(l.reason) d.push(l.reason); break;
        }
        return d.join(' | ').substring(0, 300);
      };

  const rows = dataset.map(l => ({
        timestamp: new Date(l.timestamp).toLocaleString(),
        event: l.event,
        user_display: l.full_name || l.username || l.user || '',
        user: l.user || '',
        ip: l.ip || '',
        browser: l.parsed_ua?.browser || '',
        version: l.parsed_ua?.version || '',
        os: l.parsed_ua?.os || '',
        device: l.parsed_ua?.device || '',
        details: buildDetails(l)
      }));

      const autoTableOptions = {
        startY: startY,
        margin: { left: marginX, right: marginX },
        head: [columns.map(c=>c.header)],
        body: rows.map(r => columns.map(c => r[c.dataKey] || '')),
        styles: { fontSize: 7, cellPadding: 3, overflow: 'line', valign: 'middle' },
        headStyles: { fillColor: [10, 112, 41], halign: 'left', fontSize: 8, fontStyle: 'bold', textColor: 255 },
        alternateRowStyles: { fillColor: [245,245,245] },
        didDrawPage: (data) => {
          // Footer
          const pageCount = doc.internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.setTextColor(120);
          const str = `Page ${data.pageNumber} / ${pageCount}`;
          doc.text(str, data.settings.margin.left, doc.internal.pageSize.getHeight() - 20);
        }
      };

      // Prefer direct function (v3) else fallback to method attached to doc
      if (typeof autoTableFn === 'function') {
        // Some builds export the function expecting (doc, options)
        try {
          autoTableFn(doc, autoTableOptions);
        } catch {
          // Fallback if autoTableFn is actually the doc.autoTable method accessor
          if (typeof doc.autoTable === 'function') doc.autoTable(autoTableOptions);
          else throw new Error('autoTable function invocation failed');
        }
      } else if (typeof doc.autoTable === 'function') {
        doc.autoTable(autoTableOptions);
      } else {
        throw new Error('jspdf-autotable plugin not loaded');
      }
      doc.save(`audit_logs_${Date.now()}.pdf`);
    } catch (e) {
      console.error('PDF export failed', e);
      alert('PDF export failed. Open console for details.');
    }
    finally {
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
      const jsPDF = jsPdfModule.jsPDF || jsPdfModule.default || jsPdfModule;
      const autoTableFn = autoTableModule.default || autoTableModule.autoTable || (doc => doc.autoTable);
      const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      // Reuse header logic (simplified: call exportPdf's inner build via factoring could be DRY but in-place here for clarity)
      const pageWidth = doc.internal.pageSize.getWidth();
      const centerX = pageWidth / 2;
      const marginX = 40;
      let cursorY = 25;
  const logoWidth = 120; const logoHeight = 40; const spacing = 16; const { title, subtitle } = buildHeaderInfo('Print');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
      const titleWidth = doc.getTextWidth(title);
      try {
        const logoPath = '/logo3.png';
        const img = await fetch(logoPath).then(r=> r.ok? r.blob():Promise.reject()).then(b=> new Promise(res=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.readAsDataURL(b); }));
        const groupWidth = logoWidth + spacing + titleWidth;
        const startX = Math.max(marginX, centerX - groupWidth/2);
        doc.addImage(img, 'PNG', startX, cursorY, logoWidth, logoHeight);
        const baseline = cursorY + logoHeight/2 + 7;
        doc.text(title, startX + logoWidth + spacing, baseline);
      } catch {
        const placeholder = 'LOGO';
        doc.setFontSize(12); const placeholderWidth = doc.getTextWidth(placeholder)+12; const groupWidth = placeholderWidth + spacing + titleWidth; const startX = Math.max(marginX, centerX - groupWidth/2);
        doc.setDrawColor(180); doc.setFillColor(245,245,245); doc.rect(startX, cursorY, placeholderWidth, logoHeight, 'F'); doc.setTextColor(80); doc.text(placeholder, startX + placeholderWidth/2, cursorY + logoHeight/2 + 4, { align:'center' });
        doc.setFontSize(20); doc.setFont('helvetica','bold'); const baseline = cursorY + logoHeight/2 + 7; doc.text(title, startX + placeholderWidth + spacing, baseline);
      }
      cursorY += logoHeight + 8;
      // Subtitle with filters summary
      if (subtitle) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(60);
        doc.text(subtitle, centerX, cursorY, { align:'center' });
        cursorY += 18;
      }
      doc.setFontSize(10); doc.setFont('helvetica','normal'); doc.setTextColor(60);
      const generatedAt = new Date();
      const dataset = await fetchAllLogsForExport();
      const meta = `Generated: ${generatedAt.toLocaleString()}    |    Rows: ${dataset.length}`;
      doc.text(meta, centerX, cursorY, { align:'center' });
      cursorY += 18; doc.setDrawColor(200); doc.line(marginX, cursorY - 8, pageWidth - marginX, cursorY - 8);
      const startY = cursorY;
      const columns = [
        { header: 'Time', dataKey: 'timestamp' },
        { header: 'Event', dataKey: 'event' },
        { header: 'User Name', dataKey: 'user_display' },
        { header: 'User ID', dataKey: 'user' },
        { header: 'IP', dataKey: 'ip' },
        { header: 'Browser', dataKey: 'browser' },
        { header: 'Version', dataKey: 'version' },
        { header: 'OS', dataKey: 'os' },
        { header: 'Device', dataKey: 'device' },
        { header: 'Details', dataKey: 'details' }
      ];
      const buildDetails = (l) => {
        const d = []; const target = l.target_full_name || l.target_username || l.target_user;
        switch(l.event){
          case 'LOGIN_SUCCESS': d.push('Login successful'); break;
          case 'LOGIN_FAILED':
          case 'LOGIN_FAILURE': d.push('Login failed'); if(l.error) d.push(l.error); break;
          case 'LOGOUT': d.push('Logged out'); if(l.token_deleted==='True') d.push('Token revoked'); break;
          case 'PASSWORD_CHANGE':
          case 'PASSWORD_CHANGE_SUCCESS': d.push('Password changed'); break;
          case 'PASSWORD_CHANGE_FAILURE': d.push('Password change failed'); break;
          case 'USER_CREATE': d.push(`Created: ${target||''}`); if(l.role) d.push(`Role: ${l.role}`); break;
          case 'USER_UPDATE': d.push(`Updated: ${target||''}`); break;
          case 'USER_DELETE': d.push(`Deleted: ${target||''}`); d.push(l.include_account==='True'||l.include_account===true?'Account removed':'Profile only'); break;
          case 'USER_VIEW': if(l.action==='list') d.push(`Viewed list (count=${l.count||'n/a'})`); else d.push(`Viewed: ${target||''}`); break;
          case 'USER_SUSPEND': d.push(`Suspended: ${target||''}`); break;
          case 'USER_ACTIVATE': d.push(`Activated: ${target||''}`); break;
          case 'AUDIT_LOGS_CLEARED': d.push('Audit logs cleared'); break;
          // Category events
          case 'CATEGORY_CREATE': d.push(`Category created: ${l.category_name || l.category || ''}`); if (l.parent_name) d.push(`Parent: ${l.parent_name}`); break;
          case 'CATEGORY_UPDATE': {
            d.push(`Category updated: ${l.new_name || l.category_name || ''}`);
            if (l.old_name && l.new_name && l.old_name !== l.new_name) d.push(`Renamed from ${l.old_name}`);
            if (l.old_parent || l.new_parent) d.push(`Parent: ${l.old_parent||'—'} → ${l.new_parent||'—'}`);
            break;
          }
          case 'CATEGORY_DELETE': d.push(`Category deleted: ${l.category_name || l.category || ''}`); if (l.parent_name) d.push(`Parent: ${l.parent_name}`); break;
          case 'CATEGORY_VIEW':
            if (l.action==='list') d.push(`Viewed categories (count=${l.count||'n/a'})`);
            else if (l.action==='detail') d.push(`Viewed category: ${l.category_name || l.category || ''}`);
            else if (l.action==='id_list') d.push(`Viewed category IDs (count=${l.count||'n/a'})`);
            else d.push('Viewed categories');
            break;
          case 'CATEGORY_BULK_DELETE': d.push(`Bulk delete categories: requested=${l.requested||'n/a'}, deleted=${l.deleted||'n/a'}`); if (l.missing_count) d.push(`Missing: ${l.missing_count}`); break;
          case 'CATEGORY_BULK_REPARENT': d.push(`Bulk move categories: moved=${l.moved||'n/a'} of ${l.requested||'n/a'}`); if (l.parent_name) d.push(`New parent: ${l.parent_name}`); break;
          default: if(l.error) d.push(l.error); if(l.reason) d.push(l.reason); break;
        }
        return d.join(' | ').substring(0,300);
      };
      const rows = dataset.map(l => ({
        timestamp: new Date(l.timestamp).toLocaleString(),
        event: l.event,
        user_display: l.full_name || l.username || l.user || '',
        user: l.user || '',
        ip: l.ip || '',
        browser: l.parsed_ua?.browser || '',
        version: l.parsed_ua?.version || '',
        os: l.parsed_ua?.os || '',
        device: l.parsed_ua?.device || '',
        details: buildDetails(l)
      }));
      const autoTableOptions = {
        startY: startY,
        margin: { left: marginX, right: marginX },
        head: [columns.map(c=>c.header)],
        body: rows.map(r => columns.map(c => r[c.dataKey] || '')),
        styles: { fontSize: 7, cellPadding: 3, overflow: 'line', valign: 'middle' },
        headStyles: { fillColor: [10, 112, 41], halign: 'left', fontSize: 8, fontStyle: 'bold', textColor: 255 },
        alternateRowStyles: { fillColor: [245,245,245] },
        didDrawPage: (data) => {
          const pageCount = doc.internal.getNumberOfPages();
          doc.setFontSize(8); doc.setTextColor(120);
          const str = `Page ${data.pageNumber} / ${pageCount}`; doc.text(str, data.settings.margin.left, doc.internal.pageSize.getHeight() - 20);
        }
      };
      if (typeof autoTableFn === 'function') {
        try { autoTableFn(doc, autoTableOptions); } catch { if (typeof doc.autoTable === 'function') doc.autoTable(autoTableOptions); else throw new Error('autoTable failed'); }
      } else if (typeof doc.autoTable === 'function') { doc.autoTable(autoTableOptions); }
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      // Create hidden iframe to trigger print (keep it until after print completes)
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.opacity = '0';
      iframe.src = url;
      iframe.onload = () => {
        const win = iframe.contentWindow;
        if (!win) return;
        // Give the PDF viewer a moment to render before printing
        setTimeout(() => {
          // Cleanup after the user finishes printing
          const cleanup = () => {
            try {
              document.body.removeChild(iframe);
            } catch {
              // ignore if already removed
            }
            URL.revokeObjectURL(url);
          };
          try {
            // Prefer cleaning up onafterprint
            win.onafterprint = cleanup;
          } catch {
            // ignore if assigning onafterprint fails
          }
          try {
            win.focus();
            win.print();
          } catch {
            // Fallback: if print fails, cleanup after short delay
            setTimeout(cleanup, 5000);
          }
          // Ultimate fallback cleanup in case onafterprint doesn't fire
          setTimeout(() => {
            try {
              if (document.body.contains(iframe)) document.body.removeChild(iframe);
            } catch {
              // ignore if already removed
            }
            URL.revokeObjectURL(url);
          }, 60000);
        }, 600);
      };
      document.body.appendChild(iframe);
    } catch (e) {
      console.error('Print PDF failed', e);
      alert('Print PDF failed. Check console for details.');
    } finally {
      setExporting(false);
    }
  };

  const clearAllLogs = async () => {
    setShowConfirmClearModal(true);
  };

  const handleConfirmClear = async () => {
    setShowConfirmClearModal(false);
    setClearingLogs(true);
    
    try {
      await api.delete('/api/accounts/auth/clear-audit-logs/');
      // Refresh logs and sessions after clearing
      fetchLogs();
      fetchSessions();
      setShowSuccessModal(true);
    } catch (e) {
      const errorMsg = e.response?.data?.detail || e.response?.data?.error || 'Failed to clear logs';
      setModalMessage(errorMsg);
      setShowErrorModal(true);
    } finally {
      setClearingLogs(false);
    }
  };

  return (
    <MainLayout title="User Activity Logs">
      <div className="max-w-7xl mx-auto px-1 sm:px-4 py-2 sm:py-6">
        <div className="mb-3 sm:mb-6">
          <h1 className="text-lg sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100">User Activity Logs</h1>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">Monitor security-related user actions (auth + password changes) and current sessions.</p>
        </div>
        {/* Mobile / tablet action toggles */}
        <div className="flex md:hidden flex-wrap gap-2 mb-3 sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur supports-[backdrop-filter]:backdrop-blur rounded-lg p-2 border border-neutral-200 dark:border-neutral-700">
          <button
            onClick={() => setShowSessionsMobile(s => !s)}
            className={`flex-1 text-[11px] font-medium px-2 py-1 rounded-md border transition-colors ${showSessionsMobile ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200'}`}
          >
            {showSessionsMobile ? 'Hide Sessions' : 'Show Sessions'}
          </button>
          <button
            onClick={() => setShowFiltersMobile(f => !f)}
            className={`flex-1 text-[11px] font-medium px-2 py-1 rounded-md border transition-colors ${showFiltersMobile ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200'}`}
          >
            {showFiltersMobile ? 'Hide Filters' : 'Show Filters'}
          </button>
        </div>

        <div className="grid md:grid-cols-12 gap-2 sm:gap-6 mb-4 sm:mb-8">
          {/* Sessions Summary Side Panel */}
          <div className={`md:col-span-3 space-y-2 sm:space-y-5 order-first ${showSessionsMobile ? '' : 'hidden'} md:block`}>
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl p-2 sm:p-5">
              <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-2 sm:mb-3">Current Sessions</h2>
              {sessionsError && <div className="text-xs text-red-500 mb-2">{sessionsError}</div>}
              {/* Row list for mobile & tablets */}
              <div className="lg:hidden max-h-40 sm:max-h-56 overflow-auto thin-scroll divide-y divide-neutral-200 dark:divide-neutral-700">
                {sessions.active.length === 0 && <div className="py-2 text-neutral-500 dark:text-neutral-400 text-[11px]">No active sessions</div>}
                {sessions.active.map(s => {
                  const isAuditSource = s.source === 'audit_log';
                  const isDjangoSession = s.source === 'django_session';
                  const isTokenSource = s.source === 'api_token';
                  return (
                    <div key={s.user+':'+s.timestamp} className="py-1.5 flex items-center gap-2 text-[11px]">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="font-medium text-green-700 dark:text-green-300 truncate max-w-[120px]">{s.full_name || s.username || ('User '+s.user)}</span>
                          {!isAuditSource && (
                            <span className="px-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[9px] font-medium">
                              {isTokenSource ? 'TOKEN' : 'LIVE'}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-green-700 dark:text-green-400">
                          <span className="font-mono">{new Date(s.timestamp).toLocaleTimeString()}</span>
                          <span className="truncate max-w-[100px]" title={s.ua}>{s.ip || (isTokenSource ? 'API Token' : isDjangoSession ? 'Active Session' : 'Unknown')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Card layout for large screens */}
              <div className="hidden lg:block space-y-2 max-h-64 overflow-auto pr-1 thin-scroll">
                {sessions.active.length === 0 && <div className="text-neutral-500 dark:text-neutral-400 text-xs">No active sessions detected</div>}
                {sessions.active.map(s => {
                  const isAuditSource = s.source === 'audit_log';
                  const isDjangoSession = s.source === 'django_session';
                  const isTokenSource = s.source === 'api_token';
                  return (
                    <div key={s.user+':'+s.timestamp} className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-green-800 dark:text-green-300 text-xs truncate flex-1">{s.full_name || s.username || ('User '+s.user)}</span>
                        <div className="flex items-center gap-1 ml-2">
                          {!isAuditSource && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium">{isTokenSource ? 'TOKEN' : 'LIVE'}</span>
                          )}
                          <span className="text-[10px] text-green-600 dark:text-green-400 font-mono">{new Date(s.timestamp).toLocaleTimeString()}</span>
                        </div>
                      </div>
                      <div className="mt-0.5 text-[10px] text-green-700 dark:text-green-400 truncate" title={s.ua}>{s.ip || (isTokenSource ? 'API Token Access' : isDjangoSession ? 'Active Session' : 'Unknown')}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl p-2 sm:p-5">
              <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-2 sm:mb-3">Recent Logouts</h2>
              {/* Row list for mobile & tablets */}
              <div className="lg:hidden max-h-40 sm:max-h-56 overflow-auto thin-scroll divide-y divide-neutral-200 dark:divide-neutral-700">
                {sessions.recent_logouts.length === 0 && <div className="py-2 text-neutral-500 dark:text-neutral-400 text-[11px]">No logout events</div>}
                {sessions.recent_logouts.slice(0,25).map(s => (
                  <div key={s.user+':'+s.timestamp} className="py-1.5 flex items-center gap-2 text-[11px]">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate max-w-[120px]">{s.full_name || s.username || ('User '+s.user)}</span>
                        {s.session_seconds !== undefined && <span className="text-[9px] text-neutral-500 dark:text-neutral-400">{Math.round(s.session_seconds/60)}m</span>}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-neutral-600 dark:text-neutral-400">
                        <span className="font-mono">{new Date(s.timestamp).toLocaleTimeString()}</span>
                        <span className="truncate max-w-[100px]" title={s.ua}>{s.ip}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {/* Card layout for large screens */}
              <div className="hidden lg:block space-y-2 max-h-64 overflow-auto pr-1 thin-scroll">
                {sessions.recent_logouts.length === 0 && <div className="text-neutral-500 dark:text-neutral-400 text-xs">No logout events</div>}
                {sessions.recent_logouts.slice(0,25).map(s => (
                  <div key={s.user+':'+s.timestamp} className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-neutral-800 dark:text-neutral-200 text-xs truncate flex-1">{s.full_name || s.username || ('User '+s.user)}</span>
                      <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-mono ml-2">{new Date(s.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div className="mt-0.5 flex justify-between items-center text-[10px] text-neutral-600 dark:text-neutral-400">
                      <span className="truncate flex-1" title={s.ua}>{s.ip}</span>
                      {s.session_seconds !== undefined && <span className="ml-2">{Math.round(s.session_seconds/60)}m</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="md:col-span-9">
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl overflow-hidden">
              {/* Toolbar Filters Row */}
              {/* Compact filter summary when hidden on mobile */}
              {!showFiltersMobile && (
                <div className="md:hidden px-2 py-2 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between gap-2 bg-neutral-50 dark:bg-neutral-800">
                  <div className="flex flex-col gap-1 text-[10px] text-neutral-600 dark:text-neutral-400">
                    <span>{filters.events.length} event filter{filters.events.length!==1 && 's'}</span>
                    {(filters.user || filters.search) && (
                      <span className="truncate max-w-[140px]">{filters.user && `User:${filters.user} `}{filters.search && `Search:${filters.search}`}</span>
                    )}
                  </div>
                  <button onClick={()=> setShowFiltersMobile(true)} className="text-[10px] font-medium px-2 py-1 rounded-md bg-primary-600 text-white">Edit Filters</button>
                </div>
              )}
              <div className={`${showFiltersMobile ? 'block' : 'hidden md:block'} px-1 sm:px-4 pt-2 sm:pt-4 pb-2 sm:pb-3 border-b border-neutral-200 dark:border-neutral-700`}>               
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
                  <div className="flex flex-col">
                    <label className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">User ID</label>
                    <input name="user" value={filters.user} onChange={handleFilterChange} type="number" placeholder="e.g. 42" className="w-full rounded border bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 px-2 py-1 sm:py-1.5 text-xs sm:text-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500" />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Search</label>
                    <input name="search" value={filters.search} onChange={handleFilterChange} placeholder="Substring" className="w-full rounded border bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 px-2 py-1 sm:py-1.5 text-xs sm:text-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500" />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Since</label>
                    <input 
                      name="since" 
                      value={filters.since} 
                      onChange={handleFilterChange} 
                      type="datetime-local" 
                      className="w-full rounded border bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 px-2 py-1 sm:py-1.5 text-xs sm:text-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-neutral-900 dark:text-neutral-100" 
                      style={{
                        colorScheme: 'light',
                        accentColor: '#0A7029'
                      }}
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Until</label>
                    <input 
                      name="until" 
                      value={filters.until} 
                      onChange={handleFilterChange} 
                      type="datetime-local" 
                      className="w-full rounded border bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 px-2 py-1 sm:py-1.5 text-xs sm:text-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 text-neutral-900 dark:text-neutral-100" 
                      style={{
                        colorScheme: 'light',
                        accentColor: '#0A7029'
                      }}
                    />
                  </div>
                  {/* Export buttons (mobile) */}
                  <div className="flex flex-col sm:col-span-2 lg:col-span-1 xl:col-span-2 md:hidden gap-1">
                    <label className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Export</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={exportCsv}
                        disabled={exporting}
                        className="flex-1 h-9 sm:h-10 px-3 sm:px-4 rounded-lg border text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {exporting ? 'Please wait…' : 'Export CSV'}
                      </button>
                      <button
                        type="button"
                        onClick={exportPdf}
                        disabled={exporting}
                        className="flex-1 h-9 sm:h-10 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 border border-primary-600 dark:border-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {exporting ? 'Generating…' : 'Export PDF'}
                      </button>
                      <button
                        type="button"
                        onClick={printPdf}
                        disabled={exporting}
                        className="flex-1 h-9 sm:h-10 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium border bg-primary-50 text-primary-700 border-primary-200 hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900 dark:bg-primary-900/20 dark:text-primary-300 dark:border-primary-800 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {exporting ? 'Generating…' : 'Print'}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-2 sm:mt-3 items-end">
                  {/* Export buttons (desktop) */}
                  <div className="hidden md:flex flex-col gap-1 flex-1 min-w-[260px] max-w-[420px]">
                    <label className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Export</label>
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
                  <div className="flex flex-col shrink-0">
                    <label className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Auto Refresh</label>
                    <select value={refreshInterval} onChange={(e)=> setRefreshInterval(Number(e.target.value))} className="rounded border bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 px-2 py-1 sm:py-1.5 text-xs sm:text-sm">
                      <option value={0}>Off</option>
                      <option value={15000}>15s</option>
                      <option value={30000}>30s</option>
                      <option value={60000}>1m</option>
                    </select>
                  </div>
                  <div className="flex gap-1 sm:gap-2 items-end shrink-0">
                    <button onClick={() => { fetchLogs(); fetchSessions(); }} className="h-7 sm:h-9 px-2 sm:px-3 rounded-md bg-primary-600 hover:bg-primary-700 text-white text-xs sm:text-sm font-medium">Refresh</button>
                    <button onClick={clearFilters} className="h-7 sm:h-9 px-2 sm:px-3 rounded-md bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200 text-xs sm:text-sm font-medium">Reset</button>
                    <button 
                      onClick={clearAllLogs} 
                      disabled={clearingLogs}
                      className="h-7 sm:h-9 px-2 sm:px-3 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-medium"
                    >
                      <span className="hidden sm:inline">{clearingLogs ? 'Clearing...' : 'Clear All Logs'}</span>
                      <span className="sm:hidden">{clearingLogs ? 'Clearing...' : 'Clear All'}</span>
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-1 sm:px-4 py-2 sm:py-3 border-b border-neutral-200 dark:border-neutral-700 gap-2 sm:gap-3">
                <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
                  <span>{total} events</span>
                  <span className="hidden sm:inline">|</span>
                  <span>Page {page} / {totalPages}</span>
                </div>
                <div className="flex items-center gap-2">
                  <select value={pageSize} onChange={(e)=> { setPageSize(Number(e.target.value)); setPage(1);} } className="text-[10px] sm:text-xs bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded px-1 sm:px-2 py-1 text-neutral-700 dark:text-neutral-200">
                    {[10,25,50,100].map(sz => <option key={sz} value={sz}>{sz}/page</option>)}
                  </select>
                </div>
              </div>
              {/* Mobile card view (always on mobile) */}
              <div className="sm:hidden max-h-[55vh] overflow-auto divide-y divide-neutral-200 dark:divide-neutral-700">
                {loading && <div className="py-6 text-center text-neutral-500 dark:text-neutral-400 text-xs">Loading logs...</div>}
                {!loading && logs.length === 0 && <div className="py-6 text-center text-neutral-500 dark:text-neutral-400 text-xs">No events found</div>}
                {!loading && logs.map((l, idx) => {
                  const badgeClass = EVENT_COLORS[l.event] || 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200';
                  const details = (() => {
                    const d = [];
                    const target = l.target_full_name || l.target_username || l.target_user;
                    switch(l.event){
                      case 'LOGIN_SUCCESS':
                        d.push('Login successful');
                        if(l.attempts && parseInt(l.attempts)>1) d.push(`After ${l.attempts} attempts`);
                        break;
                      case 'LOGIN_FAILED':
                      case 'LOGIN_FAILURE':
                        d.push('Login failed');
                        if(l.attempts) d.push(`Attempt ${l.attempts}`);
                        if(l.error) d.push(l.error);
                        break;
                      case 'LOGOUT':
                        d.push('Logged out');
                        if(l.token_deleted==='True') d.push('Session ended');
                        break;
                      case 'PASSWORD_CHANGE':
                      case 'PASSWORD_CHANGE_SUCCESS':
                        d.push('Password changed');
                        break;
                      case 'PASSWORD_CHANGE_FAILURE':
                        d.push('Password change failed');
                        if(l.errors) d.push(JSON.stringify(l.errors));
                        break;
                      case 'USER_CREATE':
                        d.push(`Created user: ${target || 'unknown'}`);
                        if(l.role) d.push(`Role: ${l.role}`);
                        break;
                      case 'USER_UPDATE':
                        d.push(`Updated user: ${target || 'unknown'}`);
                        break;
                      case 'USER_DELETE':
                        d.push(`Deleted user: ${target || 'unknown'}`);
                        d.push(l.include_account === 'True' || l.include_account === true ? 'Account removed' : 'Profile only');
                        break;
                      case 'USER_VIEW':
                        if(l.action === 'list') d.push(`Viewed user list (count=${l.count || 'n/a'})`); else d.push(`Viewed user: ${target || 'unknown'}`);
                        break;
                      case 'USER_SUSPEND':
                        d.push(`Suspended user: ${target || 'unknown'}`);
                        break;
                      case 'AUTO_SUSPEND':
                        d.push('Auto-suspended due to failed logins');
                        if(l.attempts) d.push(`Attempts: ${l.attempts}`);
                        break;
                      case 'USER_ACTIVATE':
                        d.push(`Activated user: ${target || 'unknown'}`);
                        break;
                      case 'AUDIT_LOGS_CLEARED':
                        d.push('All logs cleared');
                        break;
                      // Category events
                      case 'CATEGORY_CREATE':
                        d.push(`Created category: ${l.category_name || l.category || 'unknown'}`);
                        if (l.parent_name) d.push(`Parent: ${l.parent_name}`);
                        break;
                      case 'CATEGORY_UPDATE':
                        d.push(`Updated category: ${l.new_name || l.category_name || 'unknown'}`);
                        if (l.old_name && l.new_name && l.old_name !== l.new_name) d.push(`Renamed from ${l.old_name}`);
                        if (l.old_parent || l.new_parent) d.push(`Parent: ${l.old_parent||'—'} → ${l.new_parent||'—'}`);
                        break;
                      case 'CATEGORY_DELETE':
                        d.push(`Deleted category: ${l.category_name || l.category || 'unknown'}`);
                        if (l.parent_name) d.push(`Parent: ${l.parent_name}`);
                        break;
                      case 'CATEGORY_VIEW':
                        if (l.action==='list') d.push(`Viewed categories (count=${l.count||'n/a'})`);
                        else if (l.action==='detail') d.push(`Viewed category: ${l.category_name || l.category || 'unknown'}`);
                        else if (l.action==='id_list') d.push(`Viewed category IDs (count=${l.count||'n/a'})`);
                        else d.push('Viewed categories');
                        break;
                      case 'CATEGORY_BULK_DELETE':
                        d.push(`Bulk delete categories: requested=${l.requested||'n/a'}, deleted=${l.deleted||'n/a'}`);
                        if (l.missing_count) d.push(`Missing: ${l.missing_count}`);
                        break;
                      case 'CATEGORY_BULK_REPARENT':
                        d.push(`Bulk move categories: moved=${l.moved||'n/a'} of ${l.requested||'n/a'}`);
                        if (l.parent_name) d.push(`New parent: ${l.parent_name}`);
                        break;
                      case 'USER_CREDENTIALS_SENT':
                        d.push(`Credentials sent to ${l.target_email || 'unknown email'}`);
                        if (l.target_username) d.push(`Target username: ${l.target_username}`);
                        break;
                      case 'USER_CREDENTIALS_SEND_FAIL':
                        d.push(`Failed to send credentials to ${l.target_email || 'unknown email'}`);
                        if (l.error) d.push(`Error: ${l.error}`);
                        break;
                      default:
                        if(l.error) d.push(l.error);
                        if(l.reason) d.push(l.reason);
                        break;
                    }
                    return d;
                  })();
                  return (
                    <div key={idx} className="py-3 px-2 flex flex-col gap-1 text-[11px]">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-[10px] text-neutral-600 dark:text-neutral-400">{new Date(l.timestamp).toLocaleString()}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${badgeClass}`}>{l.event}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate max-w-[140px]">{l.full_name || l.username || l.user || '—'} {(l.full_name||l.username)&&l.user && <span className="text-neutral-400 dark:text-neutral-500">(#{l.user})</span>}</span>
                        <span className="text-neutral-500 dark:text-neutral-400 font-mono text-[10px]">{l.ip || '—'}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[10px] text-neutral-600 dark:text-neutral-400">
                        <span>{l.parsed_ua?.browser || '—'}</span>
                        <span>{l.parsed_ua?.version || '—'}</span>
                        <span>{l.parsed_ua?.os || '—'}</span>
                        <span>{l.parsed_ua?.device || '—'}</span>
                      </div>
                      {details.length>0 && (
                        <ul className="mt-1 flex flex-col gap-0.5 text-[10px] text-neutral-600 dark:text-neutral-400 list-disc pl-4">
                          {details.map((d,i)=>(<li key={i} className="truncate">{d}</li>))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* Table view (hidden on mobile, visible from sm breakpoint) */}
              <div ref={tableScrollRef} className="hidden sm:block overflow-x-auto max-h-[40vh] sm:max-h-[60vh] -mx-1 sm:mx-0">
                <table className="min-w-[1100px] text-xs sm:text-sm whitespace-nowrap">
          <thead className="bg-neutral-50 dark:bg-neutral-800 sticky top-0 z-30">
                    <tr className="text-left text-neutral-600 dark:text-neutral-300">
            <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm sticky left-0 bg-neutral-50 dark:bg-neutral-800 z-30 w-[11rem] min-w-[11rem]">Time</th>
            <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm sticky left-[11rem] bg-neutral-50 dark:bg-neutral-800 z-30 w-[8rem] min-w-[8rem]">Event</th>
            <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm sticky left-[19rem] bg-neutral-50 dark:bg-neutral-800 z-30 w-[12rem] min-w-[12rem]">User</th>
                      <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm">IP</th>
                      <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm">Browser</th>
                      <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm">Version</th>
                      <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm">OS</th>
                      <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm">Device</th>
            <th className="px-1 sm:px-3 py-1 sm:py-2 font-semibold text-[10px] sm:text-sm sticky right-0 bg-neutral-50 dark:bg-neutral-800 z-30 w-[18rem] min-w-[14rem]">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading && (
                      <tr><td colSpan={9} className="px-1 sm:px-4 py-4 sm:py-6 text-center text-neutral-500 dark:text-neutral-400">Loading logs...</td></tr>
                    )}
                    {!loading && logs.length === 0 && (
                      <tr><td colSpan={9} className="px-1 sm:px-4 py-4 sm:py-6 text-center text-neutral-500 dark:text-neutral-400">No events found</td></tr>
                    )}
                    {!loading && logs.map((l, idx) => {
                      const badgeClass = EVENT_COLORS[l.event] || 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200';
                      return (
                        <tr key={idx} className="border-t border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50/60 dark:hover:bg-neutral-800/60 transition-colors">
                          <td className="sticky left-0 bg-neutral-50 dark:bg-neutral-900 px-1 sm:px-3 py-1 sm:py-2 font-mono text-[9px] sm:text-xs text-neutral-700 dark:text-neutral-300 text-left z-20 w-[11rem] min-w-[11rem]">
                            {new Date(l.timestamp).toLocaleString()}
                          </td>
                          <td className="px-1 sm:px-3 py-1 sm:py-2 text-left sticky left-[11rem] bg-neutral-50 dark:bg-neutral-900 z-20 w-[8rem] min-w-[8rem]">
                            <span className={`px-1 sm:px-2 py-0.5 sm:py-1 rounded-full text-[8px] sm:text-xs font-semibold tracking-wide ${badgeClass}`}>{l.event}</span>
                          </td>
                          <td className="px-1 sm:px-3 py-1 sm:py-2 text-neutral-700 dark:text-neutral-300 text-left truncate sticky left-[19rem] bg-neutral-50 dark:bg-neutral-900 z-20 w-[12rem] min-w-[12rem]">
                            <span className="truncate inline-block align-middle">{l.full_name || l.username || l.user || '—'}</span>
                            {(l.full_name || l.username) && l.user && <span className="ml-1 text-[8px] sm:text-xs text-neutral-400 dark:text-neutral-500">(#{l.user})</span>}
                          </td>
                          <td className="px-1 sm:px-3 py-1 sm:py-2 text-neutral-500 dark:text-neutral-400 text-[9px] sm:text-xs font-mono text-left">{l.ip || l['ip'] || '—'}</td>
                          <td className="px-1 sm:px-3 py-1 sm:py-2 text-neutral-600 dark:text-neutral-300 text-[9px] sm:text-xs text-left">{l.parsed_ua?.browser || '—'}</td>
                          <td className="px-1 sm:px-3 py-1 sm:py-2 text-neutral-500 dark:text-neutral-400 text-[9px] sm:text-xs text-left">{l.parsed_ua?.version || '—'}</td>
                          <td className="px-1 sm:px-3 py-1 sm:py-2 text-neutral-600 dark:text-neutral-300 text-[9px] sm:text-xs text-left">{l.parsed_ua?.os || '—'}</td>
                          <td className="px-1 sm:px-3 py-1 sm:py-2 text-neutral-500 dark:text-neutral-400 text-[9px] sm:text-xs text-left">{l.parsed_ua?.device || '—'}</td>
                          <td className="px-1 sm:px-3 py-1 sm:py-2 text-neutral-600 dark:text-neutral-400 text-[9px] sm:text-xs text-left sticky right-0 bg-neutral-50 dark:bg-neutral-900 z-20 w-[18rem] min-w-[14rem] max-w-[18rem]">
                            <div className="max-w-full">
                            {(() => {
                              const details = [];
                              
                              // Handle different event types with clear descriptions
                              switch (l.event) {
                                case 'LOGIN_SUCCESS':
                                  details.push('✅ Login successful');
                                  if (l.attempts && parseInt(l.attempts) > 1) {
                                    details.push(`After ${l.attempts} attempts`);
                                  }
                                  break;
                                  
                                case 'LOGIN_FAILED':
                                case 'LOGIN_FAILURE':
                                  details.push('❌ Login failed');
                                  if (l.attempts) {
                                    details.push(`Attempt ${l.attempts}`);
                                  }
                                  if (l.error) {
                                    // Parse and display clear error messages
                                    let errorMessage = l.error;
                                    try {
                                      // Handle JSON error objects
                                      if (errorMessage.includes('{') && errorMessage.includes('}')) {
                                        const errorObj = JSON.parse(errorMessage);
                                        if (errorObj.non_field_errors && errorObj.non_field_errors.length > 0) {
                                          errorMessage = errorObj.non_field_errors[0];
                                        } else if (errorObj.username) {
                                          errorMessage = Array.isArray(errorObj.username) ? errorObj.username[0] : errorObj.username;
                                        } else if (errorObj.password) {
                                          errorMessage = Array.isArray(errorObj.password) ? errorObj.password[0] : errorObj.password;
                                        } else if (errorObj.detail) {
                                          errorMessage = errorObj.detail;
                                        }
                                      }
                                    } catch {
                                      // If parsing fails, use original error
                                    }
                                    
                                    // Clean up common error messages
                                    if (errorMessage.includes('Unable to log in with provided credentials')) {
                                      errorMessage = 'Invalid username or password';
                                    } else if (errorMessage.includes('This field is required')) {
                                      errorMessage = 'Username and password required';
                                    } else if (errorMessage.includes('This account is inactive')) {
                                      errorMessage = 'Account is disabled';
                                    } else if (errorMessage.includes('Too many failed login attempts')) {
                                      errorMessage = 'Account temporarily locked';
                                    }
                                    
                                    details.push(`Reason: ${errorMessage}`);
                                  }
                                  break;
                                  
                                case 'LOGOUT':
                                  details.push('🚪 Logged out');
                                  if (l.token_deleted === 'True') {
                                    details.push('Session ended');
                                  }
                                  break;
                                  
                                case 'PASSWORD_CHANGE':
                                  details.push('🔐 Password changed');
                                  break;
                                  
                                case 'ACCOUNT_LOCKED':
                                  details.push('🔒 Account locked');
                                  if (l.reason) {
                                    details.push(`Reason: ${l.reason}`);
                                  }
                                  break;
                                  
                                case 'AUDIT_LOGS_CLEARED':
                                  details.push('🗑️ Admin cleared all logs');
                                  break;
                                // Role events
                                case 'ROLE_CREATE':
                                  details.push(`🆕 Created role: ${l.role_name || l.role || 'unknown'}`);
                                  if (l.role_abbr) details.push(`Abbr: ${l.role_abbr}`);
                                  break;
                                case 'ROLE_UPDATE':
                                  details.push(`✏️ Updated role: ${l.new_role || l.role_name || l.role || 'unknown'}`);
                                  if (l.old_role && l.new_role && l.old_role !== l.new_role) details.push(`Renamed from ${l.old_role}`);
                                  if (l.old_abbr && l.new_abbr && l.old_abbr !== l.new_abbr) details.push(`Abbr: ${l.old_abbr} → ${l.new_abbr}`);
                                  break;
                                case 'ROLE_DELETE':
                                  details.push(`🗑️ Deleted role: ${l.role_name || l.role || 'unknown'}`);
                                  if (l.assigned_profiles) details.push(`Profiles attached: ${l.assigned_profiles}`);
                                  break;
                                case 'ROLE_VIEW':
                                  if (l.action === 'list') details.push(`👁️ Viewed roles (count=${l.count || 'n/a'})`);
                                  else if (l.action === 'detail') details.push(`👁️ Viewed role: ${l.role_name || l.role || 'unknown'}`);
                                  else details.push('👁️ Viewed roles');
                                  break;
                                case 'ROLE_BULK_CREATE':
                                  details.push(`🆕 Bulk created roles: ${l.created || 'n/a'}`);
                                  if (l.requested) details.push(`Requested: ${l.requested}`);
                                  break;
                                case 'ROLE_BULK_DELETE':
                                  details.push(`🗑️ Bulk deleted roles: ${l.deleted || 'n/a'} of ${l.requested || 'n/a'}`);
                                  if (l.skipped) details.push(`Skipped: ${l.skipped}`);
                                  break;
                                case 'ROLE_BULK_ASSIGN':
                                  details.push(`📌 Bulk assigned ${l.count || 'n/a'} profile(s) to role: ${l.role_name || l.role || l.role_id || 'unknown'}`);
                                  if (l.skipped) details.push(`Skipped: ${l.skipped}`);
                                  break;
                                case 'ROLE_BULK_UNASSIGN':
                                  details.push(`🔁 Bulk moved ${l.count || 'n/a'} profile(s) ${l.role_name || l.role || l.role_id || 'unknown'} → ${l.new_role_name || l.new_role_id || 'unknown'}`);
                                  if (l.skipped) details.push(`Skipped: ${l.skipped}`);
                                  break;
                                // Category events
                                case 'CATEGORY_CREATE':
                                  details.push(`📂 Created category: ${l.category_name || l.category || 'unknown'}`);
                                  if (l.parent_name) details.push(`Parent: ${l.parent_name}`);
                                  break;
                                case 'CATEGORY_UPDATE':
                                  details.push(`✏️ Updated category: ${l.new_name || l.category_name || 'unknown'}`);
                                  if (l.old_name && l.new_name && l.old_name !== l.new_name) details.push(`Renamed from ${l.old_name}`);
                                  if (l.old_parent || l.new_parent) details.push(`Parent: ${l.old_parent||'—'} → ${l.new_parent||'—'}`);
                                  break;
                                case 'CATEGORY_DELETE':
                                  details.push(`🗑️ Deleted category: ${l.category_name || l.category || 'unknown'}`);
                                  if (l.parent_name) details.push(`Parent: ${l.parent_name}`);
                                  break;
                                case 'CATEGORY_VIEW':
                                  if (l.action === 'list') {
                                    details.push(`📁 Viewed categories (count=${l.count || 'n/a'})`);
                                  } else if (l.action === 'detail') {
                                    details.push(`👁️ Viewed category: ${l.category_name || l.category || 'unknown'}`);
                                  } else if (l.action === 'id_list') {
                                    details.push(`🆔 Viewed category IDs (count=${l.count || 'n/a'})`);
                                  } else {
                                    details.push('📁 Viewed categories');
                                  }
                                  break;
                                case 'CATEGORY_BULK_DELETE':
                                  details.push(`🗑️ Bulk delete categories: requested=${l.requested || 'n/a'}, deleted=${l.deleted || 'n/a'}`);
                                  if (l.missing_count) details.push(`Missing: ${l.missing_count}`);
                                  break;
                                case 'CATEGORY_BULK_REPARENT':
                                  details.push(`📦 Bulk move categories: moved=${l.moved || 'n/a'} of ${l.requested || 'n/a'}`);
                                  if (l.parent_name) details.push(`New parent: ${l.parent_name}`);
                                  break;
                                case 'USER_CREDENTIALS_SENT':
                                  details.push(`✉️ Credentials sent to ${l.target_email || 'unknown email'}`);
                                  if (l.target_username) details.push(`Target username: ${l.target_username}`);
                                  break;
                                case 'USER_CREDENTIALS_SEND_FAIL':
                                  details.push(`❗ Failed to send credentials to ${l.target_email || 'unknown email'}`);
                                  if (l.error) details.push(`Error: ${l.error}`);
                                  break;
                                case 'USER_CREATE':
                                  details.push(`👤 Created user: ${l.target_full_name || l.target_username || l.target_user || 'unknown'}`);
                                  if (l.role) details.push(`Role: ${l.role}`);
                                  break;
                                case 'USER_UPDATE':
                                  details.push(`✏️ Updated user: ${l.target_full_name || l.target_username || l.target_user || 'unknown'}`);
                                  break;
                                case 'USER_DELETE':
                                  details.push(`🗑️ Deleted user: ${l.target_full_name || l.target_username || l.target_user || 'unknown'}`);
                                  details.push(l.include_account === 'True' || l.include_account === true ? 'Account removed' : 'Profile only');
                                  break;
                                case 'USER_VIEW':
                                  if (l.action === 'list') {
                                    details.push(`📄 Viewed user list (count=${l.count || 'n/a'})`);
                                  } else {
                                    details.push(`👁️ Viewed user: ${l.target_full_name || l.target_username || l.target_user || 'unknown'}`);
                                  }
                                  break;
                                case 'USER_SUSPEND':
                                  details.push(`⏸️ Suspended user: ${l.target_full_name || l.target_username || l.target_user || 'unknown'}`);
                                  if (l.new_status) details.push(`Status: ${l.new_status}`);
                                  break;
                                case 'AUTO_SUSPEND':
                                  details.push('⏸️ Auto-suspended due to failed logins');
                                  if (l.attempts) details.push(`Attempts: ${l.attempts}`);
                                  if (l.reason) details.push(`Reason: ${l.reason}`);
                                  break;
                                case 'USER_ACTIVATE':
                                  details.push(`▶️ Activated user: ${l.target_full_name || l.target_username || l.target_user || 'unknown'}`);
                                  if (l.new_status) details.push(`Status: ${l.new_status}`);
                                  break;
                                  
                                case 'PERMISSION_DENIED':
                                  details.push('⛔ Access denied');
                                  if (l.resource) {
                                    details.push(`Resource: ${l.resource}`);
                                  }
                                  break;
                                  
                                default:
                                  // Generic handling for other events
                                  if (l.error) {
                                    details.push(`❌ ${l.error}`);
                                  }
                                  if (l.attempts) {
                                    details.push(`Attempts: ${l.attempts}`);
                                  }
                                  if (l.token_deleted === 'True') {
                                    details.push('Token deleted');
                                  }
                                  if (l.reason) {
                                    details.push(l.reason);
                                  }
                                  break;
                              }
                              
                              return details.length > 0 ? (
                                <div className="space-y-0.5">
                                  {details.map((detail, idx) => (
                                    <div key={idx} className="flex items-center truncate">
                                      {detail}
                                    </div>
                                  ))}
                                </div>
                              ) : '—';
                            })()}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-1 sm:px-4 py-2 sm:py-3 border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-[10px] sm:text-xs gap-2 sm:gap-3">
                <div className="flex gap-1 sm:gap-2 order-2 sm:order-1">
                  <button disabled={page===1} onClick={()=> setPage(p => Math.max(1, p-1))} className="px-2 sm:px-3 py-1 sm:py-1.5 rounded border border-neutral-300 dark:border-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed text-xs">Prev</button>
                  <button disabled={page===totalPages} onClick={()=> setPage(p => Math.min(totalPages, p+1))} className="px-2 sm:px-3 py-1 sm:py-1.5 rounded border border-neutral-300 dark:border-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed text-xs">Next</button>
                </div>
                <div className="text-neutral-500 dark:text-neutral-400 order-1 sm:order-2">Showing {(page-1)*pageSize + 1}-{Math.min(page*pageSize, total)} of {total}</div>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300 text-sm font-medium">{error}</div>
        )}

        {/* Modals */}
        <ConfirmationModal
          isOpen={showConfirmClearModal}
          onClose={() => !clearingLogs && setShowConfirmClearModal(false)}
          onConfirm={handleConfirmClear}
          title="Clear All Audit Logs"
          message="Are you sure you want to clear ALL audit logs? This action cannot be undone and will permanently remove all security event records."
          confirmText={clearingLogs ? (
            <div className="flex items-center gap-2">
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Clearing...
            </div>
          ) : "Clear All Logs"}
          cancelText="Cancel"
          isDestructive={true}
          disabled={clearingLogs}
        />

        <SuccessModal
          isOpen={showSuccessModal}
          onClose={() => setShowSuccessModal(false)}
          title="Logs Cleared Successfully"
          message="All audit logs have been cleared successfully. The security event history has been reset."
          actionText="Continue"
        />

        <ErrorModal
          isOpen={showErrorModal}
          onClose={() => setShowErrorModal(false)}
          title="Failed to Clear Logs"
          message={modalMessage || "An error occurred while trying to clear the audit logs. Please try again."}
          actionText="Close"
        />
      </div>
    </MainLayout>
  );
};

export default UserLogs;
