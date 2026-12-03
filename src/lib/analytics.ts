export type AnalyticsEvent = Record<string, string | number | boolean | undefined | Array<Record<string, string | number | undefined>>>

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | IArguments>
    gtag?: (...args: unknown[]) => void
    __mydvDirectGa4?: boolean
  }
}


/**
 * Shared MYDV event names (website upgrade spec §9), sent alongside this site's own event names so every client
 * site can be compared. The site's own names stay exactly as they were: GA4 key events, Ads conversions and
 * reports are set up on them.
 */
const SPEC_EVENTS: Record<string, string> = {
  vehicle_detail_view: 'view_vehicle',
  click_to_call: 'click_call',
  whatsapp_click: 'click_whatsapp',
  email_click: 'click_email',
  enquiry_submitted: 'enquiry_submit',
  finance_quote_started: 'finance_start',
  finance_quote_submitted: 'finance_submit',
  part_exchange_submitted: 'partex_submit',
  reservation_started: 'reserve_start',
  reservation_completed: 'reserve_complete',
}
/** Enquiry types that are a part-exchange or sell-your-car form (spec: `partex_submit`) */
const PARTEX_TYPES = new Set(['part-exchange', 'part_exchange', 'valuation', 'sell-your-car'])

export function specEventNames(name: string, parameters: Record<string, unknown> = {}): string[] {
  const names = SPEC_EVENTS[name] ? [SPEC_EVENTS[name]] : []
  if (name === 'enquiry_submitted' && PARTEX_TYPES.has(String(parameters.enquiry_type ?? parameters.form_type ?? ''))) names.push('partex_submit')
  return names
}

// Only send business context. Never put contact details, registration numbers,
// finance application answers, or free text into Google tags.
export function trackEvent(event: string, parameters: AnalyticsEvent = {}) {
  if (typeof window === 'undefined') return
  const data = Object.fromEntries(Object.entries(parameters).filter(([, value]) => value !== undefined))
  if (event !== 'view_item' && data.item_id && !data.vehicle_id) {
    data.vehicle_id = data.item_id
    delete data.item_id
  }
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event, ...data })
  if (window.__mydvDirectGa4) window.gtag?.('event', event, data)
  for (const specName of specEventNames(event, data)) {
    window.dataLayer.push({ event: specName, ...data })
    if (window.__mydvDirectGa4) window.gtag?.('event', specName, data)
  }
}

export function trackLead(formType: string, extra: AnalyticsEvent = {}) {
  trackEvent('enquiry_submitted', { form_type: formType, ...extra })
  trackEvent('generate_lead', { form_type: formType, ...extra })
}
