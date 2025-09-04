import React, { useState, useEffect, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import { churchesAPI } from '../../api/churches.js';

// Async church selector similar to UserAsyncSelect but simplified.
// Props:
//  value: church object or id (number/string)
//  onChange(churchObject|null)
//  placeholder: string
//  disabled: bool
//  fetchParams: extra query params
//  autoFocus: bool
//  className: container utility classes
// Behavior: queries /api/churches/ with search param (adjust if backend differs).
export const ChurchAsyncSelect = ({ value, onChange, placeholder = 'Search church…', disabled = false, fetchParams = {}, autoFocus = false, className = '' }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState([]);
  const [highlight, setHighlight] = useState(0);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);
  const debounceRef = useRef(null);
  const lastQueryRef = useRef(null);
  const listRef = useRef(null);
  const VISIBLE_ITEMS = 5;
  const [maxHeight, setMaxHeight] = useState(null);

  // Holds resolved object for initial numeric/string value
  const [valueObject, setValueObject] = useState(typeof value === 'object' ? value : null);

  // Resolve provided id -> church object (for edit forms) if not already loaded
  useEffect(() => {
    let cancelled = false;
    const needFetch = value && typeof value !== 'object' && (!valueObject || String(valueObject.id) !== String(value)) && !options.some(o => String(o.id) === String(value));
    if (!needFetch) return;
    (async () => {
      try {
        const church = await churchesAPI.retrieve(value);
        if (!cancelled && church) setValueObject(church);
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [value, valueObject, options]);

  const chosenChurch = valueObject || (typeof value === 'object' && value) || options.find(o => String(o.id) === String(value));

  const fetch = useCallback(async (term) => {
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true); setError(null);
    try {
      const res = await churchesAPI.list({ ...fetchParams, search: term, page_size: 20 });
      const arr = Array.isArray(res) ? res : (res?.results || []);
      setOptions(arr);
      setHighlight(0);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message || 'Load failed');
    } finally { setLoading(false); }
  }, [fetchParams]);

  useEffect(() => {
    if (!open) return;
    const term = input.trim();
    if (options.length === 0 && !loading && lastQueryRef.current == null) {
      lastQueryRef.current = term;
      fetch(term); return;
    }
    if (lastQueryRef.current === term) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { lastQueryRef.current = term; fetch(term); }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [open, input, fetch, options.length, loading]);

  useEffect(() => {
    if (open && listRef.current) {
      const first = listRef.current.querySelector('button');
      if (first) {
        const h = first.getBoundingClientRect().height || 0;
        if (h > 0) setMaxHeight(Math.round(h * VISIBLE_ITEMS));
      }
    }
  }, [open, options]);

  useEffect(() => {
    if (!open) return; const el = listRef.current?.querySelector('[data-highlight="true"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [open, highlight]);

  const choose = (opt) => { onChange?.(opt); setValueObject(opt); setOpen(false); setInput(''); };

  const handleKey = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) { setOpen(true); return; }
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(options.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(0, h - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (options[highlight]) choose(options[highlight]); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
  };

  const displayLabel = (c) => c?.label || c?.name || c?.abbreviation || (c?.id ? `Church #${c.id}` : '');
  const activePlaceholder = chosenChurch ? displayLabel(chosenChurch) : placeholder;

  const rootRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    if (!open) return; // only attach when open
    const handleOutside = (e) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <div className={`flex items-stretch rounded-md border bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-600 focus-within:ring-2 focus-within:ring-primary-500 overflow-hidden h-10 ${disabled ? 'opacity-60 pointer-events-none' : ''}`}>
        <div className="flex items-center px-2 text-neutral-500 dark:text-neutral-400">
          <i className="fas fa-church" />
        </div>
        <input
          value={input}
          onChange={e => { setInput(e.target.value); if (!open) setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKey}
          placeholder={activePlaceholder}
          className="flex-1 bg-transparent outline-none text-sm placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-1"
          autoFocus={autoFocus}
        />
        <div className="flex items-center divide-x divide-neutral-300 dark:divide-neutral-700">
      {chosenChurch && (
            <button
              type="button"
        onClick={() => { onChange(null); setValueObject(null); }}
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
            aria-label="Toggle church list"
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
          {!loading && !error && options.length === 0 && <div className="px-3 py-2 text-neutral-500 dark:text-neutral-400">No churches found</div>}
          {!loading && !error && options.map((opt, idx) => {
            const isSel = chosenChurch && String(chosenChurch.id) === String(opt.id);
            const isHi = idx === highlight;
            // Highlight (keyboard / hover) should mirror hover style: solid primary-600 bg with white text
            const highlightClasses = isHi ? 'bg-primary-600 text-white dark:bg-primary-600 dark:text-white' : 'bg-transparent';
            return (
              <button
                key={opt.id || idx}
                type="button"
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => choose(opt)}
                data-highlight={isHi || undefined}
                className={`w-full text-left px-3 py-2 rounded-none transition-colors border-t first:border-t-0 border-neutral-200 dark:border-neutral-700 ${highlightClasses} hover:bg-primary-600 hover:text-white dark:hover:bg-primary-600 dark:hover:text-white ${isSel && !isHi ? 'font-semibold text-primary-700 dark:text-primary-300' : !isHi ? 'text-primary-600 dark:text-primary-400' : ''}`}
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                <span className="truncate">{displayLabel(opt)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

ChurchAsyncSelect.propTypes = {
  value: PropTypes.oneOfType([PropTypes.object, PropTypes.number, PropTypes.string]),
  onChange: PropTypes.func,
  placeholder: PropTypes.string,
  disabled: PropTypes.bool,
  fetchParams: PropTypes.object,
  autoFocus: PropTypes.bool,
  className: PropTypes.string,
};

export default ChurchAsyncSelect;
