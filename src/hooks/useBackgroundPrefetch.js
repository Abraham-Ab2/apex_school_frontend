// Background data prefetching for authenticated users
// ----------------------------------------------------
// Goals:
// 1. Warm the React Query cache with the most commonly used datasets
// 2. Respect user logout, network conditions, and Save-Data preferences
// 3. Avoid hammering the API (batched + limited concurrency)
// 4. Silently ignore 401/403 so we only keep data the user can actually access
// 5. Skippable via localStorage flag: set localStorage.DISABLE_BACKGROUND_PREFETCH = '1'

import { useEffect, useRef } from 'react';
import queryClient, { queryKeys, staleTimeConfig } from '../lib/queryClient';
import { api } from '../api';
import { churchKeys } from './useChurchesQueries';
import { householdKeys } from './useHouseholdsQueries.js';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';

// Helpers ---------------------------------------------------------------
const safeGet = async (url, params) => {
  try {
    const r = await api.get(url, params ? { params } : undefined);
    return r.data;
  } catch (e) {
    const status = e?.response?.status;
    if (status === 401 || status === 403) {
      // Unauthorized / forbidden: ignore silently
      return undefined;
    }
    if (e?.message === 'OFFLINE_ERROR' || !navigator.onLine) {
      // Offline: skip
      return undefined;
    }
    // Non-auth errors: log once (debug)
    console.debug('[prefetch] error fetching', url, status, e?.message);
    return undefined;
  }
};

// Build a prefetch plan based on permissions / heuristics --------------
function buildPlan() {
  // Only auth + churches related data now.
  const jobs = [
    {
      key: queryKeys.auth.currentUser(),
      fn: () => safeGet('/auth/current-user/'),
      staleTime: staleTimeConfig.normal,
      priority: 100,
    },
    {
      key: queryKeys.auth.permissions(),
      fn: () => safeGet('/auth/permissions/'),
      staleTime: staleTimeConfig.static,
      priority: 95,
    },
    // Churches list (no params -> default cache entry)
    {
      key: churchKeys.list({}),
      fn: () => safeGet('/api/churches/', {}),
      staleTime: 60_000,
      priority: 90,
    },
    // Churches choices for select inputs
    {
      key: churchKeys.choices,
      fn: () => safeGet('/api/churches/choices/'),
      staleTime: 5 * 60_000,
      priority: 85,
    },
    // Households list (default params)
    {
      key: householdKeys.list({}),
      fn: () => safeGet('/api/churches/households/', {}),
      staleTime: 60_000,
      priority: 84,
    },
    // Households choices (if API supported similar to churches)
    {
      key: householdKeys.choices({}),
      fn: () => safeGet('/api/churches/households/choices/', {}),
      staleTime: 5 * 60_000,
      priority: 70,
    },
  ];

  // Potential extension: if permissions include some future church detail access, we could enqueue detail fetches.
  // Sort by priority descending
  jobs.sort((a, b) => b.priority - a.priority);
  return jobs;
}

// Scheduler -------------------------------------------------------------
async function runJobs({ jobs, concurrency = 3, signal }) {
  const queue = [...jobs];
  const running = new Set();

  const launchNext = () => {
    if (signal?.aborted) return;
    while (running.size < concurrency && queue.length) {
      const job = queue.shift();
      // Skip if already in cache with data
      const existing = queryClient.getQueryState(job.key);
      if (existing?.data) {
        continue; // Already fetched
      }
      const p = queryClient
        .prefetchQuery({
          queryKey: job.key,
          queryFn: job.fn,
          staleTime: job.staleTime,
        })
        .catch(() => undefined)
        .finally(() => {
          running.delete(p);
          launchNext();
        });
      running.add(p);
    }
  };

  launchNext();
  await Promise.allSettled(Array.from(running));
}

export function useBackgroundPrefetch() {
  const { isAuthenticated, user } = useAuth();
  const { permissions, loading: permsLoading } = usePermissions();
  const ranForUserRef = useRef(null); // store user id when plan executed
  const abortRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !user || permsLoading) return;
    if (localStorage.getItem('DISABLE_BACKGROUND_PREFETCH') === '1') return;
    if (!navigator.onLine) return;

    // Avoid rerun for same user unless permissions length changed (simple heuristic)
    const signature = `${user.user_id || user.id}|${permissions?.length || 0}`;
    if (ranForUserRef.current === signature) return;
    ranForUserRef.current = signature;

    // Network conditions: if saveData requested, restrict plan to top N
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const saveData = connection?.saveData;
    const effectiveType = connection?.effectiveType;

    const fullPlan = buildPlan();
    let jobs = fullPlan;
    if (saveData || effectiveType === '2g' || effectiveType === 'slow-2g') {
      jobs = fullPlan.filter(j => j.priority >= 70); // only high priority
    }

    // Slight delay to let critical UI settle
    const idleSchedule = window.requestIdleCallback || ((cb) => setTimeout(cb, 750));

    abortRef.current?.abort();
    abortRef.current = new AbortController();
    const { signal } = abortRef.current;

    idleSchedule(() => {
      if (signal.aborted) return;
  runJobs({ jobs, concurrency: 3, signal });
  // Chain: after base jobs, attempt detail prefetch for churches, then households
      ;(async () => {
        // wait a bit to allow list to populate cache
        await new Promise(r => setTimeout(r, 1200));
        if (signal.aborted) return;
        const listState = queryClient.getQueryState(churchKeys.list({}));
        const listData = listState?.data;
        if (!listData) return;
        let churches = [];
        if (Array.isArray(listData?.results)) churches = listData.results;
        else if (Array.isArray(listData)) churches = listData;
        if (!Array.isArray(churches) || churches.length === 0) return;

        // Respect network constraints
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        const saveData = connection?.saveData;
        const effectiveType = connection?.effectiveType;

        const maxDefault = (saveData || effectiveType === '2g' || effectiveType === 'slow-2g') ? 5 : 20;
        const overrideLimit = parseInt(localStorage.getItem('CHURCH_DETAIL_PREFETCH_LIMIT') || '', 10);
        const limit = Number.isFinite(overrideLimit) && overrideLimit > 0 ? overrideLimit : maxDefault;

  const toPrefetch = churches.slice(0, limit).map(c => c.id).filter(Boolean);
        if (!toPrefetch.length) return;

        const detailAbort = abortRef.current; // reuse same controller for cancellation

  const detailConcurrency = 3;
        let idx = 0;
        let active = 0;
        return new Promise(resolve => {
          const launch = () => {
            if (detailAbort.signal.aborted) return resolve();
            while (active < detailConcurrency && idx < toPrefetch.length) {
              const id = toPrefetch[idx++];
              const key = churchKeys.detail(id);
              const existing = queryClient.getQueryState(key);
              if (existing?.data) {
                continue; // already cached
              }
              active++;
              queryClient.prefetchQuery({
                queryKey: key,
                queryFn: () => safeGet(`/api/churches/${id}/`),
                staleTime: 60_000,
              }).catch(() => undefined).finally(() => {
                active--;
                if (idx >= toPrefetch.length && active === 0) return resolve();
                launch();
              });
            }
            if (idx >= toPrefetch.length && active === 0) resolve();
          };
          launch();
        });
      })();

      // Households detail prefetch chain
      ;(async () => {
        await new Promise(r => setTimeout(r, 1800)); // slight extra delay
        if (signal.aborted) return;
        const hhListState = queryClient.getQueryState(householdKeys.list({}));
        const hhListData = hhListState?.data;
        if (!hhListData) return;
        let households = [];
        if (Array.isArray(hhListData?.results)) households = hhListData.results;
        else if (Array.isArray(hhListData)) households = hhListData;
        if (!Array.isArray(households) || households.length === 0) return;

        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        const saveData = connection?.saveData;
        const effectiveType = connection?.effectiveType;
        const maxDefault = (saveData || effectiveType === '2g' || effectiveType === 'slow-2g') ? 5 : 25;
        const overrideLimit = parseInt(localStorage.getItem('HOUSEHOLD_DETAIL_PREFETCH_LIMIT') || '', 10);
        const limit = Number.isFinite(overrideLimit) && overrideLimit > 0 ? overrideLimit : maxDefault;
        const toPrefetch = households.slice(0, limit).map(h => h.id).filter(Boolean);
        if (!toPrefetch.length) return;
        const detailAbort = abortRef.current;
        const detailConcurrency = 3;
        let idx = 0;
        let active = 0;
        return new Promise(resolve => {
          const launch = () => {
            if (detailAbort.signal.aborted) return resolve();
            while (active < detailConcurrency && idx < toPrefetch.length) {
              const id = toPrefetch[idx++];
              const key = householdKeys.detail(id);
              const existing = queryClient.getQueryState(key);
              if (existing?.data) {
                continue;
              }
              active++;
              queryClient.prefetchQuery({
                queryKey: key,
                queryFn: () => safeGet(`/api/churches/households/${id}/`),
                staleTime: 60_000,
              }).catch(() => undefined).finally(() => {
                active--;
                if (idx >= toPrefetch.length && active === 0) return resolve();
                launch();
              });
            }
            if (idx >= toPrefetch.length && active === 0) resolve();
          };
          launch();
        });
      })();
    });

    return () => {
      abortRef.current?.abort();
    };
  }, [isAuthenticated, user, permissions, permsLoading]);
}

export default useBackgroundPrefetch;
