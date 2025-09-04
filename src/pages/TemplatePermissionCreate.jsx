import React, { useEffect, useState } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templatePermissionsAPI } from '../api/templatePermissions.js';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../routes/routeConfig.js';
import SuccessModal from '../components/ui/SuccessModal.jsx';

const TemplatePermissionCreate = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ url_name: '', label: '', category_id: '', icon_class: 'fas fa-circle' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successState, setSuccessState] = useState({ open: false, message: '', nextPath: null, duration: 1500 });

  useEffect(() => {
    (async () => {
      try {
        const data = await (templateCategoriesAPI.list ? templateCategoriesAPI.list() : templateCategoriesAPI.choices());
        setCategories(Array.isArray(data) ? data : (data.results || []));
    } catch {
        // silently ignore
      }
    })();
  }, []);

  const submit = async (e) => {
    e.preventDefault(); setSubmitting(true); setError(null);
    try { const payload = { ...form, category_id: Number(form.category_id) }; const created = await templatePermissionsAPI.create(payload); setSuccessState({ open: true, message: `Permission ${created?.label || payload.label} created successfully`, nextPath: ROUTES.TEMPLATE_PERMISSIONS }); }
    catch (e2) { const msg = e2?.response?.data || e2.message || 'Failed to create permission'; setError(typeof msg === 'string' ? msg : JSON.stringify(msg)); }
    finally { setSubmitting(false); }
  };

  const handleSuccessClose = () => { const next = successState.nextPath; setSuccessState(s => ({ ...s, open: false })); if (next) navigate(next); };

  return (
    <>
    <MainLayout title="Create Template Permission">
      <div className="mx-auto w-full max-w-2xl px-3 py-4">
        <div className="rounded-xl border border-neutral-200 bg-white shadow dark:border-neutral-700 dark:bg-neutral-800">
          <div className="px-5 py-4">
            <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">New Template Permission</h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">Assign a permission under a template category. * required.</p>
          </div>
          <div className="px-5 pb-6">
            <form onSubmit={submit} className="space-y-5">
              {error && <div className="rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{error}</div>}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">URL Name <span className="text-red-600">*</span></label>
                <input type="text" required value={form.url_name} onChange={e => setForm(f => ({ ...f, url_name: e.target.value }))} placeholder="e.g. dashboard" className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Label <span className="text-red-600">*</span></label>
                <input type="text" required value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} placeholder="Human readable name" className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Category <span className="text-red-600">*</span></label>
                <select required value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100">
                  <option value="">Select category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.label || c.category || c.Category}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Icon Class</label>
                <input type="text" value={form.icon_class} onChange={e => setForm(f => ({ ...f, icon_class: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Preview: <i className={form.icon_class}></i></p>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={submitting} className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-primary-700 disabled:opacity-60">{submitting ? 'Creating...' : 'Create'}</button>
                <button type="button" disabled={submitting} onClick={() => navigate(ROUTES.TEMPLATE_PERMISSIONS)} className="inline-flex items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 shadow hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-700">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </MainLayout>
    <SuccessModal isOpen={successState.open} onClose={handleSuccessClose} message={successState.message} title="Template Permission Created" type="success" autoClose duration={successState.duration} />
    </>
  );
};

export default TemplatePermissionCreate;
