import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { ROUTES } from '../routes/routeConfig.js';
import SuccessModal from '../components/ui/SuccessModal.jsx';

const TemplateCategoryCreate = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ category: '', description: '', icon_class: 'fas fa-users' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successState, setSuccessState] = useState({ open: false, message: '', nextPath: null, duration: 1800 });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setError(null);
    try {
      const payload = { category: form.category.trim(), description: form.description.trim(), icon_class: form.icon_class.trim() };
      const created = await templateCategoriesAPI.create(payload);
      setSuccessState({ open: true, message: `Template category ${created?.category || payload.category} created successfully`, nextPath: ROUTES.TEMPLATE_CATEGORIES });
    } catch (e) {
      const msg = e?.response?.data || e.message || 'Failed to create template category';
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally { setSubmitting(false); }
  };

  const handleSuccessClose = () => {
    const next = successState.nextPath; setSuccessState(s => ({ ...s, open: false })); if (next) navigate(next);
  };

  return (
    <>
    <MainLayout title="Create Template Category">
      <div className="mx-auto w-full max-w-2xl px-3 py-4">
        <div className="rounded-xl border border-neutral-200 bg-white shadow dark:border-neutral-700 dark:bg-neutral-800">
          <div className="px-5 py-4">
            <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">New Template Category</h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">Define a logical grouping for template permissions. * required.</p>
          </div>
          <div className="px-5 pb-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && <div className="rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{error}</div>}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Category <span className="text-red-600">*</span></label>
                <input type="text" required value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" placeholder="e.g. security" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Description <span className="text-red-600">*</span></label>
                <input type="text" required value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" placeholder="Unique concise description" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Icon Class</label>
                <input type="text" value={form.icon_class} onChange={e => setForm(f => ({ ...f, icon_class: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" placeholder="fas fa-users" />
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">FontAwesome class (shown as <i className={form.icon_class}></i>)</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={submitting} className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-primary-700 disabled:opacity-60">
                  {submitting && <svg className="-ml-1 mr-2 h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>}
                  Create
                </button>
                <button type="button" onClick={() => navigate(ROUTES.TEMPLATE_CATEGORIES)} disabled={submitting} className="inline-flex items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 shadow hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-700">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </MainLayout>
    <SuccessModal isOpen={successState.open} onClose={handleSuccessClose} message={successState.message} title="Template Category Created" type="success" autoClose duration={successState.duration} />
    </>
  );
};

export default TemplateCategoryCreate;
