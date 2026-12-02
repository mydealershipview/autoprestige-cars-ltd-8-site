import type { AutoTraderVehicle } from '@/utilities/autotrader'

/**
 * Stock landing pages (website upgrade spec §4: "indexable landing pages for make, make + model, body type, fuel
 * and price band wherever 3 or more vehicles match. Each gets a unique H1, intro paragraph and meta. Thinner
 * combinations are noindex,follow"). Addresses:
 *   /used-cars/{make}                 /used-cars/{make}/{model}
 *   /used-cars/body/{body type}       /used-cars/fuel/{fuel}       /used-cars/price/{band}
 * Car pages keep their own addresses (/used-cars/{make}-{model}-{year}-{stockId}), so they never clash.
 * Everything is worked out from the live stock: new makes, body types and fuels get pages by themselves.
 */

/** Pages with at least this many cars are shown to search engines; fewer: noindex,follow. */
export const INDEX_MIN_CARS = 3

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const carMake = (car: AutoTraderVehicle) => (car.vehicle.make || car.vehicle.standard?.make || '').trim()
export const carModel = (car: AutoTraderVehicle) => (car.vehicle.model || car.vehicle.standard?.model || '').trim()
export const carBody = (car: AutoTraderVehicle) => (car.vehicle.bodyType || car.vehicle.standard?.bodyType || '').trim()
export const carFuel = (car: AutoTraderVehicle) => (car.vehicle.fuelType || car.vehicle.standard?.fuelType || '').trim()
export const carPrice = (car: AutoTraderVehicle) =>
  car.adverts?.forecourtPrice?.amountGBP || car.adverts?.retailAdverts?.totalPrice?.amountGBP || null

export type LandingKind = 'make' | 'model' | 'body' | 'fuel' | 'price'

export type LandingPage = {
  kind: LandingKind
  /** Make pages and make + model pages only */
  make: string
  makeSlug: string
  model?: string
  modelSlug?: string
  /** Short name for links and breadcrumbs: "BMW", "1 Series", "SUV", "Electric", "Under £10,000" */
  label: string
  /** After "Used " in the heading: "BMW cars", "BMW 1 Series", "SUV cars", "electric cars", "cars under £10,000" */
  heading: string
  /** In sentences: "BMW cars", "BMW 1 Series cars", "SUV cars", "electric cars", "cars under £10,000" */
  phrase: string
  /** In the title: "BMW Cars", "BMW 1 Series", "SUV Cars", "Electric Cars", "Cars under £10,000" */
  titleName: string
  path: string
  /** Set when this page shows exactly the same cars as another page (a wider price band): search engines are
   * pointed there and this page is not offered to them */
  canonicalPath?: string
  /** The same cars on the all-cars page with its filters, e.g. { bodyType: 'SUV' } */
  filters: Record<string, string>
  cars: AutoTraderVehicle[]
  indexable: boolean
}

/** The groups of category pages, in the order the homepage "Browse by" section shows them. */
export const CATEGORY_GROUPS = ['body', 'fuel', 'price'] as const
export type CategoryGroup = (typeof CATEGORY_GROUPS)[number]
export const isCategoryGroup = (value: string): value is CategoryGroup => (CATEGORY_GROUPS as readonly string[]).includes(value)

export const PRICE_BANDS = [5000, 10000, 15000, 20000, 30000].map((max) => ({
  slug: `under-${max}`,
  label: `Under £${max.toLocaleString('en-GB')}`,
  matches: (price: number) => price <= max,
}))
  .concat([{ slug: 'over-30000', label: 'Over £30,000', matches: (price: number) => price > 30000 }])

const page = (fields: Omit<LandingPage, 'indexable'>): LandingPage => ({ ...fields, indexable: fields.cars.length >= INDEX_MIN_CARS })

/** The make page for this address, or null when no car of that make is in stock. */
export function findMakePage(stock: AutoTraderVehicle[], makeSlug: string): LandingPage | null {
  if (isCategoryGroup(makeSlug)) return null
  const cars = stock.filter((car) => carMake(car) && slugify(carMake(car)) === makeSlug)
  if (cars.length === 0) return null
  const make = carMake(cars[0])
  return page({ kind: 'make', make, makeSlug, label: make, heading: `${make} cars`, phrase: `${make} cars`, titleName: `${make} Cars`, path: `/usedcars/${makeSlug}`, filters: { make }, cars })
}

/** The make + model page for this address, or null when no such car is in stock. */
export function findModelPage(stock: AutoTraderVehicle[], makeSlug: string, modelSlug: string): LandingPage | null {
  const makePage = findMakePage(stock, makeSlug)
  if (!makePage) return null
  const cars = makePage.cars.filter((car) => carModel(car) && slugify(carModel(car)) === modelSlug)
  if (cars.length === 0) return null
  const model = carModel(cars[0])
  const name = `${makePage.make} ${model}`
  return page({
    kind: 'model', make: makePage.make, makeSlug, model, modelSlug, label: model,
    heading: name, phrase: `${name} cars`, titleName: name, path: `/usedcars/${makeSlug}/${modelSlug}`, filters: { make: makePage.make, model }, cars,
  })
}

/** A body type, fuel or price band page (/used-cars/body/suv etc.), or null when no car matches. */
export function findCategoryPage(stock: AutoTraderVehicle[], group: string, slug: string): LandingPage | null {
  if (!isCategoryGroup(group)) return null
  const path = `/usedcars/${group}/${slug}`
  const base = { make: '', makeSlug: '', path }
  if (group === 'price') {
    const band = PRICE_BANDS.find((candidate) => candidate.slug === slug)
    if (!band) return null
    const cars = stock.filter((car) => { const price = carPrice(car); return typeof price === 'number' && price > 0 && band.matches(price) })
    if (cars.length === 0) return null
    // "Under £15,000" with exactly the cars of "Under £10,000" is a duplicate page: point search engines to the
    // cheapest band with the same cars (spec 4: no duplicate pages), and don't offer this one
    const sameAs = band.slug.startsWith('under-')
      ? PRICE_BANDS.filter((other) => other.slug.startsWith('under-') && Number(other.slug.slice(6)) < Number(band.slug.slice(6)))
          .find((other) => stock.filter((car) => { const price = carPrice(car); return typeof price === 'number' && price > 0 && other.matches(price) }).length === cars.length)
      : undefined
    const lower = band.label.charAt(0).toLowerCase() + band.label.slice(1)
    const max = band.slug.startsWith('under-') ? band.slug.slice(6) : null
    const pricePage = page({ ...base, kind: 'price', filters: max ? { maxPrice: max } : { minPrice: '30001' }, label: band.label, heading: `cars ${lower}`, phrase: `cars ${lower}`, titleName: `Cars ${lower}`, cars })
    return sameAs ? { ...pricePage, indexable: false, canonicalPath: `/usedcars/price/${sameAs.slug}` } : pricePage
  }
  const value = group === 'body' ? carBody : carFuel
  const cars = stock.filter((car) => value(car) && slugify(value(car)) === slug)
  if (cars.length === 0) return null
  const label = value(cars[0])
  if (group === 'body') return page({ ...base, kind: 'body', filters: { bodyType: label }, label, heading: `${label} cars`, phrase: `${label} cars`, titleName: `${label} Cars`, cars })
  const lower = label.toLowerCase()
  return page({ ...base, kind: 'fuel', filters: { fuelType: label }, label, heading: `${lower} cars`, phrase: `${lower} cars`, titleName: `${label} Cars`, cars })
}

/** The body type, fuel or price band pages that exist for this stock (any number of cars), in a fixed order. */
export function categoryPages(stock: AutoTraderVehicle[], group: CategoryGroup): LandingPage[] {
  const slugs = group === 'price'
    ? PRICE_BANDS.map((band) => band.slug)
    : [...new Set(stock.map(group === 'body' ? carBody : carFuel).filter(Boolean).map(slugify))].sort()
  return slugs.map((slug) => findCategoryPage(stock, group, slug)).filter((candidate): candidate is LandingPage => Boolean(candidate))
}

/** Every landing page that search engines should see (3+ cars), for the sitemap and links. */
export function indexableLandingPages(stock: AutoTraderVehicle[]): LandingPage[] {
  const pages: LandingPage[] = []
  const makeSlugs = [...new Set(stock.map(carMake).filter(Boolean).map(slugify))].sort()
  for (const makeSlug of makeSlugs) {
    const makePage = findMakePage(stock, makeSlug)
    if (!makePage?.indexable) continue
    pages.push(makePage)
    const modelSlugs = [...new Set(makePage.cars.map(carModel).filter(Boolean).map(slugify))].sort()
    for (const modelSlug of modelSlugs) {
      const modelPage = findModelPage(stock, makeSlug, modelSlug)
      if (modelPage?.indexable) pages.push(modelPage)
    }
  }
  for (const group of CATEGORY_GROUPS) pages.push(...categoryPages(stock, group).filter((candidate) => candidate.indexable))
  return pages
}

const gbp = (value: number) => `£${value.toLocaleString('en-GB')}`
const list = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)
const one = (phrase: string, count: number) => (count === 1 ? phrase.replace(/\bcars\b/, 'car') : phrase)

/** The page's name for headings, e.g. "BMW cars", "BMW 1 Series", "SUV cars". */
export const landingName = (page: LandingPage) => page.heading

/** Facts for the intro, written from the cars actually in stock (so every page reads differently). */
export function landingFacts(page: LandingPage) {
  const prices = page.cars.map(carPrice).filter((price): price is number => typeof price === 'number' && price > 0)
  const years = page.cars.map((car) => car.vehicle.yearOfManufacture).filter((year): year is number => typeof year === 'number')
  const models = page.kind === 'make' ? [...new Set(page.cars.map(carModel).filter(Boolean))].sort() : []
  const makes = page.kind === 'body' || page.kind === 'fuel' || page.kind === 'price' ? [...new Set(page.cars.map(carMake).filter(Boolean))].sort() : []
  const fuels = page.kind === 'fuel' ? [] : [...new Set(page.cars.map(carFuel).filter(Boolean))].sort()
  return {
    count: page.cars.length,
    from: prices.length ? Math.min(...prices) : null,
    to: prices.length ? Math.max(...prices) : null,
    oldest: years.length ? Math.min(...years) : null,
    newest: years.length ? Math.max(...years) : null,
    models,
    makes,
    fuels,
  }
}

/** Intro sentences for the page (no claims beyond the stock itself). */
export function landingIntro(page: LandingPage, dealer: { name: string; town: string }) {
  const f = landingFacts(page)
  const sentences = [
    `${dealer.name} has ${f.count} used ${one(page.phrase, f.count)} in stock at our ${dealer.town} showroom` +
      (f.from && f.to ? (f.from === f.to ? `, priced at ${gbp(f.from)}.` : `, priced from ${gbp(f.from)} to ${gbp(f.to)}.`) : '.'),
  ]
  if (f.models.length > 1) sentences.push(`Models in stock right now include the ${list(f.models.slice(0, 6))}.`)
  if (f.makes.length > 1) sentences.push(`Makes in stock right now include ${list(f.makes.slice(0, 6))}.`)
  if (f.oldest && f.newest) sentences.push(f.oldest === f.newest ? `All are from ${f.oldest}.` : `They range from ${f.oldest} to ${f.newest} models.`)
  if (f.fuels.length) sentences.push(`Fuel types: ${list(f.fuels.map((fuel) => fuel.toLowerCase()))}.`)
  return sentences.join(' ')
}

/** Page title (60 characters or less) and description (155 or less). */
export function landingMeta(page: LandingPage, dealer: { name: string; town: string }) {
  const name = page.titleName
  const f = landingFacts(page)
  // Spec: titles 60 characters or less. Shorten step by step until it fits (long make + model names)
  const title = [`Used ${name} for Sale in ${dealer.town} | ${dealer.name}`, `Used ${name} in ${dealer.town} | ${dealer.name}`, `Used ${name} | ${dealer.name}`, `Used ${name} in ${dealer.town}`]
    .find((candidate) => candidate.length <= 60) ?? `Used ${name}`.slice(0, 60)
  const description = `${f.count} used ${one(page.phrase, f.count)} for sale at ${dealer.name}, ${dealer.town}` +
    (f.from ? `, from ${gbp(f.from)}` : '') + '. Finance and part exchange available.'
  return { title, description: description.length <= 155 ? description : description.slice(0, 152) + '...' }
}
