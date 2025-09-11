import React, { useEffect, useState } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useNavigate, useParams } from 'react-router-dom';
import { ROUTES } from '../routes/routeConfig.js';
import { useSchoolChoices } from '../hooks/useSchoolsQueries.js';
import { useAcademicYear, useUpdateAcademicYear } from '../hooks/useAcademicYearsQueries.js';
import DateField from '../components/form/DateField.jsx';

export default function AcademicYearEdit() {
  const nav = useNavigate();
  const { id } = useParams();
  const { data, isLoading, error } = useAcademicYear(id);
  const updateMut = useUpdateAcademicYear(id);
  const { data: schools } = useSchoolChoices();

  const [form, setForm] = useState({ school: '', name: '', start_date: '', end_date: '', is_active: false });

  useEffect(() => {
    if (data) {
      setForm({
        school: data.school,
        name: data.name || '',
        start_date: data.start_date || '',
        end_date: data.end_date || '',
        is_active: !!data.is_active,
      });
    }
  }, [data]);

  const submit = async (e) => {
    e.preventDefault();
    await updateMut.mutateAsync({
      school: form.school,
      name: form.name.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      is_active: !!form.is_active,
    });
    nav(ROUTES.ACADEMIC_YEARS);
  };

  if (isLoading) return <MainLayout title="Edit Academic Year">Loading...</MainLayout>;
  if (error) return <MainLayout title="Edit Academic Year">Error loading</MainLayout>;

  return (
    <MainLayout title={`Edit Academic Year: ${data?.name ?? ''}`}>
      <div className="max-w-2xl mx-auto">
        <form onSubmit={submit} className="space-y-6 rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm ring-1 ring-primary-100/60 dark:ring-neutral-700 px-6 py-7">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">School</label>
            <select className="form-select rounded-md border px-3 py-2" value={form.school} onChange={(e)=>setForm({ ...form, school: e.target.value })} required>
              <option value="">Select school</option>
              {(schools || []).map(s => (
                <option key={s.id} value={s.id}>{s.label ?? s.name}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Name</label>
            <input className="form-input rounded-md border px-3 py-2" value={form.name} onChange={(e)=>setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <DateField
              label="Start Date"
              required
              value={form.start_date}
              onChange={(v)=>setForm({ ...form, start_date: v })}
            />
            <DateField
              label="End Date"
              required
              value={form.end_date}
              onChange={(v)=>setForm({ ...form, end_date: v })}
              minDate={form.start_date}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!form.is_active} onChange={(e)=>setForm({ ...form, is_active: e.target.checked })} />
            Active year
          </label>
          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={updateMut.isLoading} className="inline-flex items-center gap-2 rounded-md bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-sm font-medium px-5 py-2.5 shadow-sm">Save</button>
            <button type="button" className="inline-flex items-center gap-2 rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-sm font-medium px-5 py-2.5 shadow-sm" onClick={()=> nav(ROUTES.ACADEMIC_YEARS)}>Cancel</button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
