import React, { useEffect, useState, useCallback, useMemo } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templatePermissionsAPI } from '../api/templatePermissions.js';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { operationalTimesAPI } from '../api/operationalTimes.js';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../routes/routeConfig.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';

const TemplatePermissionDetail = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ url_name: '', label: '', category_id: '', icon_class: '' });
  const [saving, setSaving] = useState(false);
  const [opTime, setOpTime] = useState(null);
  const [opForm, setOpForm] = useState({ start_time: '08:00', end_time: '17:00', is_active: true });
  const [opSaving, setOpSaving] = useState(false);
  const [showOpEditor, setShowOpEditor] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await templatePermissionsAPI.retrieve(id);
      setItem(data);
      setForm({ url_name: data.url_name, label: data.label, category_id: data.category?.id || '', icon_class: data.icon_class });
      const cats = await (templateCategoriesAPI.list ? templateCategoriesAPI.list() : templateCategoriesAPI.choices());
      setCategories(Array.isArray(cats) ? cats : (cats.results || []));
      // Load operational time
      try {
        const ot = await operationalTimesAPI.byPermission(id);
        if (ot && (ot.id || ot.operational_time)) {
          const resolved = ot.id ? ot : ot.operational_time; // backend variant fallback
          setOpTime(resolved);
          setOpForm({
            start_time: resolved.start_time?.slice(0,5) || '08:00',
            end_time: resolved.end_time?.slice(0,5) || '17:00',
            is_active: resolved.is_active,
          });
        } else {
          setOpTime(null);
        }
      } catch {
        setOpTime(null);
      }
    } catch (e) { setError(e?.response?.data?.detail || e.message || 'Failed to load'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  // Auto-enter edit mode if query param edit=1
  useEffect(() => {
    if (searchParams.get('edit') === '1') setEdit(true);
  }, [searchParams]);

  const save = async (e) => {
    e.preventDefault(); setSaving(true); setError(null);
    try { await templatePermissionsAPI.update(id, { ...form, category_id: Number(form.category_id) }, 'PATCH'); await load(); setEdit(false); }
    catch (e2) { setError(e2?.response?.data || e2.message || 'Update failed'); }
    finally { setSaving(false); }
  };

  const performDelete = async () => { try { await templatePermissionsAPI.delete(id); navigate(ROUTES.TEMPLATE_PERMISSIONS); } catch (e) { alert(e?.message || 'Delete failed'); } };

  const saveOperationalTime = async (e) => {
    e.preventDefault(); setOpSaving(true);
    try {
      if (opTime && opTime.id) {
        await operationalTimesAPI.update(opTime.id, { ...opForm });
      } else {
        const created = await operationalTimesAPI.create({ template_permission_id: Number(id), ...opForm });
        setOpTime(created);
      }
      await load();
      setShowOpEditor(false);
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to save operational time');
    } finally { setOpSaving(false); }
  };

  const deleteOperationalTime = async () => {
    if (!opTime?.id) return;
    if (!window.confirm('Delete operational time?')) return;
  try { await operationalTimesAPI.delete(opTime.id); await load(); } catch { alert('Delete failed'); }
  };

  const createdFormatted = useMemo(() => item?.created_at ? new Date(item.created_at).toLocaleString() : '—', [item]);
  const updatedFormatted = useMemo(() => item?.updated_at ? new Date(item.updated_at).toLocaleString() : '—', [item]);
  return (
    <MainLayout title={item ? item.label : 'Template Permission'}>
      <div className="mx-auto w-full max-w-3xl px-3 py-4">
        {loading && <p className="text-sm text-neutral-500">Loading...</p>}
        {error && <div className="mb-4 rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{String(error)}</div>}
        {!loading && item && (
          <div className="rounded-xl border border-neutral-200 bg-white shadow dark:border-neutral-700 dark:bg-neutral-800">
            <div className="flex items-start justify-between px-5 py-4 gap-4">
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                  <i className={item.icon_class}></i>{item.label}
                  <span className="ml-2 inline-flex items-center rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700 dark:bg-primary-600/20 dark:text-primary-300">Permission</span>
                </h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300"><span className="font-medium">URL Name:</span> {item.url_name}</p>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300"><span className="font-medium">Category:</span> {item.category?.label || item.category?.category}</p>
              </div>
              {!edit && (
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => navigate(ROUTES.TEMPLATE_PERMISSIONS)} className="rounded-md bg-neutral-200 text-neutral-800 px-3 py-2 text-sm font-medium shadow hover:bg-neutral-300 dark:bg-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-600">Back to List</button>
                  <button onClick={() => setEdit(true)} className="rounded-md bg-primary-600 text-white px-3 py-2 text-sm font-medium shadow hover:bg-primary-700">Edit</button>
                  <button onClick={() => setDeleteModal(true)} className="rounded-md bg-red-600 text-white px-3 py-2 text-sm font-medium shadow hover:bg-red-700">Delete</button>
                </div>
              )}
            </div>
            {edit && (
              <form onSubmit={save} className="px-5 pb-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">URL Name</label>
                  <input type="text" value={form.url_name} onChange={e => setForm(f => ({ ...f, url_name: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Label</label>
                  <input type="text" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Category</label>
                  <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100">
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.label || c.category || c.Category}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">Icon Class</label>
                  <input type="text" value={form.icon_class} onChange={e => setForm(f => ({ ...f, icon_class: e.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={saving} className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-primary-700 disabled:opacity-60">{saving ? 'Saving...' : 'Save'}</button>
                  <button type="button" disabled={saving} onClick={() => { setEdit(false); setForm({ url_name: item.url_name, label: item.label, category_id: item.category?.id || '', icon_class: item.icon_class }); }} className="inline-flex items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 shadow hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-700">Cancel</button>
                </div>
              </form>
            )}
            {/* Metadata Section (view mode) */}
            {!edit && (
              <div className="px-5 pb-6 border-t border-neutral-200 dark:border-neutral-700">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Metadata</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                    <p className="text-neutral-500 dark:text-neutral-400">Icon</p>
                    <p className="font-medium flex items-center gap-2 text-neutral-800 dark:text-neutral-200"><i className={item.icon_class}></i><code className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-700 text-xs">{item.icon_class}</code></p>
                  </div>
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                    <p className="text-neutral-500 dark:text-neutral-400">Category Label</p>
                    <p className="font-medium text-neutral-800 dark:text-neutral-200">{item.category?.label || '—'}</p>
                  </div>
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                    <p className="text-neutral-500 dark:text-neutral-400">Created</p>
                    <p className="font-medium text-neutral-800 dark:text-neutral-200">{createdFormatted}</p>
                  </div>
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3 bg-neutral-50 dark:bg-neutral-900/40">
                    <p className="text-neutral-500 dark:text-neutral-400">Updated</p>
                    <p className="font-medium text-neutral-800 dark:text-neutral-200">{updatedFormatted}</p>
                  </div>
                </div>
              </div>
            )}
            {/* Operational Time Section */}
            <div className="border-t border-neutral-200 dark:border-neutral-700 px-5 py-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-primary-600 dark:bg-primary-700 dark:text-primary-100 text-xs">OT</span>
                  Operational Time
                </h3>
                {!showOpEditor && (
                  <div className="flex gap-2">
                    <button onClick={() => setShowOpEditor(true)} className="rounded-md bg-neutral-200 dark:bg-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-100 hover:bg-neutral-300 dark:hover:bg-neutral-600">{opTime ? 'Edit' : 'Add'}</button>
                    {opTime && <button onClick={deleteOperationalTime} className="rounded-md bg-red-600 text-white px-2.5 py-1.5 text-xs font-medium hover:bg-red-700">Remove</button>}
                  </div>
                )}
              </div>
              {!showOpEditor && (
                <div className="text-xs text-neutral-600 dark:text-neutral-300">
                  {opTime ? (
                    <div className="flex flex-col gap-1">
                      <p><span className="font-medium">Active:</span> {opTime.is_active ? 'Yes' : 'No'}</p>
                      <p><span className="font-medium">Window:</span> {opTime.start_time?.slice(0,5)} - {opTime.end_time?.slice(0,5)}</p>
                      {opTime.created_at && <p><span className="font-medium">Created:</span> {new Date(opTime.created_at).toLocaleString()}</p>}
                      {opTime.updated_at && <p><span className="font-medium">Updated:</span> {new Date(opTime.updated_at).toLocaleString()}</p>}
                    </div>
                  ) : <p>No operational time defined.</p>}
                </div>
              )}
              {showOpEditor && (
                <form onSubmit={saveOperationalTime} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">Start Time</label>
                      <input type="time" value={opForm.start_time} onChange={e => setOpForm(f => ({ ...f, start_time: e.target.value }))} className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-xs focus:border-primary-500 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" required />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">End Time</label>
                      <input type="time" value={opForm.end_time} onChange={e => setOpForm(f => ({ ...f, end_time: e.target.value }))} className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-xs focus:border-primary-500 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100" required />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="is_active" checked={opForm.is_active} onChange={e => setOpForm(f => ({ ...f, is_active: e.target.checked }))} className="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500" />
                    <label htmlFor="is_active" className="text-xs font-medium text-neutral-700 dark:text-neutral-300">Active</label>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button type="submit" disabled={opSaving} className="rounded-md bg-primary-600 text-white px-3 py-1.5 text-xs font-medium shadow hover:bg-primary-700 disabled:opacity-60">{opSaving ? 'Saving...' : 'Save'}</button>
                    <button type="button" onClick={() => { setShowOpEditor(false); setOpForm({ start_time: opTime?.start_time?.slice(0,5) || '08:00', end_time: opTime?.end_time?.slice(0,5) || '17:00', is_active: opTime?.is_active ?? true }); }} className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-700">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
      <ConfirmationModal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete Template Permission" message="Are you sure you want to delete this template permission? This cannot be undone." onConfirm={performDelete} confirmText="Delete" confirmButtonClass="bg-red-600 hover:bg-red-700" />
    </MainLayout>
  );
};

export default TemplatePermissionDetail;
