// Car page view for the dealer's DMS (MYDV "Website views" on the Dashboard and each car page).
// The visitor's browser sends one small ping straight to the DMS, so the DMS sees the visitor's own
// IP: it counts each visitor once per car per 30 minutes and ignores unknown or binned cars.
// The body goes as plain text (a "simple" cross-site request: no preflight, no CORS change needed);
// the DMS reads it as JSON. Only the stock ID is sent: no personal data, no cookies needed.
const DMS_VIEW_URL = 'https://mydealershipview.com/api/listings/view'
const SAME_VISITOR_MS = 30 * 60 * 1000

export function sendDmsCarView(stockId: string | null | undefined) {
  if (typeof window === 'undefined' || !stockId) return
  // Local development never counts against the live DMS
  if (/^(localhost|127\.|0\.0\.0\.0|\[::1\]|192\.168\.)/.test(window.location.hostname)) return

  // Re-renders and quick reloads in the same tab send nothing new (the DMS dedupes too)
  const key = `mydv-dms-view:${stockId}`
  try {
    const last = Number(window.sessionStorage.getItem(key) || 0)
    if (Date.now() - last < SAME_VISITOR_MS) return
    window.sessionStorage.setItem(key, String(Date.now()))
  } catch {
    // Storage blocked (private mode): still send; the DMS dedupes by visitor
  }

  const body = JSON.stringify({ stockId })
  try {
    if (navigator.sendBeacon?.(DMS_VIEW_URL, body)) return
  } catch {
    // fall through to fetch
  }
  fetch(DMS_VIEW_URL, { method: 'POST', body, mode: 'no-cors', credentials: 'omit', keepalive: true }).catch(() => {})
}
