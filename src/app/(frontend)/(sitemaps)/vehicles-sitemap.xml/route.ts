import { getServerSideSitemap } from 'next-sitemap'
import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import { generateVehicleSlug } from '@/utilities/formatVehicleData'
import { getServerSideURL } from '@/utilities/getURL'
export const dynamic = 'force-dynamic'
export async function GET() {
  try {
    const vehicles = await getDmsWebsiteVehicles('live')
    return getServerSideSitemap(vehicles.map(vehicle => ({
      loc: `${getServerSideURL()}/usedcars/${generateVehicleSlug(vehicle)}`,
      lastmod: vehicle.metadata.lastUpdated || new Date().toISOString(),
      // Image sitemap (website spec): the car's photos, as on the car page
      images: (vehicle.media?.images ?? [])
        .map((image) => image?.href)
        .filter((href): href is string => typeof href === 'string' && href.startsWith('https://'))
        .slice(0, 10)
        .map((href) => ({ loc: new URL(href) })),
    })))
  } catch {
    console.error('Vehicle sitemap stock feed unavailable')
    return new Response('Stock feed unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
