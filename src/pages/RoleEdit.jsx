import React, { useEffect, useState } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useNavigate, useParams } from 'react-router-dom';
import { accountsAPI } from '../api/accounts.js';
import { ROUTES } from '../routes/routeConfig.js';

const RoleEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [roleData, setRoleData] = useState({ role: '', role_abbr: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchRole = async () => {
      setLoading(true); setError(null);
      try {
        const res = await accountsAPI.getRole(id);
        if (!mounted) return;
        setRoleData({ role: res.role, role_abbr: res.role_abbr });
      } catch (e) {
        if (!mounted) return;
        setError(e?.response?.data?.detail || e.message || 'Failed to load role');
      } finally { if (mounted) setLoading(false); }
    };
    fetchRole();
    return () => { mounted = false; };
  }, [id]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setRoleData(r => ({ ...r, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true); setError(null); setSuccess(null);
    try {
      await accountsAPI.updateRole(id, roleData);
      setSuccess('Role updated successfully');
      setTimeout(() => navigate(ROUTES.ROLES), 800);
    } catch (e) {
      setError(e?.response?.data?.role?.[0] || e?.response?.data?.role_abbr?.[0] || e.message || 'Update failed');
    } finally { setSaving(false); }
  };

  return (
    <MainLayout title="Edit Role">
      {loading && <div className="text-sm text-neutral-600 dark:text-neutral-300">Loading role...</div>}
      {error && <div className="text-red-600 mb-4 text-sm font-medium">{error}</div>}
      {success && <div className="text-primary-600 mb-4 text-sm font-medium">{success}</div>}
      {!loading && !error && (
        <form onSubmit={onSubmit} className="relative max-w-xl bg-white dark:bg-neutral-800/70 border border-neutral-300 dark:border-neutral-700 rounded-lg p-6 flex flex-col gap-6 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary-500" />
            Edit Role
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
              <span>Role Name</span>
              <input
                name="role"
                value={roleData.role}
                onChange={onChange}
                required
                className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
              <span>Abbreviation</span>
              <input
                name="role_abbr"
                value={roleData.role_abbr}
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
              onClick={() => navigate(ROUTES.ROLES)}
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

export default RoleEdit;
