import { notFound } from 'next/navigation'
import { getVehicleDetails } from '@/lib/services/vehicleDetails'
import { cache } from 'react'
const readVehicleDetails = cache(getVehicleDetails)
import {
  ArrowLeft,
  Car,
} from 'lucide-react'
import { AutoTraderVehicle } from '@/utilities/autotrader'
import Link from 'next/link'
import type { Metadata } from 'next'
import VehicleClient from './_components/VehicleClient'
import { vehicleSchema } from '@/utilities/vehicleSchema'
import { getDealershipInfo } from '@/lib/services/dealership.service'
import { mapDealershipInfoToContactData, showroomTown } from '@/utilities/dealershipInfo'
// The site's address for canonical links, and its share image (as the homepage)
const canonicalUrl = (path: string) => new URL(path, 'https://autoprestigecars.co.uk/').toString()
const defaultOgImage = canonicalUrl('/website-template-OG.webp')
const dealerBrand = 'Autoprestige Cars'
import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import StockLandingPage, { LANDING_DEALER } from '@/components/StockLandingPage'
import { findMakePage, landingMeta, type LandingPage } from '@/utilities/stockLandingPages'

/**
 * /usedcars/{make} (e.g. /usedcars/ford) is a make landing page when that make is in stock (website spec §4).
 * Car addresses end in the car's year and stock ID, so they never match a make: for them this returns null and
 * the car page works exactly as before. If the stock can't be read, the address is treated as a car page.
 */
async function makeLandingPage(slug: string): Promise<LandingPage | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null
  try {
    return findMakePage(await getDmsWebsiteVehicles('live'), slug)
  } catch (error) {
    console.error('Make landing page: stock unavailable', error)
    return null
  }
}

/** Title, description, canonical and robots for a make or make + model landing page. */
function landingPageMetadata(page: LandingPage): Metadata {
  const { title, description } = landingMeta(page, LANDING_DEALER)
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: canonicalUrl(page.path) },
    // Spec §4: fewer than 3 cars is a thin page: kept for visitors, not offered to search engines
    robots: page.indexable ? undefined : { index: false, follow: true },
    openGraph: { title, description, url: canonicalUrl(page.path), type: 'website', locale: 'en_GB', images: [{ url: defaultOgImage, alt: dealerBrand }] },
  }
}


interface VehicleResponse {
  vehicle: AutoTraderVehicle
  similarProducts: AutoTraderVehicle[]
  totalSimilar: number
}

// export const revalidate = 60 // Revalidate every hour

// export const generateStaticParams = async () => {
//   try {
//     console.log('Generating static params for vehicle pages...')
//     const allVehicles = await fetchAllAutoTraderListings()

//     const slugs = allVehicles.map((vehicle) => ({
//       slug: generateVehicleSlug(vehicle)
//     }))

//     console.log(`Generated ${slugs.length} static params for vehicle pages`)
//     return slugs
//   } catch (error) {
//     console.error('Error generating static params:', error)
//     // Return empty array to prevent build failure
//     return []
//   }
// }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const landing = await makeLandingPage(slug)
  if (landing) return landingPageMetadata(landing)
  const dealership = await getDealershipInfo()
  const dealershipName = dealership.name
  const dealershipCity = showroomTown(dealership)

  const parseSlug = (slug: string) => {
    const parts = slug.split('-')
    if (parts.length < 4) return null

    const stockId = parts[parts.length - 1]
    const year = parts[parts.length - 2]
    const model = parts.slice(1, -2).join('-')
    const make = parts[0]

    return { make, model, year, stockId }
  }

  const slugData = parseSlug(slug)

  // Fallback metadata
  const fallbackMetadata: Metadata = {
    title: `Quality Used Car For Sale | ${dealershipName}`,
    description: `Discover this quality used car at ${dealershipName}. Expert valuations, finance options, and customer-first support.`,
    openGraph: {
      title: `Quality Used Car For Sale | ${dealershipName}`,
      description: `Premium quality used car available at ${dealershipName}. Finance options and part exchange welcome.`,
      type: 'website',
      locale: 'en_GB',
    },
  }

  if (!slugData) {
    notFound()
  }

  try {
    const data = await readVehicleDetails(slugData.stockId)
    if (!data) notFound()
    const vehicle = data.vehicle

    if (!vehicle) {
      return fallbackMetadata
    }

    const make = vehicle.vehicle.make || vehicle.vehicle.standard?.make || 'Quality'
    const model = vehicle.vehicle.model || vehicle.vehicle.standard?.model || 'Used Car'
    const year = vehicle.vehicle.yearOfManufacture || ''
    const price = vehicle.adverts.forecourtPrice?.amountGBP || vehicle.adverts.retailAdverts?.suppliedPrice?.amountGBP
    const mileage = vehicle.vehicle.odometerReadingMiles
    const fuelType = vehicle.vehicle.fuelType || vehicle.vehicle.standard?.fuelType
    const transmission = vehicle.vehicle.transmissionType || vehicle.vehicle.standard?.transmissionType
    const bodyType = vehicle.vehicle.bodyType || vehicle.vehicle.standard?.bodyType

    const priceText = price ? ` for £${price.toLocaleString()}` : ''
    const mileageText = mileage ? ` with ${mileage.toLocaleString()} miles` : ''

    const title = `${year ? `${year} ` : ''}${make} ${model}${priceText} | Used Cars ${dealershipCity} | ${dealershipName}`
    const description = `${year ? `${year} ` : ''}${make} ${model}${mileageText}. ${fuelType ? `${fuelType} engine` : ''}${transmission ? `, ${transmission} transmission` : ''}${bodyType ? `, ${bodyType} body style` : ''}. Quality used car with finance options available at ${dealershipName}.`


    // A sold car's title and description must not offer it for sale or quote its price (as on the other sites).
    const sold = vehicle.metadata?.lifecycleState === 'SOLD'
    const vehicleName = `${year ? `${year} ` : ''}${make} ${model}`
    const soldDescription = `This ${vehicleName} has been sold by ${dealershipName}. See similar cars in stock now.`

    return {
      // Habib 02/12/2026: sold cars are hidden from search engines (links still followed to similar cars)
      ...(sold ? { robots: { index: false, follow: true } } : {}),
      title: sold
        ? `${vehicleName} - Sold | ${dealershipName}`
        : title.length > 60
          ? `Buy Used ${year ? `${year} ` : ''}${make} ${model} | ${dealershipName}`
          : title,
      description: sold ? soldDescription : description.length > 160 ? description.substring(0, 157) + '...' : description,
      openGraph: {
        title: sold ? `${vehicleName} - Sold` : `${year ? `${year} ` : ''}${make} ${model}${priceText}`,
        description: sold ? soldDescription : `Premium quality ${make} ${model}${mileageText} available at ${dealershipName}. Finance options and part exchange welcome.`,
        type: 'website',
        locale: 'en_GB',
        images: vehicle.media?.images?.length > 0 ? [
          {
            url: vehicle.media.images[0].href,
            alt: `${year ? `${year} ` : ''}${make} ${model}`,
          }
        ] : undefined,
      },
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'digest' in error) throw error
    console.error('Error generating metadata for vehicle:', error)
    return fallbackMetadata
  }
}

export default async function IndividualListingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const landing = await makeLandingPage(slug)
  if (landing) return <StockLandingPage page={landing} />
  const dealership = await getDealershipInfo()
  const contactData = mapDealershipInfoToContactData(dealership)

  const parseSlug = (slug: string) => {
    const parts = slug.split('-')
    if (parts.length < 4) return null

    const stockId = parts[parts.length - 1]
    const year = parts[parts.length - 2]
    const model = parts.slice(1, -2).join('-')
    const make = parts[0]

    return { make, model, year, stockId }
  }

  const fetchVehicleDetails = async () => {
    const slugData = parseSlug(slug)
    if (!slugData) {
      return null
    }

    return readVehicleDetails(slugData.stockId)
  }

  const vehicleDetails = await fetchVehicleDetails()

  if (!vehicleDetails) {
    notFound()
  }

  const { vehicle, similarProducts } = vehicleDetails

  const contactPhone =
    contactData?.phoneNumbers?.find((entry) => entry.isPrimary)?.number ||
    contactData?.phoneNumbers?.[0]?.number ||
    ''

  // WhatsApp must always go to the dealership mobile (07725 124729)
  const whatsappNumber = '447725124729'
  const contactEmail =
    contactData?.emailAddresses?.find((entry) => entry.isPrimary)?.email ||
    contactData?.emailAddresses?.[0]?.email ||
    ''

  const jsonLd = vehicleSchema(vehicle, canonicalUrl(`/usedcars/${slug}`))

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    <VehicleClient
      vehicle={vehicle}
      similarVehicles={vehicle.metadata?.lifecycleState === 'SOLD' ? similarProducts : []}
      dealershipName={dealership.name}
      phoneNumber={contactPhone}
      whatsappNumber={whatsappNumber}
      emailAddress={contactEmail}
    />
    </>
  )
}
