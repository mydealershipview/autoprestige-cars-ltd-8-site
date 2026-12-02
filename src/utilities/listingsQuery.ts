import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import type { AutoTraderVehicle } from './autotrader'
import { extractMakesAndModelsFromVehicles } from './make-model'
import { mergeVehiclesWithPayloadData } from './mergePayloadData'
import { filterVehicles, filtersFromParams, toFacetRow, type FacetRow } from './stockFilters'

// Sorting moved unchanged from src/app/api/listings/route.ts, so the /usedcars page can render the
// first page of cars on the server with exactly the same query as /api/listings.

// Sort function
export function sortListings(listings: AutoTraderVehicle[], sortBy: string, sortOrder: 'asc' | 'desc'): AutoTraderVehicle[] {
  return [...listings].sort((a, b) => {
    let aValue: any, bValue: any

    switch (sortBy) {
      case 'price':
        aValue = a.adverts?.forecourtPrice?.amountGBP || a.adverts?.retailAdverts?.totalPrice?.amountGBP || 0
        bValue = b.adverts?.forecourtPrice?.amountGBP || b.adverts?.retailAdverts?.totalPrice?.amountGBP || 0
        break
      
      case 'year':
        aValue = a.vehicle.yearOfManufacture || 0
        bValue = b.vehicle.yearOfManufacture || 0
        break
      
      case 'mileage':
        aValue = a.vehicle.odometerReadingMiles || 999999
        bValue = b.vehicle.odometerReadingMiles || 999999
        break
      
      case 'make':
        aValue = (a.vehicle.make || a.vehicle.standard?.make || '').toLowerCase()
        bValue = (b.vehicle.make || b.vehicle.standard?.make || '').toLowerCase()
        break
      
      case 'model':
        aValue = (a.vehicle.model || a.vehicle.standard?.model || '').toLowerCase()
        bValue = (b.vehicle.model || b.vehicle.standard?.model || '').toLowerCase()
        break
      
      case 'fuelType':
        aValue = (a.vehicle.fuelType || a.vehicle.standard?.fuelType || '').toLowerCase()
        bValue = (b.vehicle.fuelType || b.vehicle.standard?.fuelType || '').toLowerCase()
        break
      
      case 'dateAdded':
        aValue = new Date(a.metadata.dateOnForecourt || a.metadata.lastUpdated).getTime()
        bValue = new Date(b.metadata.dateOnForecourt || b.metadata.lastUpdated).getTime()
        break
      
      default:
        return 0
    }

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue)
    }

    if (sortOrder === 'asc') {
      return aValue - bValue
    } else {
      return bValue - aValue
    }
  })
}

/** One page of the stock listing, as /api/listings returns it and the /usedcars page renders it first. */
export interface ListingsPageData {
  results: AutoTraderVehicle[]
  totalResults: number
  pageSize: number
  page: number
  availableMakes: ReturnType<typeof extractMakesAndModelsFromVehicles>['makes']
  availableModels: ReturnType<typeof extractMakesAndModelsFromVehicles>['models']
  facets: FacetRow[]
}

/** Filters, sorts and pages the stock (query string as /api/listings takes it). Throws when stock can't be read. */
export async function queryListingsPage(searchParams: URLSearchParams): Promise<ListingsPageData> {
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = parseInt(searchParams.get('pageSize') || '20')
  const sortBy = searchParams.get('sortBy') || 'dateAdded'
  const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc'

  const allListings = await getDmsWebsiteVehicles('live')

  // Filters (one definition shared with the stock list's option counts), then sort and page
  const sortedListings = sortListings(filterVehicles(allListings, filtersFromParams(searchParams)), sortBy, sortOrder)
  const totalResults = sortedListings.length
  const startIndex = (page - 1) * pageSize
  const paginatedListings = sortedListings.slice(startIndex, startIndex + pageSize)

  // Merge paginated listings with Payload data efficiently
  const mergedListings = paginatedListings.length > 0 ? await mergeVehiclesWithPayloadData(paginatedListings) : []

  // Makes and models from all listings (not just this page)
  const availableMakesModels = extractMakesAndModelsFromVehicles(allListings)

  return {
    results: mergedListings,
    totalResults,
    pageSize,
    page,
    availableMakes: availableMakesModels.makes,
    availableModels: availableMakesModels.models,
    // Filter values of every car in stock, so the page can show live option counts
    facets: allListings.map(toFacetRow),
  }
}

/**
 * The first page is sent inside the HTML, so drop what the listing cards never show: the other photos'
 * details (the card shows the first photo and the photo count, so the count is kept), the features and
 * the advert texts. The browser's own /api/listings calls still return full vehicles.
 */
export function slimForListingCards(data: ListingsPageData): ListingsPageData {
  return {
    ...data,
    results: data.results.map((v) => {
      const images = v.media?.images ?? []
      const retailAdverts = v.adverts?.retailAdverts
        ? { ...v.adverts.retailAdverts, description: undefined, description2: undefined }
        : v.adverts?.retailAdverts
      return {
        ...v,
        media: v.media
          ? { ...v.media, images: images.map((image, i) => (i === 0 ? image : ({ href: '' } as typeof image))) }
          : v.media,
        features: [],
        adverts: v.adverts ? { ...v.adverts, retailAdverts } : v.adverts,
      } as AutoTraderVehicle
    }),
  }
}
