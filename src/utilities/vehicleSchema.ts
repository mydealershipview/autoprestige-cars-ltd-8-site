import type { AutoTraderVehicle } from './autotrader'

/** Car structured data for a car page (upgrade spec acceptance: Car on every car page, as on MWA, Empire, Ideal, Motor Time). */
export function vehicleSchema(vehicle: AutoTraderVehicle, url: string) {
  const make = vehicle.vehicle.make || vehicle.vehicle.standard?.make || ''
  const model = vehicle.vehicle.model || vehicle.vehicle.standard?.model || ''
  const year = vehicle.vehicle.yearOfManufacture
  const mileage = vehicle.vehicle.odometerReadingMiles
  const price = vehicle.adverts?.forecourtPrice?.amountGBP ??
    vehicle.adverts?.retailAdverts?.totalPrice?.amountGBP ??
    vehicle.adverts?.retailAdverts?.suppliedPrice?.amountGBP
  return {
    '@context': 'https://schema.org',
    '@type': 'Car',
    '@id': `${url}#car`,
    url,
    name: [year, make, model].filter(Boolean).join(' '),
    brand: { '@type': 'Brand', name: make },
    model,
    ...(year ? { vehicleModelDate: String(year) } : {}),
    ...(mileage != null ? {
      mileageFromOdometer: { '@type': 'QuantitativeValue', value: mileage, unitCode: 'SMI' },
    } : {}),
    ...(vehicle.vehicle.fuelType ? { fuelType: vehicle.vehicle.fuelType } : {}),
    ...(vehicle.media?.images?.[0]?.href ? { image: vehicle.media.images[0].href } : {}),
    offers: {
      '@type': 'Offer',
      url,
      availability: vehicle.metadata?.lifecycleState === 'SOLD' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      priceCurrency: 'GBP',
      ...(price != null ? { price } : {}),
    },
  }
}
