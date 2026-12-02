// @vitest-environment node
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { AREA_PAGES } from '../../src/utilities/areaPages'
import { AREA_LINKS } from '../../src/utilities/areaLinks'

describe('area pages (website spec section 6)', () => {
  it('footer links match the area pages exactly', () => {
    expect(AREA_LINKS).toEqual(AREA_PAGES.map(({ slug, town }) => ({ slug, town })))
  })

  it('every page has a unique address that no existing route uses', () => {
    const slugs = AREA_PAGES.map((page) => page.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    const routes = readdirSync(path.join(__dirname, '../../src/app/(frontend)'))
    for (const slug of slugs) {
      expect(slug).toMatch(/^used-cars-[a-z-]+$/)
      expect(routes).not.toContain(slug)
    }
  })

  it('titles and descriptions fit search results, and every page has text and questions', () => {
    for (const page of AREA_PAGES) {
      expect(page.title.length, page.title).toBeLessThanOrEqual(60)
      expect(page.description.length, page.description).toBeLessThanOrEqual(160)
      expect(page.text.length).toBeGreaterThanOrEqual(3)
      expect(page.questions.length).toBeGreaterThanOrEqual(2)
      expect(page.heading).toBe(`Used cars near ${page.town}`)
    }
  })

  it('no sentence is repeated between pages (no copy-paste doorway pages)', () => {
    const seen = new Map<string, string>()
    for (const page of AREA_PAGES) {
      for (const sentence of page.text.join(' ').split(/(?<=[.!?])\s+/)) {
        // Opening hours are the same facts on every page; anything else must be written per town
        if (sentence.length < 60 || /\d{1,2}(:\d{2}|am|pm)/.test(sentence)) continue
        expect(seen.get(sentence), `"${sentence}" on ${page.town} and ${seen.get(sentence)}`).toBeUndefined()
        seen.set(sentence, page.town)
      }
    }
  })
})
