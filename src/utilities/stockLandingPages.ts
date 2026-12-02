import type { AutoTraderVehicle } from '@/utilities/autotrader'

/**
 * Make and make + model landing pages (website upgrade spec §4: "indexable landing pages for make, make + model
 * ... wherever 3 or more vehicles match. Each gets a unique H1, intro paragraph and meta. Thinner combinations
 * are noindex,follow"). Addresses: /used-cars/{make} and /used-cars/{make}/{model}. Car pages keep their own
 * addresses (/used-cars/{make}-{model}-{year}-{stockId}), so the two never clash.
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
export const carPrice = (car: AutoTraderVehicle) =>
  car.adverts?.forecourtPrice?.amountGBP || car.adverts?.retailAdverts?.totalPrice?.amountGBP || null

export type LandingPage = {
  make: string
  makeSlug: string
  /** Set for a make + model page */
  model?: string
  modelSlug?: string
  path: string
  cars: AutoTraderVehicle[]
  indexable: boolean
}

/** The make page for this address, or null when no car of that make is in stock. */
export function findMakePage(stock: AutoTraderVehicle[], makeSlug: string): LandingPage | null {
  const cars = stock.filter((car) => carMake(car) && slugify(carMake(car)) === makeSlug)
  if (cars.length === 0) return null
  return { make: carMake(cars[0]), makeSlug, path: `/usedcars/${makeSlug}`, cars, indexable: cars.length >= INDEX_MIN_CARS }
}

/** The make + model page for this address, or null when no such car is in stock. */
export function findModelPage(stock: AutoTraderVehicle[], makeSlug: string, modelSlug: string): LandingPage | null {
  const makePage = findMakePage(stock, makeSlug)
  if (!makePage) return null
  const cars = makePage.cars.filter((car) => carModel(car) && slugify(carModel(car)) === modelSlug)
  if (cars.length === 0) return null
  return {
    make: makePage.make,
    makeSlug,
    model: carModel(cars[0]),
    modelSlug,
    path: `/usedcars/${makeSlug}/${modelSlug}`,
    cars,
    indexable: cars.length >= INDEX_MIN_CARS,
  }
}

/** Every make and make + model page that search engines should see (3+ cars), for the sitemap and links. */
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
  return pages
}

const gbp = (value: number) => `£${value.toLocaleString('en-GB')}`
const list = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

/** The page's name, e.g. "Ford" or "Ford Fiesta". */
export const landingName = (page: LandingPage) => (page.model ? `${page.make} ${page.model}` : page.make)

/** Facts for the intro, written from the cars actually in stock (so every page reads differently). */
export function landingFacts(page: LandingPage) {
  const prices = page.cars.map(carPrice).filter((price): price is number => typeof price === 'number' && price > 0)
  const years = page.cars.map((car) => car.vehicle.yearOfManufacture).filter((year): year is number => typeof year === 'number')
  const models = page.model ? [] : [...new Set(page.cars.map(carModel).filter(Boolean))].sort()
  const fuels = [...new Set(page.cars.map((car) => car.vehicle.fuelType || car.vehicle.standard?.fuelType).filter(Boolean) as string[])].sort()
  return {
    count: page.cars.length,
    from: prices.length ? Math.min(...prices) : null,
    to: prices.length ? Math.max(...prices) : null,
    oldest: years.length ? Math.min(...years) : null,
    newest: years.length ? Math.max(...years) : null,
    models,
    fuels,
  }
}

/** Intro sentences for the page (no claims beyond the stock itself). */
export function landingIntro(page: LandingPage, dealer: { name: string; town: string }) {
  const f = landingFacts(page)
  const name = landingName(page)
  const sentences = [
    `${dealer.name} has ${f.count} used ${name} ${f.count === 1 ? 'car' : 'cars'} in stock at our ${dealer.town} showroom` +
      (f.from && f.to ? (f.from === f.to ? `, priced at ${gbp(f.from)}.` : `, priced from ${gbp(f.from)} to ${gbp(f.to)}.`) : '.'),
  ]
  if (f.models.length > 1) sentences.push(`Models in stock right now include the ${list(f.models.slice(0, 6))}.`)
  if (f.oldest && f.newest) sentences.push(f.oldest === f.newest ? `All are from ${f.oldest}.` : `They range from ${f.oldest} to ${f.newest} models.`)
  if (f.fuels.length) sentences.push(`Fuel types: ${list(f.fuels.map((fuel) => fuel.toLowerCase()))}.`)
  return sentences.join(' ')
}

/** Page title (60 characters or less where possible) and description (155 or less). */
export function landingMeta(page: LandingPage, dealer: { name: string; town: string }) {
  const name = landingName(page)
  const f = landingFacts(page)
  const long = `Used ${name}${page.model ? '' : ' Cars'} for Sale in ${dealer.town} | ${dealer.name}`
  // Spec: titles 60 characters or less. Shorten step by step until it fits (long make + model names)
  const title = [long, `Used ${name} in ${dealer.town} | ${dealer.name}`, `Used ${name} | ${dealer.name}`, `Used ${name} in ${dealer.town}`]
    .find((candidate) => candidate.length <= 60) ?? `Used ${name}`.slice(0, 60)
  const description = `${f.count} used ${name} ${f.count === 1 ? 'car' : 'cars'} for sale at ${dealer.name}, ${dealer.town}` +
    (f.from ? `, from ${gbp(f.from)}` : '') + '. Finance and part exchange available.'
  return { title, description: description.length <= 155 ? description : description.slice(0, 152) + '...' }
}
