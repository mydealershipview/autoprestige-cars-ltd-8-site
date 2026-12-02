import { stockCacheHeaders, noStoreHeaders } from '@/utilities/stockCacheHeaders'
import { NextRequest, NextResponse } from 'next/server'
import { queryListingsPage } from '../../../utilities/listingsQuery'

// Stock, filters, sorting and paging live in src/utilities/listingsQuery.ts, shared with the
// /usedcars page's first render.
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Validate page and pageSize
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')
    if (page < 1 || pageSize < 1) {
      return NextResponse.json(
        { error: 'Invalid page or pageSize parameters' },
        { status: 400, headers: noStoreHeaders }
      )
    }

    return NextResponse.json(await queryListingsPage(searchParams), { headers: stockCacheHeaders })
  } catch (error) {
    console.error('Listings API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch listings' },
      { status: 500, headers: noStoreHeaders }
    )
  }
}
