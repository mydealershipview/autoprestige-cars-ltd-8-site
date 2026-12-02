import Link from 'next/link'
import { getDmsWebsiteVehicles } from '@/lib/services/dmsWebsiteStock'
import type { AutoTraderVehicle } from '@/utilities/autotrader'
import type { AreaPage as AreaPageData } from '@/utilities/areaPages'
import { formatPrice, generateVehicleSlug } from '@/utilities/formatVehicleData'
// The site's address for canonical links and structured data
const canonicalUrl = (path: string) => new URL(path, 'https://autoprestigecars.co.uk/').toString()

const SHOWROOM = {
  name: 'Autoprestige Cars',
  address: 'Rosse Street, Bradford, West Yorkshire BD8 9AS',
  phone: '07725 124729',
  phoneHref: 'tel:07725124729',
  hours: ['Monday to Friday: 10am to 6pm', 'Saturday: 10am to 4pm', 'Sunday: closed'],
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Autoprestige+Cars+Rosse+Street+Bradford+BD8+9AS',
}

const price = (v: AutoTraderVehicle) => v.adverts?.forecourtPrice?.amountGBP || v.adverts?.retailAdverts?.totalPrice?.amountGBP || null
const added = (v: AutoTraderVehicle) => new Date(v.metadata.dateOnForecourt || v.metadata.lastUpdated || 0).getTime()

/** The newest cars in stock, so each area page shows what's on the forecourt today. */
async function latestCars(count: number): Promise<AutoTraderVehicle[] | null> {
  try {
    const stock = await getDmsWebsiteVehicles('live')
    return [...stock].sort((a, b) => added(b) - added(a)).slice(0, count)
  } catch (error) {
    // The page still renders its text and contact details; the stock link below always works
    console.error('Area page: stock unavailable', error)
    return null
  }
}

export default async function AreaPage({ area }: { area: AreaPageData }) {
  const cars = await latestCars(6)
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: area.questions.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: canonicalUrl('/') },
        { '@type': 'ListItem', position: 2, name: area.heading, item: canonicalUrl(`/${area.slug}`) },
      ],
    },
  ]

  return (
    <div className="min-h-screen bg-black">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <div className="pt-28 pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-zinc-400">
            <Link href="/" className="hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-zinc-300">{area.heading}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2">
              <h1 className="text-4xl md:text-6xl font-black uppercase tracking-[0.08em] text-white mb-6">{area.heading}</h1>
              {area.text.map((paragraph) => (
                <p key={paragraph} className="text-lg leading-relaxed text-zinc-300 mb-5">
                  {paragraph}
                </p>
              ))}
            </div>

            <aside className="rounded-2xl bg-[#111111] border border-white/10 p-6 h-fit">
              <h2 className="text-xl font-bold text-white mb-4">Visit {SHOWROOM.name}</h2>
              <p className="text-zinc-300 mb-4">{SHOWROOM.address}</p>
              <ul className="text-zinc-300 mb-5 space-y-1 text-sm">
                {SHOWROOM.hours.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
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

          <section className="mt-14">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="text-2xl md:text-3xl font-bold text-white">Latest cars in stock</h2>
              <Link href="/usedcars" className="text-blue-400 font-semibold hover:underline whitespace-nowrap">
                View all cars
              </Link>
            </div>
            {cars && cars.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {cars.map((car) => {
                  const image = car.media?.images?.[0]?.href
                  const name = [car.vehicle.yearOfManufacture, car.vehicle.make || car.vehicle.standard?.make, car.vehicle.model || car.vehicle.standard?.model].filter(Boolean).join(' ')
                  return (
                    <Link key={car.metadata.stockId} href={`/usedcars/${generateVehicleSlug(car)}`} className="group rounded-xl border border-white/10 bg-[#111111] overflow-hidden hover:border-[#0c6dff] transition-colors">
                      <div className="aspect-[4/3] bg-[#1a1a1a] overflow-hidden">
                        {image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={image} alt={name} loading="lazy" className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                        ) : null}
                      </div>
                      <div className="p-4">
                        <p className="font-semibold text-white">{name}</p>
                        <p className="text-sm text-zinc-400 line-clamp-1">{car.vehicle.derivative || car.vehicle.standard?.derivative}</p>
                        <p className="mt-2 text-lg font-bold text-white">{formatPrice(price(car))}</p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <p className="text-zinc-300">
                See every car we have in stock on our <Link href="/usedcars" className="text-blue-400 font-semibold hover:underline">used cars page</Link>.
              </p>
            )}
          </section>

          <section className="mt-14 max-w-3xl">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-6">Questions</h2>
            <dl className="space-y-5">
              {area.questions.map(({ q, a }) => (
                <div key={q}>
                  <dt className="font-semibold text-white">{q}</dt>
                  <dd className="text-zinc-300 mt-1">{a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  )
}
