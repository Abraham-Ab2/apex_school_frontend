import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useCreateHouseHold } from '../hooks/useHouseholdsQueries.js';
import ChurchAsyncSelect from '../components/churches/ChurchAsyncSelect.jsx';
import OfflineBadge from '../components/status/OfflineBadge.jsx';
import { ROUTES } from '../routes/routeConfig.js';
import SuccessModal from '../components/ui/SuccessModal.jsx';

export default function HouseHoldAdd() {
  const nav = useNavigate();
  const createMut = useCreateHouseHold();
  const [showSuccess, setShowSuccess] = useState(false);
  const [form, setForm] = useState({ church: '', head_of_household: '', village: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  // Church async select moved to reusable component

  const validate = () => {
    const e = {};
    if (!form.church) e.church = 'Required';
    if (!form.head_of_household.trim()) e.head_of_household = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (evt) => {
    evt.preventDefault();
    setSubmitError('');
    if (!validate()) return;
    const payload = { ...form };
    if (!payload.village) payload.village = null;
    payload.church = Number(payload.church);
    createMut.mutate(payload, {
      onSuccess: () => setShowSuccess(true),
      onError: (err) => {
        const data = err?.response?.data;
        if (data && typeof data === 'object') {
          setErrors(data);
          setSubmitError(data.detail || 'Create failed');
        } else {
          setSubmitError(err?.message || 'Create failed');
        }
      }
    });
  };

  return (
    <MainLayout title="Add Household" subtitle="Register a new household">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-primary-100 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm p-8 relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 opacity-[0.04] bg-[radial-gradient(circle_at_20%_20%,theme(colors.primary.400)_0,transparent_60%),radial-gradient(circle_at_80%_30%,theme(colors.secondary.400)_0,transparent_55%)]" />
          <div className="mb-8">
            <h2 className="text-lg font-semibold tracking-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500/15 via-secondary-500/15 to-accent-500/15 text-primary-600 dark:text-primary-300 ring-1 ring-primary-400/30 dark:ring-primary-500/30 backdrop-blur-sm">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>
              </span>
              Household Information
                {!navigator.onLine && <OfflineBadge className="ml-1" text="OFFLINE MODE" title="Working offline - will sync when online" variant="info" />}
            </h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Provide the required details below to register a new household.</p>
          </div>
          <form onSubmit={submit} className="space-y-6">
            <div className="space-y-1">
              <label className="block text-left text-[11px] font-semibold tracking-wide uppercase text-neutral-600 dark:text-neutral-300">Church<span className="text-red-500">*</span></label>
              <ChurchAsyncSelect
                value={form.church}
                onChange={(c)=> setForm(f=> ({ ...f, church: c ? c.id : '' }))}
                placeholder="Search church…"
              />
              {errors.church && <p className="text-xs text-red-600">{errors.church}</p>}
            </div>
            <div className="space-y-1">
              <label className="block text-left text-[11px] font-semibold tracking-wide uppercase text-neutral-600 dark:text-neutral-300">Head of Household<span className="text-red-500">*</span></label>
              <input value={form.head_of_household} onChange={e=> setForm(f=> ({...f, head_of_household: e.target.value}))} className="w-full rounded-md border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-800 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none focus:border-primary-400 dark:focus:border-primary-500" placeholder="Full name" />
              {errors.head_of_household && <p className="text-xs text-red-600">{errors.head_of_household}</p>}
            </div>
            <div className="space-y-1">
              <label className="block text-left text-[11px] font-semibold tracking-wide uppercase text-neutral-600 dark:text-neutral-300">Village</label>
              <input value={form.village} onChange={e=> setForm(f=> ({...f, village: e.target.value}))} className="w-full rounded-md border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-800 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none focus:border-primary-400 dark:focus:border-primary-500" placeholder="Village (optional)" />
              {errors.village && <p className="text-xs text-red-600">{errors.village}</p>}
            </div>
            {submitError && <div className="text-sm text-red-600">{submitError}</div>}
            <div className="pt-2 flex items-center gap-3">
              <button type="submit" disabled={createMut.isLoading} className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-primary-600 via-secondary-600 to-accent-600 hover:from-primary-500 hover:via-secondary-500 hover:to-accent-500 disabled:opacity-60 text-white text-sm font-medium px-5 py-2.5 shadow focus:outline-none focus:ring-2 focus:ring-primary-500">
                {createMut.isLoading && <span className="h-3 w-3 border-2 border-white/50 border-t-transparent rounded-full animate-spin"/>}
                Save Household
              </button>
              {!navigator.onLine && (
                <span className="text-[11px] text-amber-600 font-medium">Will sync automatically when online</span>
              )}
              <button type="button" onClick={()=> nav(ROUTES.HOUSEHOLDS)} className="inline-flex items-center gap-1.5 rounded-md bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 text-sm font-medium px-5 py-2.5 border border-neutral-300 dark:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-offset-neutral-800">Cancel</button>
              <div className="ml-auto text-[11px] text-neutral-500 dark:text-neutral-400 hidden sm:block">Fields marked * are required.</div>
            </div>
          </form>
        </div>
      </div>
      <SuccessModal
        isOpen={showSuccess}
        title="Household Created"
        message="Household was created successfully."
        onClose={() => { setShowSuccess(false); nav(ROUTES.HOUSEHOLDS); }}
        buttonText="Done"
      />
    </MainLayout>
  );
}
