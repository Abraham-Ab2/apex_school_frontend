import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useHouseHold, useDeleteHouseHold } from '../hooks/useHouseholdsQueries.js';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';

export default function HouseHoldDetail() {
  const { id } = useParams();
  const { data, isLoading, error } = useHouseHold(id);
  const deleteMut = useDeleteHouseHold();
  const nav = useNavigate();
  const [showDelete, setShowDelete] = useState(false);

  if (isLoading) return <MainLayout title="Household Details"><div className="p-6 text-sm text-neutral-600 dark:text-neutral-300">Loading...</div></MainLayout>;
  if (error) return <MainLayout title="Household Details"><div className="p-6 text-sm text-red-600">Error loading household</div></MainLayout>;
  if (!data) return <MainLayout title="Household Details"><div className="p-6 text-sm text-neutral-600 dark:text-neutral-300">Not found</div></MainLayout>;

  return (
    <MainLayout title={data.head_of_household || 'Household'} subtitle={data.hh_number}>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-gradient-to-r from-primary-50 via-white to-white dark:from-neutral-800 dark:via-neutral-800 dark:to-neutral-800 shadow-sm px-5 py-5 flex flex-col lg:flex-row gap-5 lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100">{data.head_of_household}</h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-300">Household Number: {data.hh_number || '—'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={generateRoute(ROUTES.HOUSEHOLDS_EDIT, { id: data.id })} className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-xs font-medium px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1">Edit</Link>
            <button type="button" onClick={()=> setShowDelete(true)} disabled={deleteMut.isLoading} className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-xs font-medium px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1 disabled:opacity-60">
              {deleteMut.isLoading ? <span className="h-3 w-3 border-2 border-white/60 border-t-transparent rounded-full animate-spin"/> : 'Delete'}
            </button>
            <Link to={ROUTES.HOUSEHOLDS} className="inline-flex items-center gap-1.5 rounded-md bg-neutral-100 hover:bg-neutral-200 active:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 px-3 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-1 dark:focus:ring-offset-neutral-800">Back</Link>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-wide text-neutral-700 dark:text-neutral-200 uppercase">Overview</h3>
          </div>
          <div className="px-6 py-6 grid gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <DetailField label="Head" value={data.head_of_household || '—'} />
            <DetailField label="HH Number" value={data.hh_number || '—'} />
            <DetailField label="Church" value={data.church_name || data.church || '—'} />
            <DetailField label="Village" value={data.village || '—'} />
            <DetailField label="Created" value={new Date(data.created_at).toLocaleDateString()} />
            <DetailField label="Updated" value={new Date(data.updated_at).toLocaleDateString()} />
          </div>
        </div>
      </div>
      <ConfirmationModal
        isOpen={showDelete}
        title="Delete Household"
        message="Are you sure you want to delete"
        userName={data.head_of_household}
        confirmText="Delete"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
        onClose={()=> setShowDelete(false)}
        onConfirm={()=> deleteMut.mutate(id, { onSuccess: () => nav(ROUTES.HOUSEHOLDS) })}
      />
    </MainLayout>
  );
}

function DetailField({ label, value }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-[11px] font-bold tracking-wide text-neutral-700 dark:text-neutral-300 uppercase whitespace-nowrap">{label}:</span>
      <span className="text-neutral-800 dark:text-neutral-100 break-words">{value}</span>
    </div>
  );
}
