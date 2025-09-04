import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useChurch } from '../hooks/useChurchesQueries.js';
import { generateRoute, ROUTES } from '../routes/routeConfig.js';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useDeleteChurch } from '../hooks/useChurchesQueries.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';

export default function ChurchDetail() {
  const { id } = useParams();
  const { data, isLoading, error } = useChurch(id);
  const deleteMut = useDeleteChurch(id);
  const nav = useNavigate();
  const [showDelete, setShowDelete] = useState(false);

  if (isLoading) return <MainLayout title="Church Details"><div className="p-6 text-sm text-neutral-600 dark:text-neutral-300">Loading...</div></MainLayout>;
  if (error) return <MainLayout title="Church Details"><div className="p-6 text-sm text-red-600">Error loading church</div></MainLayout>;
  if (!data) return <MainLayout title="Church Details"><div className="p-6 text-sm text-neutral-600 dark:text-neutral-300">Not found</div></MainLayout>;

  // Build embeddable map URL prioritizing coordinates if present.
  const buildEmbedMapUrl = (lat, lng, fallbackQuery) => {
    if (lat != null && lng != null && lat !== '' && lng !== '' && !isNaN(lat) && !isNaN(lng)) {
      const latNum = Number(lat); const lngNum = Number(lng);
      if (isFinite(latNum) && isFinite(lngNum)) return `https://www.google.com/maps?q=${latNum},${lngNum}&output=embed`;
    }
    if (fallbackQuery) return `https://www.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&output=embed`;
    return null;
  };
  const embedMapUrl = buildEmbedMapUrl(data.latitude, data.longitude, data.location_line || data.name);

  return (
    <MainLayout title={data.name || 'Church Details'} subtitle={data.abbreviation || undefined}>
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header Actions */}
        <HeaderWithExtendedName name={data.name}>
          <div className="flex flex-wrap gap-2">
            <Link to={generateRoute(ROUTES.CHURCHES_EDIT, { id: data.id })} className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-xs font-medium px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5" /><path strokeLinecap="round" strokeLinejoin="round" d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" /></svg>
              Edit
            </Link>
            <button
              type="button"
              onClick={()=> setShowDelete(true)}
              disabled={deleteMut.isLoading}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-xs font-medium px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1 disabled:opacity-60"
            >
              {deleteMut.isLoading ? (
                <span className="h-3 w-3 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M9 6V4h6v2m2 0v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6h10Z"/></svg>
              )}
              Delete
            </button>
            <Link to={ROUTES.CHURCHES} className="inline-flex items-center gap-1.5 rounded-md bg-neutral-100 hover:bg-neutral-200 active:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 px-3 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-1 dark:focus:ring-offset-neutral-800">Back</Link>
          </div>
        </HeaderWithExtendedName>

        {/* Overview Card */}
        <div className="rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-wide text-neutral-700 dark:text-neutral-200 uppercase">Overview</h3>
          </div>
          <div className="pb-2"></div>
          {data.photo_url ? (
            <div className="px-6 pt-6">
              <img
                src={data.photo_url}
                alt={data.name}
                className="w-full max-h-96 object-cover rounded-xl ring-1 ring-primary-200 dark:ring-primary-700 shadow-sm"
              />
            </div>
          ) : (
            <div className="px-6 pt-6">
              <div className="w-full h-40 flex items-center justify-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-600 text-[11px] text-neutral-400">No Photo</div>
            </div>
          )}
          <div className="px-6 pb-6 pt-6 grid gap-x-10 gap-y-2 sm:grid-cols-2 xl:grid-cols-3 text-sm">
            <DetailField label="Name" value={data.name} />
            <DetailField label="Country" value={data.country} />
            <DetailField label="Established" value={data.establishment_date || '—'} />
            <DetailField label="District" value={data.district || '—'} />
            <DetailField label="County" value={data.county || '—'} />
            <DetailField label="Sub County" value={data.sub_county || '—'} />
            <DetailField label="Parish" value={data.parish || '—'} />
            <DetailField label="Village" value={data.village || '—'} />
            <DetailField label="Abbreviation" value={data.abbreviation || '—'} />
            <DetailField label="Latitude" value={data.latitude ?? '—'} />
            <DetailField label="Longitude" value={data.longitude ?? '—'} />
            <DetailField label="Created" value={new Date(data.created_at).toLocaleDateString()} />
            <DetailField label="Updated" value={new Date(data.updated_at).toLocaleDateString()} />
            {/* Google Maps link removed; map now based solely on coordinates / location string */}
          </div>
        </div>

        {/* Location Map Card */}
        <div className="rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-wide text-neutral-700 dark:text-neutral-200 uppercase">Location Map</h3>
          </div>
          <div className="px-6 py-5">
      {embedMapUrl ? (
              <div className="w-full aspect-[4/3] sm:aspect-video rounded-lg ring-1 ring-primary-200 dark:ring-primary-700 overflow-hidden bg-neutral-100 dark:bg-neutral-700">
                <iframe
                  title="Google Map"
          src={embedMapUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            ) : (
  <p className="text-sm text-neutral-500 dark:text-neutral-400">No coordinates available for map.</p>
            )}
          </div>
        </div>
      </div>
      <ConfirmationModal
        isOpen={showDelete}
        title="Delete Church"
        message="Are you sure you want to delete"
        userName={`${data.name} Church`}
        confirmText="Delete"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
        onClose={()=> setShowDelete(false)}
        onConfirm={()=> deleteMut.mutate(undefined, { onSuccess: () => nav(ROUTES.CHURCHES) })}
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

function HeaderWithExtendedName({ name, children }) {
  const SUFFIX = ' Apex School Community Worship Center Church';
  const extended = !name ? 'Apex School Community Worship Center Church' : (name.includes('Apex School Community Worship Center Church') ? name : name + SUFFIX);
  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-gradient-to-r from-primary-50 via-white to-white dark:from-neutral-800 dark:via-neutral-800 dark:to-neutral-800 shadow-sm px-5 py-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
  <div className="space-y-2 min-w-0">
          <h1
            className="text-xl sm:text-2xl font-bold leading-snug text-neutral-900 dark:text-neutral-100 tracking-tight break-words"
            title={extended}
          >
            {extended}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          {children}
        </div>
      </div>
    </div>
  );
}
