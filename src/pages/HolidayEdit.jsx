import React, { useEffect, useMemo, useState } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useNavigate, useParams } from 'react-router-dom';
import { ROUTES } from '../routes/routeConfig.js';
import { useSchoolChoices } from '../hooks/useSchoolsQueries.js';
import { useAcademicYearChoices } from '../hooks/useAcademicYearsQueries.js';
import { useTermChoices } from '../hooks/useTermsQueries.js';
import { useHoliday, useUpdateHoliday } from '../hooks/useHolidaysQueries.js';
import DateField from '../components/form/DateField.jsx';

export default function HolidayEdit() {
  const nav = useNavigate();
  const { id } = useParams();
  const { data, isLoading, error } = useHoliday(id);
  const updateMut = useUpdateHoliday(id);
  const { data: schoolChoices } = useSchoolChoices();
  const [school, setSchool] = useState('');
  const { data: ayChoices } = useAcademicYearChoices(useMemo(()=> (school ? { school } : undefined), [school]));
  const [academic_year, setAcademicYear] = useState('');
  const { data: termChoices } = useTermChoices(useMemo(()=> (school && academic_year ? { school, academic_year } : (school ? { school } : undefined)), [school, academic_year]));
  const [form, setForm] = useState({ term: '', name: '', start_date: '', end_date: '', description: '' });

  useEffect(() => {
    if (data) {
      setSchool(data.school);
      setAcademicYear(data.academic_year);
      setForm({
        term: data.term || '',
        name: data.name || '',
        start_date: data.start_date || '',
        end_date: data.end_date || '',
        description: data.description || '',
      });
    }
  }, [data]);

  const submit = async (e) => {
    e.preventDefault();
    await updateMut.mutateAsync({
      school,
      academic_year,
      term: form.term || null,
      name: form.name.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      description: form.description || undefined,
    });
    nav(ROUTES.HOLIDAYS);
  };

  if (isLoading) return <MainLayout title="Edit Holiday">Loading...</MainLayout>;
  if (error) return <MainLayout title="Edit Holiday">Error loading</MainLayout>;

  return (
    <MainLayout title={`Edit Holiday: ${data?.name ?? ''}`}>
      <div className="max-w-2xl mx-auto">
        <form onSubmit={submit} className="space-y-6 rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm ring-1 ring-primary-100/60 dark:ring-neutral-700 px-6 py-7">
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">School</label>
              <select className="form-select rounded-md border px-3 py-2" value={school} onChange={(e)=>{ setSchool(e.target.value); setAcademicYear(''); setForm({ ...form, term: '' }); }} required>
                <option value="">Select school</option>
                {(schoolChoices || []).map(s => (
                  <option key={s.id} value={s.id}>{s.label ?? s.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">Academic Year</label>
              <select className="form-select rounded-md border px-3 py-2" value={academic_year} onChange={(e)=>{ setAcademicYear(e.target.value); setForm({ ...form, term: '' }); }} required disabled={!school}>
                <option value="">Select academic year</option>
                {(ayChoices || []).map(a => (
                  <option key={a.id} value={a.id}>{a.label ?? a.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Term (optional)</label>
            <select className="form-select rounded-md border px-3 py-2" value={form.term} onChange={(e)=>setForm({ ...form, term: e.target.value })} disabled={!school || !academic_year}>
              <option value="">— None —</option>
              {(termChoices || []).map(t => (
                <option key={t.id} value={t.id}>{t.label ?? t.name}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Name</label>
            <input className="form-input rounded-md border px-3 py-2" value={form.name} onChange={(e)=>setForm({ ...form, name: e.target.value })} required />
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <DateField label="Start Date" required value={form.start_date} onChange={(v)=>setForm({ ...form, start_date: v })} />
            <DateField label="End Date" required value={form.end_date} onChange={(v)=>setForm({ ...form, end_date: v })} minDate={form.start_date} />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Description</label>
            <textarea className="form-textarea rounded-md border px-3 py-2" rows={3} value={form.description} onChange={(e)=>setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={updateMut.isLoading} className="inline-flex items-center gap-2 rounded-md bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-sm font-medium px-5 py-2.5 shadow-sm">Save</button>
            <button type="button" className="inline-flex items-center gap-2 rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-sm font-medium px-5 py-2.5 shadow-sm" onClick={()=> nav(ROUTES.HOLIDAYS)}>Cancel</button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
