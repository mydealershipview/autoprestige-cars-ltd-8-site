// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { AutoTraderVehicle } from '../../src/utilities/autotrader'
import {
  categoryPages,
  findCategoryPage,
  findMakePage,
  findModelPage,
  indexableLandingPages,
  landingIntro,
  landingMeta,
  slugify,
} from '../../src/utilities/stockLandingPages'

let id = 0
const car = (make: string, model: string, price: number, year = 2019, fuelType = 'Petrol', bodyType = 'Hatchback') =>
  ({
    metadata: { stockId: `stock${++id}` },
    vehicle: { make, model, yearOfManufacture: year, fuelType, bodyType },
    adverts: { forecourtPrice: { amountGBP: price } },
  }) as unknown as AutoTraderVehicle

const stock = [
  car('Ford', 'Fiesta', 7995, 2018),
  car('Ford', 'Fiesta', 8995, 2019),
  car('Ford', 'Fiesta', 9495, 2020, 'Diesel'),
  car('Ford', 'Kuga', 14995, 2021, 'Diesel', 'SUV'),
  car('Land Rover', 'Range Rover Evoque', 21995, 2019, 'Petrol', 'SUV'),
  car('Land Rover', 'Discovery Sport', 19995, 2019, 'Petrol', 'SUV'),
]
const dealer = { name: 'Autoprestige Cars', town: 'Bradford' }

describe('make and model landing pages (website spec section 4)', () => {
  it('makes addresses from names', () => {
    expect(slugify('Land Rover')).toBe('land-rover')
    expect(slugify('Mercedes-Benz')).toBe('mercedes-benz')
    expect(slugify('Range Rover Evoque')).toBe('range-rover-evoque')
  })

  it('finds a make page with every car of that make; 3 or more cars is shown to search engines', () => {
    const page = findMakePage(stock, 'ford')
    expect(page?.cars).toHaveLength(4)
    expect(page?.indexable).toBe(true)
    expect(page?.path).toBe('/usedcars/ford')
    expect(findMakePage(stock, 'land-rover')?.indexable).toBe(false)
  })

  it('returns nothing for a make or model with no car in stock, or a car page address', () => {
    expect(findMakePage(stock, 'bmw')).toBeNull()
    expect(findMakePage(stock, 'ford-fiesta-2019-stock1')).toBeNull()
    expect(findModelPage(stock, 'ford', 'focus')).toBeNull()
  })

  it('finds a make + model page', () => {
    const page = findModelPage(stock, 'ford', 'fiesta')
    expect(page).toMatchObject({ make: 'Ford', model: 'Fiesta', path: '/usedcars/ford/fiesta', indexable: true })
    expect(page?.cars).toHaveLength(3)
    expect(findModelPage(stock, 'ford', 'kuga')?.indexable).toBe(false)
  })

  it('lists only pages with 3 or more cars for the sitemap', () => {
    const paths = indexableLandingPages(stock).map((page) => page.path)
    expect(paths.filter((path) => !/\/(body|fuel|price)\//.test(path))).toEqual(['/usedcars/ford', '/usedcars/ford/fiesta'])
    expect(paths).toContain('/usedcars/body/suv')
    expect(paths).not.toContain('/usedcars/fuel/diesel')
  })

  it('writes the intro and meta from the stock itself', () => {
    const make = findMakePage(stock, 'ford')!
    expect(landingIntro(make, dealer)).toBe(
      'Autoprestige Cars has 4 used Ford cars in stock at our Bradford showroom, priced from £7,995 to £14,995. Models in stock right now include the Fiesta and Kuga. They range from 2018 to 2021 models. Fuel types: diesel and petrol.',
    )
    expect(landingMeta(make, dealer).title).toBe('Used Ford Cars for Sale in Bradford | Autoprestige Cars')
    const model = findModelPage(stock, 'ford', 'fiesta')!
    expect(landingMeta(model, dealer).title).toBe('Used Ford Fiesta for Sale in Bradford | Autoprestige Cars')
    expect(landingMeta(model, dealer).description).toBe('3 used Ford Fiesta cars for sale at Autoprestige Cars, Bradford, from £7,995. Finance and part exchange available.')
  })

  it('keeps titles at 60 characters or less for long names', () => {
    const page = findModelPage(stock, 'land-rover', 'range-rover-evoque')!
    expect(landingMeta(page, dealer).title.length).toBeLessThanOrEqual(60)
  })

  it('finds body type, fuel and price band pages from the stock', () => {
    expect(findCategoryPage(stock, 'body', 'suv')).toMatchObject({ kind: 'body', label: 'SUV', heading: 'SUV cars', path: '/usedcars/body/suv', indexable: true, filters: { bodyType: 'SUV' } })
    expect(findCategoryPage(stock, 'fuel', 'diesel')).toMatchObject({ kind: 'fuel', heading: 'diesel cars', indexable: false, filters: { fuelType: 'Diesel' } })
    expect(findCategoryPage(stock, 'price', 'under-10000')).toMatchObject({ kind: 'price', label: 'Under £10,000', heading: 'cars under £10,000', indexable: true, filters: { maxPrice: '10000' } })
    expect(findCategoryPage(stock, 'price', 'under-10000')?.cars).toHaveLength(3)
    expect(findCategoryPage(stock, 'price', 'under-5000')).toBeNull()
    expect(findCategoryPage(stock, 'price', 'under-7')).toBeNull()
    expect(findCategoryPage(stock, 'body', 'van')).toBeNull()
    expect(findCategoryPage(stock, 'colour', 'red')).toBeNull()
  })

  it('never treats the body / fuel / price groups as makes', () => {
    expect(findMakePage(stock, 'body')).toBeNull()
    expect(findMakePage(stock, 'price')).toBeNull()
  })

  it('treats a wider price band with exactly the same cars as a duplicate of the cheaper one', () => {
    // Every car here is under £30,000, so "Under £30,000" repeats "Under £25,000"-style bands: here
    // under-30000 has the same 6 cars as no cheaper band (under-20000 has 5), so it stays; build a duplicate:
    const cheap = [car('Ford', 'Ka', 4000), car('Ford', 'Ka', 4500), car('Ford', 'Ka', 4900)]
    expect(findCategoryPage(cheap, 'price', 'under-5000')).toMatchObject({ indexable: true })
    expect(findCategoryPage(cheap, 'price', 'under-10000')).toMatchObject({ indexable: false, canonicalPath: '/usedcars/price/under-5000' })
    expect(findCategoryPage(cheap, 'price', 'under-30000')).toMatchObject({ indexable: false, canonicalPath: '/usedcars/price/under-5000' })
    expect(indexableLandingPages(cheap).filter((page) => page.kind === 'price').map((page) => page.path)).toEqual(['/usedcars/price/under-5000'])
  })

  it('lists the price bands in order and only those with cars', () => {
    expect(categoryPages(stock, 'price').map((page) => page.label)).toEqual(['Under £10,000', 'Under £15,000', 'Under £20,000', 'Under £30,000'])
  })

  it('writes category intros and titles from the stock', () => {
    const suv = findCategoryPage(stock, 'body', 'suv')!
    expect(landingIntro(suv, dealer)).toBe(
      'Autoprestige Cars has 3 used SUV cars in stock at our Bradford showroom, priced from £14,995 to £21,995. Makes in stock right now include Ford and Land Rover. They range from 2019 to 2021 models. Fuel types: diesel and petrol.',
    )
    expect(landingMeta(suv, dealer).title).toBe('Used SUV Cars for Sale in Bradford | Autoprestige Cars')
    const cheap = findCategoryPage(stock, 'price', 'under-10000')!
    // Longer dealer names make the title shorten itself to stay within 60 characters
    expect(landingMeta(cheap, dealer).title).toMatch(/^Used Cars under £10,000 (for Sale )?in Bradford | /)
    expect(landingMeta(cheap, dealer).title.length).toBeLessThanOrEqual(60)
  })
})
