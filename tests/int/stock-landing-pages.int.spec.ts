// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { AutoTraderVehicle } from '../../src/utilities/autotrader'
import {
  findMakePage,
  findModelPage,
  indexableLandingPages,
  landingIntro,
  landingMeta,
  slugify,
} from '../../src/utilities/stockLandingPages'

let id = 0
const car = (make: string, model: string, price: number, year = 2019, fuelType = 'Petrol') =>
  ({
    metadata: { stockId: `stock${++id}` },
    vehicle: { make, model, yearOfManufacture: year, fuelType },
    adverts: { forecourtPrice: { amountGBP: price } },
  }) as unknown as AutoTraderVehicle

const stock = [
  car('Ford', 'Fiesta', 7995, 2018),
  car('Ford', 'Fiesta', 8995, 2019),
  car('Ford', 'Fiesta', 9495, 2020, 'Diesel'),
  car('Ford', 'Kuga', 14995, 2021, 'Diesel'),
  car('Land Rover', 'Range Rover Evoque', 21995),
  car('Land Rover', 'Discovery Sport', 19995),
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
    expect(indexableLandingPages(stock).map((page) => page.path)).toEqual(['/usedcars/ford', '/usedcars/ford/fiesta'])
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
})
