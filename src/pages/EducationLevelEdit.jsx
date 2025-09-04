import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useEducationLevel, useUpdateEducationLevel } from '../hooks/useEducationLevels.js';
import { ROUTES } from '../routes/routeConfig.js';

export default function EducationLevelEdit() {
  const { id } = useParams();
  const { data, isLoading, error } = useEducationLevel(id);
  const mut = useUpdateEducationLevel(id);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');

  useEffect(() => { if (data?.name) setName(data.name); if (data?.short_name) setShortName(data.short_name); }, [data]);

  const onSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
  mut.mutate({ name, short_name: shortName || undefined }, { onSuccess: () => navigate(ROUTES.EDUCATION_LEVELS_LIST) });
  };

  if (isLoading) return <MainLayout title="Edit Education Level">Loading...</MainLayout>;
  if (error) return <MainLayout title="Edit Education Level">Error loading</MainLayout>;

  return (
    <MainLayout title={`Edit: ${data?.name || ''}`}>
      <form onSubmit={onSubmit} className="max-w-md space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Name</label>
          <input value={name} onChange={e=>setName(e.target.value)} className="border rounded w-full px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Short Name</label>
          <input value={shortName} onChange={e=>setShortName(e.target.value)} maxLength={10} className="border rounded w-full px-3 py-2" />
        </div>
        <button disabled={mut.isLoading} className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50">Save</button>
      </form>
    </MainLayout>
  );
}
