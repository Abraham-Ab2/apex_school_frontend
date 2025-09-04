import React, { useEffect, useState } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useNavigate, useParams } from 'react-router-dom';
import { accountsAPI } from '../api/accounts.js';
import { ROUTES } from '../routes/routeConfig.js';

const GroupEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [groupData, setGroupData] = useState({ name: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchGroup = async () => {
      setLoading(true); setError(null);
      try {
        const res = await accountsAPI.getGroup(id);
        if (!mounted) return;
  setGroupData({ name: res.name, _pendingCreate: res._pendingCreate, _pendingUpdate: res._pendingUpdate, _offline: res._offline });
      } catch (e) {
        if (!mounted) return;
        setError(e?.response?.data?.detail || e.message || 'Failed to load group');
      } finally { if (mounted) setLoading(false); }
    };
    fetchGroup();
    return () => { mounted = false; };
  }, [id]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setGroupData(g => ({ ...g, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true); setError(null); setSuccess(null);
    try {
      await accountsAPI.updateGroup(id, groupData);
      setSuccess('Group updated successfully');
      setTimeout(() => navigate(ROUTES.GROUPS), 800);
    } catch (e) {
      setError(e?.response?.data?.name?.[0] || e.message || 'Update failed');
    } finally { setSaving(false); }
  };

  return (
    <MainLayout title="Edit Group">
      {loading && <div className="text-sm text-neutral-600 dark:text-neutral-300">Loading group...</div>}
      {error && <div className="text-red-600 mb-4 text-sm font-medium">{error}</div>}
      {success && <div className="text-primary-600 mb-4 text-sm font-medium">{success}</div>}
      {!loading && !error && (
        <form onSubmit={onSubmit} className="relative max-w-xl bg-white dark:bg-neutral-800/70 border border-neutral-300 dark:border-neutral-700 rounded-lg p-6 flex flex-col gap-6 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary-500" />
            Edit Group
            {groupData._pendingCreate && (
              <span title="Pending create (queued offline)" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                NEW
                <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
              </span>
            )}
            {groupData._pendingUpdate && !groupData._pendingCreate && (
              <span title="Pending update (queued offline)" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                EDIT
                <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
              </span>
            )}
            {groupData._offline && (
              <span title="Offline placeholder" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-neutral-200 text-neutral-800 dark:bg-neutral-700/40 dark:text-neutral-200 border border-dashed border-neutral-400/70 dark:border-neutral-500/70">QUEUED</span>
            )}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
              <span>Group Name</span>
              <input
                name="name"
                value={groupData.name}
                onChange={onChange}
                required
                className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
              />
            </label>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 active:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2 rounded-md text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-primary-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => navigate(ROUTES.GROUPS)}
              className="inline-flex items-center gap-2 px-6 py-2 rounded-md border border-neutral-300 dark:border-neutral-600 text-sm font-medium bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </MainLayout>
  );
};

export default GroupEdit;
