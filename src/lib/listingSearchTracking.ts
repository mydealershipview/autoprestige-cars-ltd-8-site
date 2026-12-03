/**
 * Search and filter events on the all-cars page (website upgrade spec §9: `search` when a search runs,
 * `filter_apply` when a filter changes). Every site keeps its filters in the page address (?make=...), so
 * this watches the address instead of each filter control:
 * - `search`: the all-cars page is reached with filters (homepage search, a filtered link, a new visit);
 * - `filter_apply`: the filters change while already on the all-cars page.
 * Paging and sort order alone send nothing. Only filter names and values are sent (no personal data).
 */
const IGNORED = new Set(['page', 'sort', 'sortBy', 'sortOrder', 'view', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'cb'])

type Send = (event: 'search' | 'filter_apply', parameters: Record<string, string | number>) => void

const filtersOf = (search: string) => {
  const entries = [...new URLSearchParams(search).entries()].filter(([key, value]) => value && !IGNORED.has(key)).sort(([a], [b]) => a.localeCompare(b))
  return { key: entries.map(([k, v]) => `${k}=${v}`).join('&'), entries }
}

// Kept outside the watcher: React can start it twice (dev Strict Mode, remounts), and the same address must
// not count twice
const seen = { path: null as string | null, filters: '' }

export function watchListingSearches(listingPath: string, send: Send): () => void {
  if (typeof window === 'undefined') return () => {}
  const check = () => {
    const { pathname, search } = window.location
    const onListing = pathname.replace(/\/$/, '') === listingPath
    const filters = filtersOf(search)
    if (onListing && filters.key && filters.key !== seen.filters) {
      const parameters: Record<string, string | number> = { filter_count: filters.entries.length, filters: filters.key.slice(0, 100) }
      for (const [key, value] of filters.entries.slice(0, 6)) parameters[`filter_${key}`.slice(0, 40)] = value.slice(0, 100)
      send(seen.path === listingPath ? 'filter_apply' : 'search', parameters)
    }
    seen.filters = onListing ? filters.key : ''
    seen.path = pathname.replace(/\/$/, '')
  }
  // Next.js changes the address with history.pushState / replaceState (no event for either): wrap both, put
  // them back on cleanup. Back / forward is popstate.
  const { pushState, replaceState } = window.history
  window.history.pushState = function (...args) { const result = pushState.apply(this, args); queueMicrotask(check); return result }
  window.history.replaceState = function (...args) { const result = replaceState.apply(this, args); queueMicrotask(check); return result }
  window.addEventListener('popstate', check)
  check()
  return () => {
    window.history.pushState = pushState
    window.history.replaceState = replaceState
    window.removeEventListener('popstate', check)
  }
}
