import React from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAcademicYear, useDeleteAcademicYear } from '../hooks/useAcademicYearsQueries.js';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';

export default function AcademicYearDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data, isLoading, error } = useAcademicYear(id);
  const del = useDeleteAcademicYear();
  if (isLoading) return <MainLayout title="Academic Year">Loading...</MainLayout>;
  if (error) return <MainLayout title="Academic Year">Error loading</MainLayout>;
  if (!data) return <MainLayout title="Academic Year">Not found</MainLayout>;
  return (
    <MainLayout title={`Academic Year: ${data.name}`}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-gradient-to-r from-primary-50 via-white to-white dark:from-neutral-800 dark:via-neutral-800 dark:to-neutral-800 shadow-sm px-5 py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-xl sm:text-2xl font-bold leading-snug text-neutral-900 dark:text-neutral-100 tracking-tight break-words">{data.name}</h1>
            <div className="flex flex-wrap gap-2">
              <Link to={generateRoute(ROUTES.ACADEMIC_YEARS_EDIT, { id: data.id })} className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-xs font-medium px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1">Edit</Link>
              <button onClick={async()=>{ if (confirm('Delete this academic year?')) { await del.mutateAsync(data.id); nav(ROUTES.ACADEMIC_YEARS); } }} className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-xs font-medium px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1">Delete</button>
              <Link to={ROUTES.ACADEMIC_YEARS} className="inline-flex items-center gap-1.5 rounded-md bg-neutral-100 hover:bg-neutral-200 active:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 px-3 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-1">Back</Link>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-700">
            <h3 className="text-sm font-semibold tracking-wide text-neutral-700 dark:text-neutral-200 uppercase">Overview</h3>
          </div>
          <div className="px-6 py-6 grid gap-x-10 gap-y-3 sm:grid-cols-2 text-sm">
            <DetailField label="School" value={data.school_name || data.school} />
            <DetailField label="Start" value={data.start_date} />
            <DetailField label="End" value={data.end_date} />
            <DetailField label="Active" value={data.is_active ? 'Yes' : 'No'} />
            <DetailField label="Created" value={data.created_at ? new Date(data.created_at).toLocaleString() : '—'} />
            <DetailField label="Updated" value={data.updated_at ? new Date(data.updated_at).toLocaleString() : '—'} />
          </div>
        </div>
      </div>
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
