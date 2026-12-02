import Link from 'next/link'
import type { AutoTraderVehicle } from '@/utilities/autotrader'
import { formatPrice, generateVehicleSlug } from '@/utilities/formatVehicleData'
// The site's address for canonical links and structured data
const canonicalUrl = (path: string) => new URL(path, 'https://autoprestigecars.co.uk/').toString()
import { carModel, carPrice, landingIntro, landingName, slugify, type LandingPage } from '@/utilities/stockLandingPages'

export const LANDING_DEALER = { name: 'Autoprestige Cars', town: 'Bradford' }

const SHOWROOM = {
  address: "Rosse Street, Bradford, West Yorkshire BD8 9AS",
  phone: "07725 124729",
  phoneHref: "tel:07725124729",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Autoprestige+Cars+Rosse+Street+Bradford+BD8+9AS"
}

/** Make or make + model landing page (website spec §4): unique H1 and intro from the stock, every matching car. */
export default function StockLandingPage({ page }: { page: LandingPage }) {
  const name = landingName(page)
  const cars = [...page.cars].sort((a, b) => (carPrice(a) ?? Infinity) - (carPrice(b) ?? Infinity))
  const listingQuery = new URLSearchParams({ make: page.make, ...(page.model ? { model: page.model } : {}) }).toString()
  // On a make page: links to that make's model pages
  const models = page.model
    ? []
    : [...new Map(page.cars.filter((car) => carModel(car)).map((car) => [slugify(carModel(car)), carModel(car)])).entries()]
        .map(([slug, model]) => ({ slug, model, count: page.cars.filter((car) => slugify(carModel(car)) === slug).length }))
        .sort((a, b) => a.model.localeCompare(b.model))

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Used cars', path: '/usedcars' },
    { name: page.make, path: `/usedcars/${page.makeSlug}` },
    ...(page.model ? [{ name: page.model, path: page.path }] : []),
  ]
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, name: crumb.name, item: canonicalUrl(crumb.path) })),
  }

  return (
    <div className="min-h-screen bg-black">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <div className="pt-28 pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-zinc-400">
            {crumbs.map((crumb, index) => (
              <span key={crumb.path}>
                {index > 0 && <span className="mx-2">/</span>}
                {index < crumbs.length - 1 ? (
                  <Link href={crumb.path} className="hover:underline">{crumb.name}</Link>
                ) : (
                  <span className="text-zinc-300">{crumb.name}</span>
                )}
              </span>
            ))}
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2">
              <h1 className="text-4xl md:text-6xl font-black uppercase tracking-[0.08em] text-white mb-6">
                Used {name} {page.model ? '' : 'cars '}in {LANDING_DEALER.town}
              </h1>
              <p className="text-lg leading-relaxed text-zinc-300 mb-5">{landingIntro(page, LANDING_DEALER)}</p>
              <p className="text-lg leading-relaxed text-zinc-300">
                <Link href={`/usedcars?${listingQuery}`} className="text-blue-400 font-semibold hover:underline">
                  Search these cars with filters
                </Link>{' '}
                or <Link href="/usedcars" className="text-blue-400 font-semibold hover:underline">see all our cars</Link>.
              </p>
            </div>

            <aside className="rounded-2xl bg-[#111111] border border-white/10 p-6 h-fit">
              <h2 className="text-xl font-bold text-white mb-4">Visit {LANDING_DEALER.name}</h2>
              <p className="text-zinc-300 mb-5">{SHOWROOM.address}</p>
              <div className="flex flex-col gap-3">
                <a href={SHOWROOM.phoneHref} className="inline-flex justify-center rounded-lg bg-[#0c6dff] px-5 py-3 font-bold uppercase tracking-wider text-white hover:bg-blue-600">
                  Call {SHOWROOM.phone}
                </a>
                <a href={SHOWROOM.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex justify-center rounded-lg border border-white/20 px-5 py-3 font-semibold text-white hover:bg-white/10">
                  Get directions
                </a>
              </div>
            </aside>
          </div>

          {models.length > 1 && (
            <section className="mt-12" aria-labelledby="models-heading">
              <h2 id="models-heading" className="text-xl font-bold text-white mb-4">{page.make} models in stock</h2>
              <ul className="flex flex-wrap gap-3">
                {models.map(({ slug, model, count }) => (
                  <li key={slug}>
                    <Link href={`/usedcars/${page.makeSlug}/${slug}`} className="inline-flex rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:border-[#0c6dff] hover:text-blue-400">
                      {model} ({count})
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-12" aria-labelledby="cars-heading">
            <h2 id="cars-heading" className="text-2xl md:text-3xl font-bold text-white mb-6">
              {cars.length} used {name} {cars.length === 1 ? 'car' : 'cars'} in stock
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {cars.map((car: AutoTraderVehicle) => {
                const image = car.media?.images?.[0]?.href
                const title = [car.vehicle.yearOfManufacture, car.vehicle.make || car.vehicle.standard?.make, car.vehicle.model || car.vehicle.standard?.model].filter(Boolean).join(' ')
                return (
                  <Link key={car.metadata.stockId} href={`/usedcars/${generateVehicleSlug(car)}`} className="group rounded-xl border border-white/10 bg-[#111111] overflow-hidden hover:border-[#0c6dff] transition-colors">
                    <div className="aspect-[4/3] bg-[#1a1a1a] overflow-hidden">
                      {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={image} alt={title} loading="lazy" className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                      ) : null}
                    </div>
                    <div className="p-4">
                      <p className="font-semibold text-white">{title}</p>
                      <p className="text-sm text-zinc-400 line-clamp-1">{car.vehicle.derivative || car.vehicle.standard?.derivative}</p>
                      <p className="mt-2 text-lg font-bold text-white">{formatPrice(carPrice(car))}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
