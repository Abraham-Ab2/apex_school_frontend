import React, { useState, useEffect, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import { accountsAPI } from '../../api/accounts.js';

// Lightweight async user selector (avoids jQuery Select2). Supports search + keyboard nav.
// Props:
//  value:   current selected user object (profile) or null
//  onChange(profile): called when a user is chosen
//  placeholder: string
//  autoFocus: bool
//  disabled: bool
//  className: extra classes for container
//  fetchParams: additional params to include in API calls
//
// Notes: Uses accountsAPI.getProfiles({ search }) expecting backend to honor 'search' query param.
// Adjust param name if backend uses different one (e.g., q, term, username).
export const UserAsyncSelect = ({ value, onChange, placeholder = 'Search user…', autoFocus = false, disabled = false, className = '', fetchParams = {} }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState([]);
  const [highlight, setHighlight] = useState(0);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [maxHeight, setMaxHeight] = useState(null); // dynamic max height for 4 items
  const VISIBLE_ITEMS = 4;
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  const fetch = useCallback(async (term) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true); setError(null);
    try {
      // You can change 'search' below to match backend expected query param
      const res = await accountsAPI.getProfiles({ ...fetchParams, search: term, page_size: 20 });
      const data = Array.isArray(res) ? res : (res?.results || []);
      setOptions(data);
      setHighlight(0);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message || 'Load failed');
    } finally { setLoading(false); }
  }, [fetchParams]);

  // Track last issued query to prevent duplicate immediate + debounced fetch for same term
  const lastQueryRef = useRef(null);

  // Combined logic: when dropdown opens OR input changes, issue (debounced) fetch if term changed
  useEffect(() => {
    if (!open) return;
    const term = input.trim();
    // If first open and nothing loaded yet, fetch immediately
    if (options.length === 0 && !loading && lastQueryRef.current == null) {
      lastQueryRef.current = term;
      fetch(term);
      return; // skip setting debounce for this cycle
    }
    // Skip if term unchanged
    if (lastQueryRef.current === term) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      lastQueryRef.current = term;
      fetch(term);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [open, input, fetch, options.length, loading]);

  // Recalculate max height when options load/open toggles
  useEffect(() => {
    if (open && listRef.current) {
      const first = listRef.current.querySelector('button');
      if (first) {
        const h = first.getBoundingClientRect().height || 0;
        if (h > 0) setMaxHeight(Math.round(h * VISIBLE_ITEMS));
      }
    }
  }, [open, options]);

  const choose = (opt) => {
    onChange?.(opt);
    setOpen(false);
    setInput('');
  };

  const handleKey = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) { setOpen(true); return; }
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(options.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(0, h - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (options[highlight]) choose(options[highlight]); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
  };

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector('[data-highlight="true"]');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [highlight, open]);

  return (
  <div className={`relative ${className}`}>
      <div className={`flex items-stretch rounded-md border bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-600 focus-within:ring-2 focus-within:ring-primary-500 overflow-hidden h-10 ${disabled ? 'opacity-60 pointer-events-none' : ''}`}>
        <div className="flex items-center px-2 text-neutral-500 dark:text-neutral-400">
          <i className="fas fa-user" />
        </div>
        <input
          ref={inputRef}
          value={input}
          onChange={e => { setInput(e.target.value); if (!open) setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKey}
          placeholder={value ? (() => { const fn = value.first_name || value.user?.first_name; const ln = value.last_name || value.user?.last_name; const full = [fn, ln].filter(Boolean).join(' ').trim(); return full || value.user?.username || value.username || 'Selected user'; })() : placeholder}
          className="flex-1 bg-transparent outline-none text-sm placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-1"
          autoFocus={autoFocus}
        />
        <div className="flex items-center divide-x divide-neutral-300 dark:divide-neutral-700">
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="w-10 h-10 flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 dark:text-neutral-400 focus:outline-none bg-transparent"
              title="Clear selection"
            >
              <i className="fas fa-times text-sm" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            className="w-10 h-10 flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 dark:text-neutral-400 focus:outline-none bg-transparent"
            aria-label="Toggle user list"
          >
            <i className={`fas fa-chevron-${open ? 'up' : 'down'} text-sm`} />
          </button>
        </div>
      </div>
      {open && (
        <div
          className="absolute z-40 mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 shadow-lg overflow-auto text-sm custom-scrollbar"
          ref={listRef}
          style={maxHeight ? { maxHeight } : undefined}
        >
          {loading && <div className="px-3 py-2 text-neutral-500 dark:text-neutral-400 flex items-center gap-2"><span className="h-4 w-4 border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 rounded-full animate-spin"/>Loading…</div>}
          {!loading && error && <div className="px-3 py-2 text-red-600 dark:text-red-400">{error}</div>}
          {!loading && !error && options.length === 0 && <div className="px-3 py-2 text-neutral-500 dark:text-neutral-400">No users found</div>}
          {!loading && !error && options.map((opt, idx) => {
            const isSel = value && String(value.id) === String(opt.id);
            const isHi = idx === highlight;
            const fn = opt.first_name || opt.user?.first_name;
            const ln = opt.last_name || opt.user?.last_name;
            const full = [fn, ln].filter(Boolean).join(' ').trim();
            const fallback = opt.user?.username || opt.username || ('User #' + opt.id);
      return (
              <button
                key={opt.id || idx}
                type="button"
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => choose(opt)}
                data-highlight={isHi || undefined}
                className={`w-full text-left px-3 py-2 rounded-none bg-transparent transition-colors border-t first:border-t-0 border-neutral-200 dark:border-neutral-700 ${isHi ? 'bg-primary-50 dark:bg-primary-900/30' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'} ${isSel ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-primary-600 dark:text-primary-400'} hover:text-primary-700 dark:hover:text-white`}
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                <span className="truncate">{full || fallback}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

UserAsyncSelect.propTypes = {
  value: PropTypes.object,
  onChange: PropTypes.func,
  placeholder: PropTypes.string,
  autoFocus: PropTypes.bool,
  disabled: PropTypes.bool,
  className: PropTypes.string,
  fetchParams: PropTypes.object,
};

export default UserAsyncSelect;
