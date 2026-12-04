/**
 * Live Google reviews (website upgrade spec §7: "Pull Google reviews (Places API)... show the rating and
 * count site-wide, recent reviews on the homepage, and a full Reviews page").
 *
 * Read from the DMS (GET /api/website/google-reviews?dealerId=…, since 04/12/2026). The DMS asks Google's Places API
 * twice a day for every dealer and saves the answer, after checking the place found is this dealer (name and
 * postcode). This site never calls Google itself, so a deploy can no longer use up the Google project's
 * 30-a-day limit (which, shared by every dealer site, hid the reviews after busy deploy days).
 *
 * Kept in memory for 1 hour; if the DMS can't be reached, the last good answer is shown for up to 48 hours.
 * No saved reviews for this dealer yet: returns null, so the reviews section is simply not shown (never fake
 * reviews). One error report per outage, not one per page view.
 */

import { PHASE_PRODUCTION_BUILD } from 'next/constants'

const FRESH_MS = 60 * 60 * 1000
/** "Nothing saved yet" is asked again sooner, so reviews appear soon after the DMS first saves them. */
const EMPTY_FRESH_MS = 10 * 60 * 1000
const MAX_STALE_MS = 48 * 60 * 60 * 1000
const RETRY_MS = 5 * 60 * 1000

/** This site's Google Business Profile, as shown on Google Maps (the "find us on Google Maps" link). */
export const GOOGLE_PLACE = {
  query: 'Autoprestige Cars, Rosse Street, Bradford BD8 9AS',
}

export type GoogleReview = {
  authorName: string
  authorUri?: string
  authorPhotoUri?: string
  rating: number
  text: string
  relativeTime: string
  publishTime?: string
  /** This review on Google Maps (spec: each review links to its source). */
  reviewUri?: string
}

export type GoogleReviewsData = {
  name: string
  rating: number
  count: number
  reviews: GoogleReview[]
  /** The business on Google Maps (all reviews). */
  placeUri?: string
  /** Google's "write a review" link for this business. */
  writeReviewUri?: string
}

type DmsAnswer = { success?: boolean; data?: GoogleReviewsData | null; reason?: string }

let cache: { fetchedAt: number; data: GoogleReviewsData | null } | undefined
let pending: Promise<GoogleReviewsData | null> | undefined
let lastFailureAt: number | undefined
let failing = false

/** This dealer's id in the DMS (dealers.id): DEALER_ID (the same id the site's leads use), else this
 * dealer's id as checked in the DMS on 04/12/2026. Not secret. */
const DMS_DEALER_ID = process.env.DEALER_ID || 'a7b837a8-ac81-4bd7-a4dd-5907a4c23bf7'

/** Same DMS as the stock feed (DMS_URL's origin when the site has it). */
function reviewsUrl(): string {
  const origin = process.env.DMS_URL ? new URL(process.env.DMS_URL).origin : 'https://mydealershipview.com'
  return `${origin}/api/website/google-reviews?dealerId=${DMS_DEALER_ID}`
}

async function readFromDms(url: string): Promise<GoogleReviewsData | null> {
  // No cache option: 'no-store' marks the page dynamic, and Next then fails the pages it built static
  // ("Page changed from static to dynamic at runtime"). The 1-hour memory cache below is the cache.
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new Error(`DMS Google reviews failed: ${response.status}`)
  const body = (await response.json()) as DmsAnswer
  const data = body.data
  if (!data) return null
  if (typeof data.rating !== 'number' || !data.count || !Array.isArray(data.reviews)) {
    throw new Error('DMS Google reviews answer is not in the expected shape')
  }
  return data
}

function refresh(url: string): Promise<GoogleReviewsData | null> {
  if (!pending) {
    pending = readFromDms(url)
      .then((data) => {
        cache = { data, fetchedAt: Date.now() }
        if (failing) console.warn('[google-reviews] the DMS answers again')
        failing = false
        return data
      })
      .finally(() => {
        pending = undefined
      })
  }
  return pending
}

/** The dealer's Google rating, count and latest reviews (saved by the DMS), or null when they can't be shown. */
export async function getGoogleReviews(): Promise<GoogleReviewsData | null> {
  // Not while the site is being built, so a build never depends on the DMS answering. Pages get the reviews on
  // their first refresh once live (homepage and area pages within a minute, the reviews page within the hour).
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return null
  const url = reviewsUrl()
  const age = cache ? Date.now() - cache.fetchedAt : Infinity
  if (cache && age < (cache.data ? FRESH_MS : EMPTY_FRESH_MS)) return cache.data
  const lastGood = cache?.data && age < MAX_STALE_MS ? cache.data : null
  // After a failure, wait before asking the DMS again
  if (lastFailureAt && Date.now() - lastFailureAt < RETRY_MS) return lastGood
  try {
    return await refresh(url)
  } catch (error) {
    lastFailureAt = Date.now()
    if (!failing) {
      failing = true
      console.error('[google-reviews] could not read Google reviews from the DMS', error)
    }
    return lastGood
  }
}
