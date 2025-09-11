import React, { useMemo, useState } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../routes/routeConfig.js';
import { useSchoolChoices } from '../hooks/useSchoolsQueries.js';
import { useAcademicYearChoices } from '../hooks/useAcademicYearsQueries.js';
import { useCreateTerm } from '../hooks/useTermsQueries.js';
import DateField from '../components/form/DateField.jsx';

export default function TermAdd() {
  const nav = useNavigate();
  const { data: schoolChoices } = useSchoolChoices();
  const [school, setSchool] = useState('');
  const { data: ayChoices } = useAcademicYearChoices(useMemo(()=> (school ? { school } : undefined), [school]));
  const createMut = useCreateTerm();
  const [form, setForm] = useState({ academic_year: '', name: '', start_date: '', end_date: '', is_active: false });

  const submit = async (e) => {
    e.preventDefault();
    if (!school || !form.academic_year || !form.name || !form.start_date || !form.end_date) return;
    await createMut.mutateAsync({
      school,
      academic_year: form.academic_year,
      name: form.name.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      is_active: !!form.is_active,
    });
    nav(ROUTES.TERMS);
  };

  return (
    <MainLayout title="Add Term">
      <div className="max-w-2xl mx-auto">
        <form onSubmit={submit} className="space-y-6 rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm ring-1 ring-primary-100/60 dark:ring-neutral-700 px-6 py-7">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">School<span className="text-red-500 ml-0.5">*</span></label>
            <select className="form-select rounded-md border px-3 py-2" value={school} onChange={(e)=>{ setSchool(e.target.value); setForm({ ...form, academic_year: '' }); }} required>
              <option value="">Select school</option>
              {(schoolChoices || []).map(s => (
                <option key={s.id} value={s.id}>{s.label ?? s.name}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Academic Year<span className="text-red-500 ml-0.5">*</span></label>
            <select className="form-select rounded-md border px-3 py-2" value={form.academic_year} onChange={(e)=>setForm({ ...form, academic_year: e.target.value })} required disabled={!school}>
              <option value="">Select academic year</option>
              {(ayChoices || []).map(a => (
                <option key={a.id} value={a.id}>{a.label ?? a.name}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Name<span className="text-red-500 ml-0.5">*</span></label>
            <input className="form-input rounded-md border px-3 py-2" value={form.name} onChange={(e)=>setForm({ ...form, name: e.target.value })} placeholder="e.g. Term 1" required />
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <DateField label="Start Date" required value={form.start_date} onChange={(v)=>setForm({ ...form, start_date: v })} />
            <DateField label="End Date" required value={form.end_date} onChange={(v)=>setForm({ ...form, end_date: v })} minDate={form.start_date} />
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!form.is_active} onChange={(e)=>setForm({ ...form, is_active: e.target.checked })} />
            Set as active term
          </label>
          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={createMut.isLoading} className="inline-flex items-center gap-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-5 py-2.5">Save</button>
            <button type="button" className="inline-flex items-center gap-2 rounded-md border bg-white text-sm font-medium px-5 py-2.5" onClick={()=> nav(ROUTES.TERMS)}>Cancel</button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
