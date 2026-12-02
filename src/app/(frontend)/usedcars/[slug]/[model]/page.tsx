import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import StockLandingPage, { LANDING_DEALER } from '@/components/StockLandingPage'
import { findCategoryPage, findModelPage, isCategoryGroup, landingMeta } from '@/utilities/stockLandingPages'
// The site's address for canonical links, and its share image (as the homepage)
const canonicalUrl = (path: string) => new URL(path, 'https://autoprestigecars.co.uk/').toString()
const defaultOgImage = canonicalUrl('/website-template-OG.webp')
const dealerBrand = 'Autoprestige Cars'

/**
 * /usedcars/{make}/{model} (e.g. /usedcars/ford/fiesta): make + model landing page, and
 * /usedcars/body/{type}, /usedcars/fuel/{fuel}, /usedcars/price/{band}: body type, fuel and price band pages
 * (website spec §4). Not found when no car matches; fewer than 3 cars: shown, but noindex,follow.
 */
type Params = { params: Promise<{ slug: string; model: string }> }

async function modelPage(slug: string, model: string) {
  if (!/^[a-z0-9-]+$/.test(slug) || !/^[a-z0-9-]+$/.test(model)) return null
  // A stock read failure is an error page (5xx), not "not found", so search engines don't drop the page
  const stock = await getDmsWebsiteVehicles('live')
  return isCategoryGroup(slug) ? findCategoryPage(stock, slug, model) : findModelPage(stock, slug, model)
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, model } = await params
  const page = await modelPage(slug, model)
  if (!page) notFound()
  const { title, description } = landingMeta(page, LANDING_DEALER)
  return {
    title: { absolute: title },
    description,
    // A price band with the same cars as a cheaper band points search engines there (no duplicate pages)
    alternates: { canonical: canonicalUrl(page.canonicalPath ?? page.path) },
    robots: page.indexable ? undefined : { index: false, follow: true },
    openGraph: { title, description, url: canonicalUrl(page.path), type: 'website', locale: 'en_GB', images: [{ url: defaultOgImage, alt: dealerBrand }] },
  }
}

export default async function ModelLandingPage({ params }: Params) {
  const { slug, model } = await params
  const page = await modelPage(slug, model)
  if (!page) notFound()
  return <StockLandingPage page={page} />
}
