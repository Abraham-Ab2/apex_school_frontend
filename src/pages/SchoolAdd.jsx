import React, { useState } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useCreateSchool } from '../hooks/useSchoolsQueries.js';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../routes/routeConfig.js';

export default function SchoolAdd() {
  const nav = useNavigate();
  const createMut = useCreateSchool();
  const [form, setForm] = useState({ name: '', district: '', location: '', contact_phone: '', email: '' });

  const submit = async (e) => {
    e.preventDefault();
    await createMut.mutateAsync(form);
    nav(ROUTES.SCHOOLS);
  };

  return (
    <MainLayout title="Add School" subtitle="Create a new school record">
      <div className="max-w-2xl mx-auto">
        <form onSubmit={submit} className="space-y-6 rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm ring-1 ring-primary-100/60 dark:ring-neutral-700 px-6 py-7">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-tight text-neutral-800 dark:text-neutral-100">School Details</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Fields marked * are required.</p>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Name<span className="text-red-500 ml-0.5">*</span></label>
            <input
              className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              value={form.name}
              onChange={(e)=>setForm({ ...form, name: e.target.value })}
              required
              placeholder="e.g. MMU"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">District</label>
              <input
                className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                value={form.district}
                onChange={(e)=>setForm({ ...form, district: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Location</label>
              <input
                className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                value={form.location}
                onChange={(e)=>setForm({ ...form, location: e.target.value })}
                placeholder="City, District, Country"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Phone</label>
              <input
                className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                value={form.contact_phone}
                onChange={(e)=>setForm({ ...form, contact_phone: e.target.value })}
                placeholder="e.g. 0740000000"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Email</label>
              <input
                type="email"
                className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                value={form.email}
                onChange={(e)=>setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className="inline-flex items-center gap-2 rounded-md bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-sm font-medium px-5 py-2.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1">Save</button>
            <button type="button" className="inline-flex items-center gap-2 rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-sm font-medium px-5 py-2.5 shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-1" onClick={()=> nav(ROUTES.SCHOOLS)}>Cancel</button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
