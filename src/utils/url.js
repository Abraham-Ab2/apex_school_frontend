// Small helpers to ensure we don’t request insecure localhost assets on HTTPS pages
// and to choose a sensible API base URL for different environments.

export function fixInsecureAssetUrl(url) {
  if (!url) return url;
  try {
    const pageIsHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const parsed = new URL(url, currentOrigin);

    // If page is HTTPS and the asset points to localhost over HTTP, rewrite to current origin
    if (
      pageIsHttps &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') &&
      currentOrigin
    ) {
      return `${currentOrigin}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    return parsed.href;
  } catch {
    // Not a valid absolute URL; if it looks like a relative path, return as-is
    return url;
  }
}

export function getApiBaseUrl() {
  // Prefer explicit env var when available
  const envUrl = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_API_BASE_URL : undefined;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.replace(/\/?$/, '');
  }
  // Fallback to current origin (works when frontend is served by the same Django app)
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  // Last resort default (dev)
  return 'http://127.0.0.1:8000';
}

// Derive a WebSocket base URL from the API base URL (ws:// or wss://)
// ...WebSocket URL helpers removed: now handled by SSE or other mechanism...
