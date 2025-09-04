import React from 'react';
import { useParams, Link } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useEducationLevel } from '../hooks/useEducationLevels.js';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';

export default function EducationLevelDetail() {
  const { id } = useParams();
  const { data, isLoading, error } = useEducationLevel(id);
  if (isLoading) return <MainLayout title="Education Level">Loading...</MainLayout>;
  if (error) return <MainLayout title="Education Level">Error loading</MainLayout>;
  if (!data) return <MainLayout title="Education Level">Not found</MainLayout>;
  return (
    <MainLayout title={data.name}>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">{data.name}</h2>
          <Link to={generateRoute(ROUTES.EDUCATION_LEVELS_EDIT, { id: data.id })} className="px-3 py-1 bg-blue-600 text-white rounded text-sm">Edit</Link>
        </div>
        <div className="bg-white shadow rounded p-4 divide-y">
          <div className="py-2 flex justify-between"><span className="font-medium">Name</span><span>{data.name}</span></div>
          <div className="py-2 flex justify-between"><span className="font-medium">Short</span><span>{data.short_name}</span></div>
          <div className="py-2 flex justify-between"><span className="font-medium">Created</span><span>{new Date(data.created_at).toLocaleString()}</span></div>
          <div className="py-2 flex justify-between"><span className="font-medium">Updated</span><span>{new Date(data.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
    </MainLayout>
  );
}
