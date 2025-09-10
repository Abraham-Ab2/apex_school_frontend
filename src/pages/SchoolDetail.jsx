import React from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useSchool } from '../hooks/useSchoolsQueries.js';
import { useParams, Link } from 'react-router-dom';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';

export default function SchoolDetail() {
  const { id } = useParams();
  const { data, isLoading, error } = useSchool(id);

  return (
    <MainLayout title="School Details">
      {isLoading ? (
        <div className="p-6 text-sm text-neutral-600 dark:text-neutral-300">Loading...</div>
      ) : error ? (
        <div className="p-6 text-sm text-red-600">Failed to load</div>
      ) : !data ? (
        <div className="p-6 text-sm text-neutral-600 dark:text-neutral-300">Not found</div>
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-gradient-to-r from-primary-50 via-white to-white dark:from-neutral-800 dark:via-neutral-800 dark:to-neutral-800 shadow-sm px-5 py-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h1 className="text-xl sm:text-2xl font-bold leading-snug text-neutral-900 dark:text-neutral-100 tracking-tight break-words">{data.name}</h1>
              <div className="flex flex-wrap gap-2">
                <Link to={generateRoute(ROUTES.SCHOOLS_EDIT, { id: data.id })} className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-xs font-medium px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1">Edit</Link>
                <Link to={ROUTES.SCHOOLS} className="inline-flex items-center gap-1.5 rounded-md bg-neutral-100 hover:bg-neutral-200 active:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 px-3 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-1">Back</Link>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-700">
              <h3 className="text-sm font-semibold tracking-wide text-neutral-700 dark:text-neutral-200 uppercase">Overview</h3>
            </div>
            <div className="px-6 py-6 grid gap-x-10 gap-y-3 sm:grid-cols-2 text-sm">
              <DetailField label="District" value={data.district || '—'} />
              <DetailField label="Location" value={data.location || '—'} />
              <DetailField label="Phone" value={data.contact_phone || '—'} />
              <DetailField label="Email" value={data.email || '—'} />
              <DetailField label="Created" value={data.created_at ? new Date(data.created_at).toLocaleDateString() : '—'} />
              <DetailField label="Updated" value={data.updated_at ? new Date(data.updated_at).toLocaleDateString() : '—'} />
            </div>
          </div>
        </div>
      )}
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
