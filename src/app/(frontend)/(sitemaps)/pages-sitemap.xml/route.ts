import { getServerSideURL } from '@/utilities/getURL'
import { getServerSideSitemap } from 'next-sitemap'
import { unstable_cache } from 'next/cache'
import { AREA_PAGES } from '@/utilities/areaPages'
import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import { indexableLandingPages } from '@/utilities/stockLandingPages'

const getPagesSitemap = unstable_cache(
  async () => {
    const SITE_URL = getServerSideURL()

    const dateFallback = new Date().toISOString()

    // All static pages from the frontend directory structure
    const staticPages = [
      // Home page
      {
        loc: `${SITE_URL}/`,
        lastmod: dateFallback,
        changefreq: 'daily' as const,
        priority: 1.0,
      },
      // Main category pages
      {
        loc: `${SITE_URL}/usedcars`,
        lastmod: dateFallback,
        changefreq: 'daily' as const,
        priority: 0.9,
      },
      {
        loc: `${SITE_URL}/posts`,
        lastmod: dateFallback,
        changefreq: 'weekly' as const,
        priority: 0.8,
      },
      {
        loc: `${SITE_URL}/search`,
        lastmod: dateFallback,
        changefreq: 'weekly' as const,
        priority: 0.7,
      },
      // Service pages
      {
        loc: `${SITE_URL}/finance`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.8,
      },
      {
        loc: `${SITE_URL}/warranty`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.7,
      },
      {
        loc: `${SITE_URL}/promotions`,
        lastmod: dateFallback,
        changefreq: 'weekly' as const,
        priority: 0.7,
      },
      {
        loc: `${SITE_URL}/valuation`,
        lastmod: dateFallback,
        changefreq: 'weekly' as const,
        priority: 0.8,
      },
      {
        loc: `${SITE_URL}/offers/reg-plates`,
        lastmod: dateFallback,
        changefreq: 'weekly' as const,
        priority: 0.8,
      },
      {
        loc: `${SITE_URL}/contents/profile`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.6,
      },
      // Customer experience pages
      {
        loc: `${SITE_URL}/testimonials`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.7,
      },
      {
        loc: `${SITE_URL}/vacancies`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.6,
      },
      // User features
      {
        loc: `${SITE_URL}/wishlist`,
        lastmod: dateFallback,
        changefreq: 'weekly' as const,
        priority: 0.5,
      },
      {
        loc: `${SITE_URL}/reservation/success`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.3,
      },
      // Legal pages
      {
        loc: `${SITE_URL}/privacy-policy`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.4,
      },
      {
        loc: `${SITE_URL}/terms`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.4,
      },
      {
        loc: `${SITE_URL}/cookie-policy`,
        lastmod: dateFallback,
        changefreq: 'monthly' as const,
        priority: 0.4,
      },
    ]


    // Make and make + model landing pages with 3+ cars in stock (website spec 4); the rest is noindex
    const landingPaths = await getDmsWebsiteVehicles('live')
      .then((stock) => indexableLandingPages(stock).map((page) => page.path))
      .catch((error) => {
        console.error('Pages sitemap: stock unavailable, landing pages left out this time', error)
        return [] as string[]
      })

    // Area pages ("/used-cars-leeds" etc., website spec section 6)
    return [
      ...landingPaths.map((path) => ({ loc: `${SITE_URL}${path}`, lastmod: dateFallback, changefreq: 'daily' as const, priority: 0.7 })),
      ...staticPages,
      ...AREA_PAGES.map(({ slug }) => ({
        loc: `${SITE_URL}/${slug}`,
        lastmod: dateFallback,
        changefreq: 'weekly' as const,
        priority: 0.6,
      })),
    ]
  },
  ['pages-sitemap-landing-v2'],
  {
    tags: ['pages-sitemap'],
    revalidate: 86400, // Revalidate daily since these are static pages
  },
)

export async function GET() {
  const sitemap = await getPagesSitemap()

  return getServerSideSitemap(sitemap)
}
