
import type { Metadata } from 'next'
import UsedCarsComponent from './_components'
import { getDealershipInfo } from '@/lib/services/dealership.service'
import { queryListingsPage, slimForListingCards, type ListingsPageData } from '@/utilities/listingsQuery'

export async function generateMetadata(): Promise<Metadata> {
  const dealership = await getDealershipInfo()

  return {
    title: `Used Cars | ${dealership.name}`,
    description:
      `Browse quality used cars from ${dealership.name}. Finance options and part exchange available.`,
    openGraph: {
      title: `Used Cars | ${dealership.name}`,
      description: `Discover quality used cars from ${dealership.name}.`,
      type: 'website',
      locale: 'en_GB',
    },
  }
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/**
 * The first page of cars, rendered on the server so search engines and first paint see the stock
 * (website spec: stock in the initial HTML). Same query as the listing's own /api/listings call
 * (20 per page, highest price first unless the address says otherwise). If the stock cannot be read
 * here the page renders as before and the browser loads the cars itself.
 */
async function initialListings(searchParams: SearchParams): Promise<ListingsPageData | null> {
  // Read the URL outside the try: Next.js signals per-request rendering by throwing here, and that must not be caught
  const entries = Object.entries(await searchParams)
  try {
    const params = new URLSearchParams()
    for (const [key, value] of entries) {
      const first = Array.isArray(value) ? value[0] : value
      if (first !== undefined) params.set(key, first)
    }
    const page = parseInt(params.get('page') || '1', 10)
    if (!(page >= 1)) return null
    params.set('page', String(page))
    params.set('pageSize', '20')
    params.set('sortBy', params.get('sortBy') || 'price')
    params.set('sortOrder', params.get('sortOrder') || 'desc')
    return slimForListingCards(await queryListingsPage(params))
  } catch (error) {
    console.error('Used cars: server-side stock failed, the browser will load it:', error)
    return null
  }
}

export default async function UsedCarsPage({ searchParams }: { searchParams: SearchParams }) {
  // No loading placeholder: the page is rendered per request with the first page of cars already in it
  return <UsedCarsComponent listingsData={null} initialData={await initialListings(searchParams)} />
}
