// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const place = (overrides: Record<string, unknown> = {}) => ({
  displayName: { text: 'Auto Prestige Cars Ltd' },
  formattedAddress: 'Rosse St, Bradford BD8 9AS, UK',
  rating: 4.8,
  userRatingCount: 87,
  googleMapsUri: 'https://maps.google.com/?cid=1',
  googleMapsLinks: { reviewsUri: 'https://maps.google.com/?cid=1&reviews', writeAReviewUri: 'https://search.google.com/local/writereview?placeid=abc' },
  reviews: [
    { rating: 5, text: { text: 'Great service' }, relativePublishTimeDescription: 'a week ago', publishTime: '2026-11-25T10:00:00Z',
      googleMapsUri: 'https://maps.google.com/review/1', authorAttribution: { displayName: 'A Customer', uri: 'https://maps.google.com/contrib/1', photoUri: 'https://lh3.googleusercontent.com/a' } },
    { rating: 4, text: { text: '' }, authorAttribution: { displayName: 'Rating only' } },
  ],
  ...overrides,
})

function mockGoogle(details: unknown = place(), detailsStatus = 200) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (String(url).includes(':searchText')) return Response.json({ places: [{ id: 'abc' }] })
    return detailsStatus === 200 ? Response.json(details) : new Response('error', { status: detailsStatus })
  }))
}

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('GOOGLE_PLACES_API_KEY', 'test-key')
  vi.stubEnv('GOOGLE_PLACE_ID', '')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-02T12:00:00Z'))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

describe('Google reviews (website spec section 7)', () => {
  it('reads rating, count and reviews with the key, and skips reviews with no text', async () => {
    mockGoogle()
    const { getGoogleReviews } = await import('@/lib/services/googleReviews')
    const data = await getGoogleReviews()
    expect(data).toMatchObject({ name: 'Auto Prestige Cars Ltd', rating: 4.8, count: 87, placeUri: 'https://maps.google.com/?cid=1&reviews' })
    expect(data?.reviews).toEqual([expect.objectContaining({ authorName: 'A Customer', rating: 5, text: 'Great service', reviewUri: 'https://maps.google.com/review/1' })])
    const [searchUrl, searchInit] = vi.mocked(fetch).mock.calls[0]
    expect(String(searchUrl)).toContain('places:searchText')
    expect((searchInit as RequestInit).headers).toMatchObject({ 'X-Goog-FieldMask': 'places.id', 'X-Goog-Api-Key': 'test-key' })
    const [, detailsInit] = vi.mocked(fetch).mock.calls[1]
    expect((detailsInit as RequestInit).headers).toMatchObject({ 'X-Goog-FieldMask': 'displayName,formattedAddress,rating,userRatingCount,reviews,googleMapsUri,googleMapsLinks' })
  })

  it('shows nothing without a key and never calls Google', async () => {
    vi.stubEnv('GOOGLE_PLACES_API_KEY', '')
    mockGoogle()
    const { getGoogleReviews } = await import('@/lib/services/googleReviews')
    expect(await getGoogleReviews()).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('never calls Google while the site is being built (protects the 30-a-day cap)', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-build')
    mockGoogle()
    const { getGoogleReviews } = await import('@/lib/services/googleReviews')
    expect(await getGoogleReviews()).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('never shows another business: the place name must be this dealer', async () => {
    mockGoogle(place({ displayName: { text: 'Another Garage' } }))
    const { getGoogleReviews } = await import('@/lib/services/googleReviews')
    expect(await getGoogleReviews()).toBeNull()
  })

  it('never shows a same-name business elsewhere: the postcode must match too', async () => {
    mockGoogle(place({ formattedAddress: '1 High Street, Leeds LS1 1AA, UK' }))
    const { getGoogleReviews } = await import('@/lib/services/googleReviews')
    expect(await getGoogleReviews()).toBeNull()
    expect(console.error).toHaveBeenCalledWith('[google-reviews] could not read Google reviews', expect.objectContaining({ message: expect.stringContaining('is not this dealer') }))
  })

  it('asks Google at most once per 12 hours, and uses GOOGLE_PLACE_ID when set (no search)', async () => {
    vi.stubEnv('GOOGLE_PLACE_ID', 'known-id')
    mockGoogle()
    const { getGoogleReviews } = await import('@/lib/services/googleReviews')
    await Promise.all([getGoogleReviews(), getGoogleReviews()])
    await getGoogleReviews()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toContain('/places/known-id')
    vi.setSystemTime(new Date('2026-12-03T00:00:01Z'))
    await getGoogleReviews()
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('keeps the last good reviews when Google fails, and waits 30 minutes before asking again', async () => {
    vi.stubEnv('GOOGLE_PLACE_ID', 'known-id')
    mockGoogle()
    const { getGoogleReviews } = await import('@/lib/services/googleReviews')
    await getGoogleReviews()
    vi.setSystemTime(new Date('2026-12-03T00:00:01Z'))
    mockGoogle(undefined, 500)
    expect((await getGoogleReviews())?.rating).toBe(4.8)
    expect((await getGoogleReviews())?.rating).toBe(4.8)
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(console.error).toHaveBeenCalledTimes(1)
  })
})
