import { reportOperationalError } from '@/utilities/reportOperationalError'
import { isLiveListing } from '@/utilities/websiteVehicleStatus'
import type { AutoTraderVehicle } from '@/utilities/autotrader'

export type WebsiteVehicle = AutoTraderVehicle & {
  lifecycleState?: string
  websiteOnly?: boolean
  sourceStockId?: string
  reserved?: boolean
  soldAt?: string | null
}

type Kind = 'live' | 'sold' | 'reserved'
type FeedKind = Kind | 'inventory' | 'featured'
const MAX_PAGES = 100
let legacyAccessWarned = false
type Bundle = Record<Kind, WebsiteVehicle[]>
// One cache for all three lists, so a car can never be served from two lists of different ages.
// Stock is cached in memory: fresh for 60 seconds (STOCK_CACHE_SECONDS; website spec: stock within 60 s of a DMS change), then served while it refreshes behind the
// request, and never older than 15 minutes even if the DMS is down. One refresh at a time per process.
const seconds = (name: string, fallback: number) => (Number(process.env[name]) > 0 ? Number(process.env[name]) : fallback) * 1000
const freshMs = () => seconds('STOCK_CACHE_SECONDS', 60)
const maxStaleMs = () => Math.max(freshMs(), seconds('STOCK_MAX_STALE_SECONDS', 900))
const caches = new Map<string, { fetchedAt: number; bundle: Bundle }>()
const pending = new Map<string, Promise<Bundle>>()

/** All website stock comes from the public DMS allow-list. No provider/archive fallback: an
 * outage must never resurrect an unticked sold advert or turn into a believable empty showroom. */
export function websiteStockUrl(kind: FeedKind, page = 1, pageSize = 100): URL {
  // The private website key is preferred. Until it is configured the dealer-email access the DMS still accepts keeps the site working.
  const keyed = Boolean(process.env.DMS_WEBSITE_KEY)
  if (!process.env.DMS_URL || (!keyed && !process.env.DEALER_EMAIL) || (kind === 'reserved' && !process.env.DEALER_EMAIL)) throw new Error('Website stock configuration is missing')
  if (!keyed && !legacyAccessWarned) {
    legacyAccessWarned = true
    console.warn('[dealer-site] DMS_WEBSITE_KEY is not set: using dealer-email stock access. Set the key before the DMS requires it.')
  }
  const url = new URL(process.env.DMS_URL)
  url.searchParams.delete('dealerEmail')
  url.searchParams.delete('dealerId')
  // The reserved-ad archive still requires email in the current DMS API.
  if (kind === 'reserved' || !keyed) url.searchParams.set('dealerEmail', process.env.DEALER_EMAIL!)
  for (const key of ['status', 'includeReserved', 'lifecycleState']) url.searchParams.delete(key)
  if (kind === 'reserved') url.pathname = url.pathname.replace(/\/stock\/?$/, '/reserved-ads')
  url.searchParams.delete('featured')
  // The homepage featured cars (DMS Settings > Website, 25/11/2026): one answer, no paging or filters.
  if (kind === 'featured') {
    for (const key of ['page', 'pageSize']) url.searchParams.delete(key)
    url.searchParams.set('featured', 'true')
    return url
  }
  if (kind !== 'inventory') url.searchParams.set(kind === 'sold' ? 'status' : 'includeReserved', kind === 'sold' ? 'sold' : 'true')
  url.searchParams.set('page', String(page))
  url.searchParams.set('pageSize', String(pageSize))
  return url
}

async function readPage(kind: FeedKind, page: number) {
  try {
  const response = await fetch(websiteStockUrl(kind, page), { headers: process.env.DMS_WEBSITE_KEY ? { Authorization: `Bearer ${process.env.DMS_WEBSITE_KEY}` } : {}, cache: 'no-store', signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error('Website stock feed unavailable')
  const body = await response.json()
  const data = body?.data
  if (body?.success === false || !Array.isArray(data?.vehicles) ||
      !Number.isInteger(data?.pagination?.totalPages) || data.pagination.totalPages < 0 ||
      data.pagination.totalPages > MAX_PAGES) throw new Error('Invalid website stock feed')
  const vehicles = (data.vehicles as WebsiteVehicle[]).map(vehicle => {
    if (!vehicle?.metadata?.stockId || !vehicle.vehicle || !vehicle.adverts) throw new Error('Invalid website vehicle')
    const lifecycleState = vehicle.lifecycleState ?? vehicle.metadata.lifecycleState
    return {
      ...vehicle,
      metadata: { ...vehicle.metadata, lifecycleState },
      media: { ...vehicle.media, images: (vehicle.media?.images ?? []).flatMap(image => {
        const href = image.href || (image as { url?: string }).url
        return href ? [{ ...image, href: href.replace('{resize}', 'w800') }] : []
      }) },
    }
  })
  return { vehicles, totalPages: data.pagination.totalPages as number }
  } catch (error) {
    await reportOperationalError('dms_stock_unavailable')
    throw error
  }
}

async function readAll(kind: FeedKind): Promise<WebsiteVehicle[]> {
  const first = await readPage(kind, 1)
  const vehicles = [...first.vehicles]
  for (let page = 2; page <= first.totalPages; page += 4) {
    const pages = await Promise.all(Array.from({ length: Math.min(4, first.totalPages - page + 1) },
      (_, offset) => readPage(kind, page + offset)))
    for (const result of pages) vehicles.push(...result.vehicles)
  }
  return [...new Map(vehicles.map(vehicle => [vehicle.metadata.stockId, vehicle])).values()]
}

/** Live, Reserved and sold lists are read and reconciled together and cached as one bundle (see freshMs).
 * Separate per-list caches could show an old sold choice beside a new Reserved advert. */
function refreshBundle(key: string): Promise<Bundle> {
  let request = pending.get(key)
  if (!request) {
    request = (async () => {
      const [liveRows, reservedRows, soldRows] = await Promise.all([readAll('live'), readAll('reserved'), readAll('sold')])
      const sold = soldRows.filter(vehicle => (vehicle.lifecycleState ?? vehicle.metadata.lifecycleState) === 'SOLD')
      const soldIds = new Set(sold.map(vehicle => vehicle.sourceStockId ?? vehicle.metadata.stockId))
      // Sold wins if upstream responses straddle a toggle change or an old edge cache.
      const reserved = reservedRows.filter(vehicle => vehicle.websiteOnly === true && vehicle.reserved === true &&
        !soldIds.has(vehicle.sourceStockId ?? vehicle.metadata.stockId))
      const retainedSources = new Set(reserved.map(vehicle => vehicle.sourceStockId ?? vehicle.metadata.stockId))
      const live = [...liveRows.filter(vehicle => isLiveListing(vehicle) &&
        !soldIds.has(vehicle.metadata.stockId) && !retainedSources.has(vehicle.metadata.stockId)), ...reserved]
      const bundle = { live, sold, reserved }
      // Only complete, valid reads are cached; failures throw above and are retried next request.
      caches.set(key, { bundle, fetchedAt: Date.now() })
      return bundle
    })()
    pending.set(key, request)
    const current = request
    const clear = () => { if (pending.get(key) === current) pending.delete(key) }
    void current.then(clear, clear)
  }
  return request
}

export async function getDmsWebsiteVehicles(kind: Kind): Promise<WebsiteVehicle[]> {
  const key = websiteStockUrl('live').toString()
  const cached = caches.get(key)
  const age = cached ? Date.now() - cached.fetchedAt : Infinity
  if (cached && age < freshMs()) return cached.bundle[kind]
  if (cached && age < maxStaleMs()) {
    refreshBundle(key).catch(() => {}) // failure is already reported; keep serving the last good stock until it is too old
    return cached.bundle[kind]
  }
  return (await refreshBundle(key))[kind]
}

// The unfiltered website feed also contains unselected SOLD stock. Its identities prevent
// an old Mongo snapshot from undoing a DMS toggle-off or duplicating re-advertised stock.
const inventoryCaches = new Map<string, { fetchedAt: number; rows: WebsiteVehicle[] }>()
const inventoryPending = new Map<string, Promise<WebsiteVehicle[]>>()
function refreshInventory(key: string): Promise<WebsiteVehicle[]> {
  let request = inventoryPending.get(key)
  if (!request) {
    request = readAll('inventory').then(rows => {
      inventoryCaches.set(key, { rows, fetchedAt: Date.now() })
      return rows
    })
    inventoryPending.set(key, request)
    const current = request
    const clear = () => { if (inventoryPending.get(key) === current) inventoryPending.delete(key) }
    void current.then(clear, clear)
  }
  return request
}
export async function getDmsWebsiteInventoryVehicles(): Promise<WebsiteVehicle[]> {
  const key = websiteStockUrl('inventory').toString()
  const cached = inventoryCaches.get(key)
  const age = cached ? Date.now() - cached.fetchedAt : Infinity
  if (cached && age < freshMs()) return cached.rows
  if (cached && age < maxStaleMs()) {
    refreshInventory(key).catch(() => {})
    return cached.rows
  }
  return refreshInventory(key)
}

// Homepage featured cars, in the dealer's order (DMS Settings > Website: featured cars first, then the
// newest above a minimum price). Only the stock IDs are kept: the cars themselves come from the live
// list, so the homepage never shows a car the Used Cars page doesn't. Same cache times as the stock.
const featuredCaches = new Map<string, { fetchedAt: number; ids: string[] }>()
const featuredPending = new Map<string, Promise<string[]>>()
function refreshFeatured(key: string): Promise<string[]> {
  let request = featuredPending.get(key)
  if (!request) {
    request = readPage('featured', 1).then(({ vehicles }) => {
      const ids = vehicles.map(vehicle => String(vehicle.metadata.stockId))
      featuredCaches.set(key, { ids, fetchedAt: Date.now() })
      return ids
    })
    featuredPending.set(key, request)
    const current = request
    const clear = () => { if (featuredPending.get(key) === current) featuredPending.delete(key) }
    void current.then(clear, clear)
  }
  return request
}
/** Empty when the dealer's rule finds fewer than 4 cars (the section is hidden). Throws when the feed is down. */
export async function getDmsFeaturedStockIds(): Promise<string[]> {
  const key = websiteStockUrl('featured').toString()
  const cached = featuredCaches.get(key)
  const age = cached ? Date.now() - cached.fetchedAt : Infinity
  if (cached && age < freshMs()) return cached.ids
  if (cached && age < maxStaleMs()) {
    refreshFeatured(key).catch(() => {})
    return cached.ids
  }
  return refreshFeatured(key)
}
