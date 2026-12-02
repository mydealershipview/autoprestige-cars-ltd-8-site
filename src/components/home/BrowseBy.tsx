import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import { carPrice, indexableLandingPages } from '@/utilities/stockLandingPages'
import BrowseByTabs, { type BrowseGroup } from './BrowseByTabs'

/** Site colours for the section heading (each dealer site sets its own; the tabs set theirs in BrowseByTabs) */
const STYLE = {
  section: 'bg-black',
  eyebrow: 'text-blue-400',
  heading: 'text-white',
  intro: 'text-zinc-400',
}

const GROUPS: { kind: BrowseGroup['kind']; title: string }[] = [
  { kind: 'make', title: 'Make' },
  { kind: 'body', title: 'Body type' },
  { kind: 'fuel', title: 'Fuel' },
  { kind: 'price', title: 'Price' },
]

/**
 * Homepage "Browse by" section (website spec §3 item 4): make, body type, fuel and price band, each linking to
 * its landing page. Only pages with 3+ cars (the ones search engines see); built from the live stock. Hidden when
 * the stock can't be read or nothing qualifies (spec: never render an empty section).
 */
export default async function BrowseBy() {
  let pages: Awaited<ReturnType<typeof indexableLandingPages>> = []
  try {
    pages = indexableLandingPages(await getDmsWebsiteVehicles('live'))
  } catch (error) {
    console.error('Browse by: stock unavailable', error)
    return null
  }
  const groups: BrowseGroup[] = GROUPS.map(({ kind, title }) => {
    // Each tile shows a photo of a real car from that group; no photo is used twice in the same tab
    const used = new Set<string>()
    return {
      kind,
      title,
      items: pages
        .filter((page) => page.kind === kind)
        .map((page) => {
          const prices = page.cars.map(carPrice).filter((price): price is number => typeof price === 'number' && price > 0)
          const photos = page.cars.map((car) => car.media?.images?.[0]?.href).filter((href): href is string => Boolean(href))
          const photo = photos.find((href) => !used.has(href)) ?? photos[0]
          if (photo) used.add(photo)
          return {
            path: page.path,
            label: page.label,
            count: page.cars.length,
            from: prices.length ? Math.min(...prices) : null,
            image: photo ? photo.replace('/w800/', '/w480/') : null,
          }
        }),
    }
  }).filter((group) => group.items.length > 0)
  if (groups.length === 0) return null

  return (
    <section className={`${STYLE.section} py-16`} aria-labelledby="browse-by-heading">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <p className={`text-sm font-semibold uppercase tracking-widest ${STYLE.eyebrow}`}>Find your next car</p>
          <h2 id="browse-by-heading" className={`mt-2 text-3xl font-black uppercase tracking-widest lg:text-4xl ${STYLE.heading}`}>Browse our cars</h2>
          <p className={`mt-3 ${STYLE.intro}`}>Explore what&apos;s in stock today by make, body type, fuel or price.</p>
        </div>
        <BrowseByTabs groups={groups} />
      </div>
    </section>
  )
}
