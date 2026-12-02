import { getGoogleReviews } from '@/lib/services/googleReviews'
import { indexableLandingPages } from '@/utilities/stockLandingPages'
import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import { extractMakesAndModelsFromVehicles } from '@/utilities/make-model'
import React from 'react'
import Navigation from './Navigation'
import Footer from './Footer'
import { getDealershipInfo } from '@/lib/services/dealership.service'
import { mapDealershipInfoToContactData } from '@/utilities/dealershipInfo'

type Props = {
  children: React.ReactNode
}

const Layout = async ({ children }: Props) => {
  const fetchAvailableMakesAndModels = async () => {
    try {
      return extractMakesAndModelsFromVehicles(await getDmsWebsiteVehicles('live'))
    } catch (err) {
      console.error('Failed to fetch available makes and models:', err)
      return { makes: [], models: [] }
    }
  }

  const dealership = await getDealershipInfo()
  const contactData = mapDealershipInfoToContactData(dealership)
  const { makes, models } = await fetchAvailableMakesAndModels()

  // Make landing pages with 3+ cars, for the footer's Browse by make row (website spec 3/4)
  const makeLinks = await getDmsWebsiteVehicles('live')
    .then((stock) => indexableLandingPages(stock).filter((page) => page.kind === 'make').map((page) => ({ path: page.path, make: page.make })))
    .catch((error) => {
      console.error('Footer make links: stock unavailable', error)
      return []
    })
  // Live Google rating for the footer on every page (website spec §7); null when Google can't be read
  const google = await getGoogleReviews()
  const googleRating = google ? { rating: google.rating, count: google.count, placeUri: google.placeUri } : null

  return (
    <>
      {/* Accessibility (spec §8): keyboard users can jump past the menu */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-black focus:shadow-lg"
      >
        Skip to content
      </a>
      <Navigation
        contactData={contactData}
        dealershipName={dealership.name}
        dealershipTagline={dealership.tagline}
        logoUrl={dealership.logoUrl}
        isPromotionsEnabled
        makes={makes || []}
        models={models || []}
      />
      {/* overflow-x-clip: nothing may make phones scroll sideways (clip keeps sticky elements working) */}
      <div id="main-content" tabIndex={-1} className="outline-none overflow-x-clip">
        {children}
      </div>
      <Footer makeLinks={makeLinks}
        googleRating={googleRating}
        contactData={contactData}
        dealershipName={dealership.name}
        makes={makes}
        models={models}
      />
    </>
  )
}

export default Layout
