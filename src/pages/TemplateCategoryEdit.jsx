import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { ROUTES } from '../routes/routeConfig.js';
import SuccessModal from '../components/ui/SuccessModal.jsx';

// Dedicated edit page for template categories (separate from detail view)
const TemplateCategoryEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ category: '', description: '', icon_class: '' });
  const [successOpen, setSuccessOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await templateCategoriesAPI.retrieve(id);
      setForm({ category: data.category || data.Category || '', description: data.description || '', icon_class: data.icon_class || 'fas fa-circle' });
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Failed to load category');
    } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setSaving(true); setError(null);
    try {
      await templateCategoriesAPI.update(id, { ...form }, 'PATCH');
      setSuccessMessage('Template category updated successfully.');
      setSuccessOpen(true);
    } catch (e2) {
      setError(e2?.response?.data || e2.message || 'Update failed');
    } finally { setSaving(false); }
  };

  const handleSuccessClose = () => {
    setSuccessOpen(false);
    navigate(ROUTES.TEMPLATE_CATEGORIES);
  };

  return (
  <MainLayout title={`Edit Template Category`}>
      <div className="mx-auto w-full max-w-2xl px-3 py-4">
        <div className="rounded-xl border border-neutral-200 bg-white shadow dark:border-neutral-700 dark:bg-neutral-800">
          <div className="px-5 py-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
              Edit Category
              {loading && <span className="inline-flex items-center gap-1 text-xs font-normal text-neutral-500"><span className="h-3 w-3 animate-spin rounded-full border-2 border-neutral-300 border-t-primary-500" />Loading</span>}
            </h2>
            <button
              onClick={() => navigate(ROUTES.TEMPLATE_CATEGORIES_DETAIL.replace(':id', id))}
              className="px-3 py-1.5 rounded-md text-xs font-medium bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-800 dark:text-neutral-100 transition"
            >Back</button>
          </div>
          <div className="px-5 pb-6">
            {error && <div className="mb-4 rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{String(error)}</div>}
            <form onSubmit={save} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Category</label>
                <input
                  type="text"
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Icon Class</label>
                <input
                  type="text"
                  value={form.icon_class}
                  onChange={e => setForm(f => ({ ...f, icon_class: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100"
                />
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Preview: <i className={form.icon_class}></i></p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving || loading}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2 text-sm font-medium text-white shadow hover:bg-primary-700 disabled:opacity-50"
                >
                  {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-200 border-t-white" />}
                  Save Changes
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => navigate(ROUTES.TEMPLATE_CATEGORIES_DETAIL.replace(':id', id))}
                  className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 py-2 text-sm font-medium text-neutral-700 shadow hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-700"
                >Cancel</button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <SuccessModal
        isOpen={successOpen}
        message={successMessage}
        onClose={handleSuccessClose}
        autoClose={true}
        duration={2200}
        title="Success"
        type="success"
      />
    </MainLayout>
  );
};

export default TemplateCategoryEdit;
