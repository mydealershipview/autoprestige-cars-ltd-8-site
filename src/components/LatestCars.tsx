import Link from 'next/link'
import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import type { AutoTraderVehicle } from '@/utilities/autotrader'
import { formatPrice, generateVehicleSlug } from '@/utilities/formatVehicleData'

const price = (v: AutoTraderVehicle) => v.adverts?.forecourtPrice?.amountGBP || v.adverts?.retailAdverts?.totalPrice?.amountGBP || null
const added = (v: AutoTraderVehicle) => new Date(v.metadata.dateOnForecourt || v.metadata.lastUpdated || 0).getTime()

/**
 * The newest cars in stock as cards (same cards as the area pages). Used on the 404 page (website spec §5:
 * "404 page includes search and latest stock"). Nothing is shown when the stock can't be read.
 */
export default async function LatestCars({ count = 3 }: { count?: number }) {
  let cars: AutoTraderVehicle[] = []
  try {
    cars = [...(await getDmsWebsiteVehicles('live'))].sort((a, b) => added(b) - added(a)).slice(0, count)
  } catch (error) {
    console.error('Latest cars: stock unavailable', error)
    return null
  }
  if (cars.length === 0) return null

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {cars.map((car) => {
        const image = car.media?.images?.[0]?.href
        const name = [car.vehicle.yearOfManufacture, car.vehicle.make || car.vehicle.standard?.make, car.vehicle.model || car.vehicle.standard?.model].filter(Boolean).join(' ')
        return (
          <Link key={car.metadata.stockId} href={`/usedcars/${generateVehicleSlug(car)}`} className="group overflow-hidden rounded-xl border border-white/10 bg-[#111111] text-left transition-colors hover:border-[#0c6dff]">
            <div className="aspect-[4/3] overflow-hidden bg-[#1a1a1a]">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt={name} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
              ) : null}
            </div>
            <div className="p-4">
              <p className="font-semibold text-white">{name}</p>
              <p className="line-clamp-1 text-sm text-zinc-400">{car.vehicle.derivative || car.vehicle.standard?.derivative}</p>
              <p className="mt-2 text-lg font-bold text-white">{formatPrice(price(car))}</p>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
