import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useCreateEducationLevel } from '../hooks/useEducationLevels.js';
import { ROUTES } from '../routes/routeConfig.js';

export default function EducationLevelCreate() {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const mut = useCreateEducationLevel();
  const navigate = useNavigate();

  const onSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
  mut.mutate({ name, short_name: shortName || undefined }, { onSuccess: (res) => {
      const id = res?.id;
      navigate(id ? ROUTES.EDUCATION_LEVELS_LIST : ROUTES.EDUCATION_LEVELS_LIST);
    }});
  };

  return (
    <MainLayout title="New Education Level">
      <form onSubmit={onSubmit} className="max-w-md space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Name</label>
          <input value={name} onChange={e=>setName(e.target.value)} className="border rounded w-full px-3 py-2" placeholder="e.g. Primary" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Short Name (optional)</label>
          <input value={shortName} onChange={e=>setShortName(e.target.value)} maxLength={10} className="border rounded w-full px-3 py-2" placeholder="Primary" />
          <p className="text-xs text-slate-500 mt-1">If left blank, it will be auto-derived.</p>
        </div>
        <button disabled={mut.isLoading} className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50">Create</button>
      </form>
    </MainLayout>
  );
}
