import React, { useState, useEffect, useRef } from 'react';
import { useDebounce } from '../hooks/useDebounce.js';
import { churchesAPI } from '../api/api.js';
import ImageDropZone from '../components/forms/ImageDropZone.jsx';
import { useParams, useNavigate } from 'react-router-dom';
import { useChurch, useUpdateChurch } from '../hooks/useChurchesQueries.js';
import { ROUTES } from '../routes/routeConfig.js';
import MainLayout from '../components/layout/MainLayout.jsx';
import SuccessModal from '../components/ui/SuccessModal.jsx';

export default function ChurchEdit() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data, isLoading } = useChurch(id);
  const updateMut = useUpdateChurch(id);
  const [form, setForm] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [nameError, setNameError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [coordErrors, setCoordErrors] = useState({ latitude: '', longitude: '' });
  const [checkingName, setCheckingName] = useState(false);
  const [nameAvailable, setNameAvailable] = useState(null);
  const nameRef = useRef(null);
  const latRef = useRef(null);
  const lngRef = useRef(null);
  const photoRef = useRef(null);
  const lastErrorKeyRef = useRef(null);
  const countries = [
    { code: 'DZ', name: 'Algeria' }, { code: 'AO', name: 'Angola' }, { code: 'BJ', name: 'Benin' }, { code: 'BW', name: 'Botswana' },
    { code: 'BF', name: 'Burkina Faso' }, { code: 'BI', name: 'Burundi' }, { code: 'CV', name: 'Cabo Verde' }, { code: 'CM', name: 'Cameroon' },
    { code: 'CF', name: 'Central African Republic' }, { code: 'TD', name: 'Chad' }, { code: 'KM', name: 'Comoros' }, { code: 'CG', name: 'Congo' },
    { code: 'CD', name: 'Congo (DRC)' }, { code: 'DJ', name: 'Djibouti' }, { code: 'EG', name: 'Egypt' }, { code: 'GQ', name: 'Equatorial Guinea' },
    { code: 'ER', name: 'Eritrea' }, { code: 'SZ', name: 'Eswatini' }, { code: 'ET', name: 'Ethiopia' }, { code: 'GA', name: 'Gabon' },
    { code: 'GM', name: 'Gambia' }, { code: 'GH', name: 'Ghana' }, { code: 'GN', name: 'Guinea' }, { code: 'GW', name: 'Guinea-Bissau' },
    { code: 'KE', name: 'Kenya' }, { code: 'LS', name: 'Lesotho' }, { code: 'LR', name: 'Liberia' }, { code: 'LY', name: 'Libya' },
    { code: 'MG', name: 'Madagascar' }, { code: 'MW', name: 'Malawi' }, { code: 'ML', name: 'Mali' }, { code: 'MR', name: 'Mauritania' },
    { code: 'MU', name: 'Mauritius' }, { code: 'MA', name: 'Morocco' }, { code: 'MZ', name: 'Mozambique' }, { code: 'NA', name: 'Namibia' },
    { code: 'NE', name: 'Niger' }, { code: 'NG', name: 'Nigeria' }, { code: 'RW', name: 'Rwanda' }, { code: 'ST', name: 'Sao Tome and Principe' },
    { code: 'SN', name: 'Senegal' }, { code: 'SC', name: 'Seychelles' }, { code: 'SL', name: 'Sierra Leone' }, { code: 'SO', name: 'Somalia' },
    { code: 'ZA', name: 'South Africa' }, { code: 'SS', name: 'South Sudan' }, { code: 'SD', name: 'Sudan' }, { code: 'TZ', name: 'Tanzania' },
    { code: 'TG', name: 'Togo' }, { code: 'TN', name: 'Tunisia' }, { code: 'UG', name: 'Uganda' }, { code: 'ZM', name: 'Zambia' },
    { code: 'ZW', name: 'Zimbabwe' }, { code: 'EH', name: 'Western Sahara' }
  ];

  useEffect(() => {
    if (data && !form) {
      setForm({
        name: data.name || '',
        country: data.country || 'UG',
        establishment_date: data.establishment_date || '',
        village: data.village || '',
        parish: data.parish || '',
        district: data.district || '',
        county: data.county || '',
        sub_county: data.sub_county || '',
        latitude: data.latitude || '',
        longitude: data.longitude || '',
        abbreviation: data.abbreviation || ''
      });
    }
  }, [data, form]);

  const validateCoord = (key, val) => {
    let msg = '';
    if (val === '' || val == null) msg = '';
    else if (isNaN(val)) msg = 'Must be a number';
    else {
      const num = Number(val);
      if (key === 'latitude' && (num < -90 || num > 90)) msg = 'Between -90 and 90';
      if (key === 'longitude' && (num < -180 || num > 180)) msg = 'Between -180 and 180';
    }
    setCoordErrors(prev => ({ ...prev, [key]: msg }));
    return msg === '';
  };

  const submit = (e) => {
    e.preventDefault();
  setUpdateError('');
  setNameError('');
    const latOk = validateCoord('latitude', form.latitude);
    const lngOk = validateCoord('longitude', form.longitude);
    if (!latOk || !lngOk) return;
    // Build sanitized payload matching backend model requirements
    const fields = { ...form };
    // Normalize country to 2-letter uppercase
    if (fields.country) fields.country = fields.country.toUpperCase().slice(0,2);
    // Map empty strings to null for nullable fields
  ['district','county','sub_county','parish','village','abbreviation','latitude','longitude'].forEach(f => {
      if (fields[f] !== undefined && (fields[f] === '' || (typeof fields[f] === 'string' && fields[f].trim() === ''))) fields[f] = null;
    });
    if (!fields.establishment_date) fields.establishment_date = null;
    // Enforce name length (backend max 25)
    if (fields.name && fields.name.length > 25) {
      setUpdateError('Name must be 25 characters or fewer.');
      return;
    }
    updateMut.mutate(fields, {
      onSuccess: () => setShowSuccess(true),
      onError: (err) => {
        const data = err?.response?.data;
        if (data?.name) {
          const msg = Array.isArray(data.name) ? data.name.join('; ') : String(data.name);
          setNameError(msg);
          setUpdateError(msg);
        } else {
          const msg = (data && (data.detail || typeof data === 'string' && data)) || err?.message || 'Update failed (400). Check required fields and uniqueness.';
          setUpdateError(msg);
        }
      }
    });
  };

  const successName = (() => {
    const base = (form?.name || '').trim();
    if (!base) return 'Church';
    return /church$/i.test(base) ? base : `${base} Church`;
  })();

  // Debounced uniqueness check for edited name (ignore original name)
  const debouncedName = useDebounce((form?.name || '').trim(), 450);
  useEffect(() => {
    if (!form) return;
    let active = true;
    const current = debouncedName;
    if (!current) {
      setNameError('');
      setNameAvailable(null);
      return;
    }
    if (data && current.toLowerCase() === (data.name||'').toLowerCase()) {
      setNameError('');
      setNameAvailable(null); // unchanged name; no indicator
      return;
    }
    if (current.length > 25) {
      setNameError('Max 25 characters.');
      setNameAvailable(false);
      return;
    }
    setCheckingName(true);
    churchesAPI.validateName(current, id).then(res => {
      if (!active) return;
      if (res && res.available === false) {
        setNameError('A church with this name already exists.');
        setNameAvailable(false);
      } else if (res && res.available === true) {
        setNameError('');
        setNameAvailable(true);
      } else {
        setNameAvailable(null);
      }
    }).catch(() => { if (active) setNameAvailable(null); }).finally(() => { if (active) setCheckingName(false); });
    return () => { active = false; };
  }, [debouncedName, data, id, form]);

  if (isLoading || !form) return <MainLayout title="Edit Church"><div className="p-6 text-sm text-neutral-600 dark:text-neutral-300">Loading...</div></MainLayout>;

  return (
    <MainLayout title="Edit Church" subtitle={data?.name || 'Update details'}>
      <div className="max-w-2xl mx-auto">
        <ErrorAutoFocusEffect
          nameError={nameError}
          coordErrors={coordErrors}
          photoError={photoError}
          submitError={updateError}
          refs={{ nameRef, latRef, lngRef, photoRef }}
          lastErrorKeyRef={lastErrorKeyRef}
        />
        <form onSubmit={submit} className="relative space-y-8 rounded-xl bg-white dark:bg-neutral-800/95 border border-neutral-200 dark:border-neutral-700 shadow-sm ring-1 ring-primary-100/60 dark:ring-neutral-700 px-6 py-7">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-tight text-neutral-800 dark:text-neutral-100">Update Church Details</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Fields marked * are required.</p>
          </div>

          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left" htmlFor="church-name">Name<span className="text-red-500 ml-0.5" aria-hidden="true">*</span></label>
                <input
                  ref={nameRef}
                  id="church-name"
                  className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                  maxLength={25}
                  value={form.name}
                  onChange={e=>setForm(f=>({...f,name:e.target.value}))}
                />
                <div className="flex items-center gap-2 mt-1 min-h-[1.1rem]">
                  {checkingName && <span className="h-3 w-3 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />}
                  {nameError && <p className="text-xs text-red-600 dark:text-red-400">{nameError}</p>}
                  {!nameError && nameAvailable === true && <p className="text-[11px] text-green-600 dark:text-green-400">Name is available</p>}
                  {!nameError && nameAvailable === false && <p className="text-[11px] text-red-600 dark:text-red-400">Name already taken</p>}
                </div>
                <p className="text-left text-[11px] text-neutral-500 dark:text-neutral-400">Edit the unique church name. Keep it concise.</p>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left" htmlFor="church-abbrev">Abbreviation</label>
                <input
                  id="church-abbrev"
                  className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  maxLength={15}
                  value={form.abbreviation}
                  onChange={e=>setForm(f=>({...f,abbreviation:e.target.value}))}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <div className="flex flex-col gap-1">
                <label htmlFor="church-est-date" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Establishment Date</label>
                <input
                  id="church-est-date"
                  type="date"
                  className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  value={form.establishment_date||''}
                  onChange={e=>setForm(f=>({...f,establishment_date:e.target.value||null}))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="church-country" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Country<span className="text-red-500 ml-0.5" aria-hidden="true">*</span></label>
                <select
                  id="church-country"
                  className="form-select rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-primary-700 dark:text-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 cursor-pointer"
                  required
                  value={form.country}
                  onChange={e=>setForm(f=>({...f,country:e.target.value}))}
                >
                  <option value="" disabled>Select Country</option>
                  {countries.map(c => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
                <p className="text-[11px] text-neutral-400">Select the country where the church is located.</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-5">
              <div className="flex flex-col gap-1">
                <label htmlFor="church-district" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">District</label>
                <input
                  id="church-district"
                  maxLength={25}
                  className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  value={form.district}
                  onChange={e=>setForm(f=>({...f,district:e.target.value}))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="church-county" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">County</label>
                <input
                  id="church-county"
                  maxLength={25}
                  className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  value={form.county}
                  onChange={e=>setForm(f=>({...f,county:e.target.value}))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="church-subcounty" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Sub County</label>
                <input
                  id="church-subcounty"
                  maxLength={25}
                  className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  value={form.sub_county}
                  onChange={e=>setForm(f=>({...f,sub_county:e.target.value}))}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <div className="flex flex-col gap-1">
                <label htmlFor="church-parish" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Parish</label>
                <input
                  id="church-parish"
                  className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  value={form.parish}
                  onChange={e=>setForm(f=>({...f,parish:e.target.value}))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="church-village" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Village</label>
                <input
                  id="church-village"
                  className="form-input rounded-md bg-white dark:bg-neutral-800/60 border border-primary-300 dark:border-primary-700 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  value={form.village}
                  onChange={e=>setForm(f=>({...f,village:e.target.value}))}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-1 gap-5">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-neutral-700 dark:text-neutral-200 mb-1 text-left">Photo</span>
                <ImageDropZone
                  ref={photoRef}
                  label={null}
                  value={form.photo}
                  existingUrl={data.photo_url}
                  onChange={(file)=>{
                    setPhotoError('');
                    if (file && file.size > 3*1024*1024) {
                      setPhotoError('Image exceeds 3MB limit.');
                      setForm(f=>({...f, photo:null}));
                    } else {
                      setForm(f=>({...f, photo:file||null}));
                    }
                  }}
                  hint="Update or replace existing photo (max 3MB)"
                />
                {photoError && <div className="text-xs text-red-600 mt-1">{photoError}</div>}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <div className="flex flex-col gap-1">
                <label htmlFor="church-lat" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Latitude</label>
                <input
                  ref={latRef}
                  id="church-lat"
                  type="number"
                  step="any"
                  className={`form-input rounded-md bg-white dark:bg-neutral-800/60 border ${coordErrors.latitude ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-primary-300 dark:border-primary-700 focus:ring-primary-500 focus:border-primary-500'} px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100`}
                  placeholder="e.g. 0.3476"
                  value={form.latitude||''}
                  onChange={e=>{ const v = e.target.value; setForm(f=>({...f, latitude:v})); validateCoord('latitude', v); }}
                  onBlur={e=>validateCoord('latitude', e.target.value)}
                />
                {coordErrors.latitude && <p className="text-[11px] text-red-600 mt-1">{coordErrors.latitude}</p>}
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="church-lng" className="text-sm font-medium text-primary-700 dark:text-primary-300 text-left">Longitude</label>
                <input
                  ref={lngRef}
                  id="church-lng"
                  type="number"
                  step="any"
                  className={`form-input rounded-md bg-white dark:bg-neutral-800/60 border ${coordErrors.longitude ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-primary-300 dark:border-primary-700 focus:ring-primary-500 focus:border-primary-500'} px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100`}
                  placeholder="e.g. 32.5825"
                  value={form.longitude||''}
                  onChange={e=>{ const v = e.target.value; setForm(f=>({...f, longitude:v})); validateCoord('longitude', v); }}
                  onBlur={e=>validateCoord('longitude', e.target.value)}
                />
                {coordErrors.longitude && <p className="text-[11px] text-red-600 mt-1">{coordErrors.longitude}</p>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={updateMut.isLoading}
              className="inline-flex items-center gap-2 rounded-md bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-sm font-medium px-5 py-2.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 disabled:opacity-50"
            >
              {updateMut.isLoading && <span className="h-3.5 w-3.5 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />}
              Save Changes
            </button>
            <button
              type="button"
              onClick={()=> nav(ROUTES.CHURCHES)}
              className="inline-flex items-center rounded-md bg-neutral-100 hover:bg-neutral-200 active:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 px-4 py-2.5 text-sm font-medium border border-neutral-300 dark:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-1 dark:focus:ring-offset-neutral-800"
            >Cancel</button>
          </div>
        </form>
        {updateError && (
          <div className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {updateError}
          </div>
        )}
        <SuccessModal
          isOpen={showSuccess}
          onClose={() => nav(ROUTES.CHURCHES)}
          message={`${successName} has been updated successfully.`}
          title="Updated"
          type="success"
          duration={2200}
          autoClose
        />
      </div>
    </MainLayout>
  );
}

function ErrorAutoFocusEffect({ nameError, coordErrors, photoError, submitError, refs, lastErrorKeyRef }) {
  const { nameRef, latRef, lngRef, photoRef } = refs;
  useEffect(() => {
    const order = [
      nameError && 'name',
      coordErrors.latitude && 'latitude',
      coordErrors.longitude && 'longitude',
      photoError && 'photo',
      submitError && !nameError && !coordErrors.latitude && !coordErrors.longitude && !photoError && 'form'
    ].filter(Boolean);
    if (!order.length) {
      lastErrorKeyRef.current = null;
      return;
    }
    const first = order[0];
    if (lastErrorKeyRef.current === first) return;
    lastErrorKeyRef.current = first;
    let el = null;
    if (first === 'name') el = nameRef.current;
    else if (first === 'latitude') el = latRef.current;
    else if (first === 'longitude') el = lngRef.current;
    else if (first === 'photo') el = photoRef.current;
    if (el && el.scrollIntoView) {
      try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch { /* ignore */ }
      setTimeout(() => { try { el.focus && el.focus(); } catch { /* ignore */ } }, 120);
    }
  }, [nameError, coordErrors.latitude, coordErrors.longitude, photoError, submitError, nameRef, latRef, lngRef, photoRef, lastErrorKeyRef]);
  return null;
}
