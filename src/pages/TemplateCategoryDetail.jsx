import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { ROUTES } from '../routes/routeConfig.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';

const TemplateCategoryDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ category: '', description: '', icon_class: '' });
  const [saving, setSaving] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
  try { const data = await templateCategoriesAPI.retrieve(id); setItem(data); setForm({ category: data.category || data.Category, description: data.description, icon_class: data.icon_class }); }
    catch (e) { setError(e?.response?.data?.detail || e.message || 'Failed to load'); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setSaving(true); setError(null);
    try { await templateCategoriesAPI.update(id, form, 'PATCH'); await load(); setEdit(false); }
    catch (e2) { setError(e2?.response?.data || e2.message || 'Update failed'); }
    finally { setSaving(false); }
  };

  const performDelete = async () => {
    try { await templateCategoriesAPI.delete(id); navigate(ROUTES.TEMPLATE_CATEGORIES); }
    catch (e) { alert(e?.message || 'Delete failed'); }
  };

  const createdFormatted = useMemo(() => item?.created_at ? new Date(item.created_at).toLocaleString() : '—', [item]);
  const updatedFormatted = useMemo(() => item?.updated_at ? new Date(item.updated_at).toLocaleString() : '—', [item]);
  const permissions = item?.permissions || [];
  const permissionsCount = item?.permissions_count ?? permissions.length;

  return (
    <MainLayout title={item ? (item.label || item.category || item.Category) : 'Template Category'}>
      <div className="mx-auto w-full max-w-3xl px-3 py-4">
        {loading && <p className="text-sm text-neutral-500">Loading...</p>}
        {error && <div className="mb-4 rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{String(error)}</div>}
        {!loading && item && (
          <div className="rounded-xl border border-neutral-200 bg-white shadow dark:border-neutral-700 dark:bg-neutral-800">
            <div className="flex items-start justify-between px-5 py-4 gap-4">
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                  <i className={item.icon_class}></i>{item.label || item.category || item.Category}
                  {permissionsCount != null && (
                    <span className="ml-2 inline-flex items-center rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700 dark:bg-primary-600/20 dark:text-primary-300">{permissionsCount} permissions</span>
                  )}
                </h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{item.description}</p>
              </div>
              {!edit && (
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => navigate(ROUTES.TEMPLATE_CATEGORIES)}
                    className="rounded-md bg-neutral-200 text-neutral-800 px-3 py-2 text-sm font-medium shadow hover:bg-neutral-300 dark:bg-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-600"
                  >Back to List</button>
                  <button onClick={() => setEdit(true)} className="rounded-md bg-primary-600 text-white px-3 py-2 text-sm font-medium shadow hover:bg-primary-700">Edit</button>
                  <button onClick={() => setDeleteModal(true)} className="rounded-md bg-red-600 text-white px-3 py-2 text-sm font-medium shadow hover:bg-red-700">Delete</button>
                </div>
              )}
            </div>
            {edit && (
              <form onSubmit={save} className="px-5 pb-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Category</label>
                  <input type="text" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Description</label>
                  <input type="text" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Icon Class</label>
                  <input type="text" value={form.icon_class} onChange={e => setForm(f => ({ ...f, icon_class: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={saving} className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-primary-700 disabled:opacity-60">{saving ? 'Saving...' : 'Save'}</button>
                  <button type="button" disabled={saving} onClick={() => { setEdit(false); setForm({ category: item.category || item.Category, description: item.description, icon_class: item.icon_class }); }} className="inline-flex items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 shadow hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-700">Cancel</button>
                </div>
              </form>
            )}
            {!edit && (
              <div className="px-5 pb-6 space-y-8">
                {/* Metadata Section */}
                <section>
                  <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Metadata</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                      <p className="text-neutral-500 dark:text-neutral-400">Category (raw)</p>
                      <p className="font-medium text-neutral-800 dark:text-neutral-200">{item.category || item.Category}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                      <p className="text-neutral-500 dark:text-neutral-400">Label</p>
                      <p className="font-medium text-neutral-800 dark:text-neutral-200">{item.label}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                      <p className="text-neutral-500 dark:text-neutral-400">Icon Class</p>
                      <p className="font-medium flex items-center gap-2 text-neutral-800 dark:text-neutral-200"><i className={item.icon_class}></i><code className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-700 text-xs">{item.icon_class}</code></p>
                    </div>
                    <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                      <p className="text-neutral-500 dark:text-neutral-400">Created</p>
                      <p className="font-medium text-neutral-800 dark:text-neutral-200">{createdFormatted}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                      <p className="text-neutral-500 dark:text-neutral-400">Updated</p>
                      <p className="font-medium text-neutral-800 dark:text-neutral-200">{updatedFormatted}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                      <p className="text-neutral-500 dark:text-neutral-400">Permissions Count</p>
                      <p className="font-medium text-neutral-800 dark:text-neutral-200">{permissionsCount}</p>
                    </div>
                  </div>
                </section>
                {/* Permissions Section */}
                <section>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Permissions</h3>
                    {permissionsCount > 0 && (
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">Showing {permissions.length} items</span>
                    )}
                  </div>
                  {permissionsCount === 0 && (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">No permissions in this category yet.</p>
                  )}
                  {permissionsCount > 0 && (
                    <ul className="divide-y divide-neutral-200 dark:divide-neutral-700 rounded-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden bg-neutral-50 dark:bg-neutral-900/40">
                      {permissions.map(p => (
                        <li key={p.id} className="p-3 flex items-center justify-between hover:bg-white dark:hover:bg-neutral-800/60 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-100 text-primary-700 dark:bg-primary-600/20 dark:text-primary-300 text-sm"><i className={p.icon_class}></i></span>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100 truncate">{p.label}</p>
                              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">{p.url_name}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => navigate(ROUTES.TEMPLATE_PERMISSIONS_DETAIL.replace(':id', p.id))}
                              className="text-xs font-medium rounded-md bg-neutral-200 px-2.5 py-1 text-neutral-700 hover:bg-neutral-300 dark:bg-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-600"
                            >View</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmationModal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        title="Delete Template Category"
        message={`Are you sure you want to delete this template category? This cannot be undone.`}
        onConfirm={performDelete}
        confirmText="Delete"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      />
    </MainLayout>
  );
};

export default TemplateCategoryDetail;
