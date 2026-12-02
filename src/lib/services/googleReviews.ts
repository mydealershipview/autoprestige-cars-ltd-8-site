/**
 * Live Google reviews (website upgrade spec §7: "Pull Google reviews (Places API)... show the rating and
 * count site-wide, recent reviews on the homepage, and a full Reviews page").
 *
 * Two calls to Google's Places API (New), both server-side:
 * 1. Text Search with field mask `places.id` only (free, unlimited SKU) finds the dealer's place ID.
 *    GOOGLE_PLACE_ID skips this step when set.
 * 2. Place Details with rating, count and reviews (Place Details Enterprise + Atmosphere SKU: 1,000 free a month).
 *    The Google Cloud project caps this at 30 calls a day, so it can never run up a bill.
 *
 * Results are kept in memory for 12 hours (about 2 paid calls a day per site); after a failed refresh the last
 * good result is served for up to 48 hours. No key, a failed first read, or a place that isn't this dealer:
 * returns null, so the reviews section is simply not shown, and the reason is logged (never fake reviews).
 */

import { PHASE_PRODUCTION_BUILD } from 'next/constants'

const KEY_ENV = 'GOOGLE_PLACES_API_KEY'
const FRESH_MS = 12 * 60 * 60 * 1000
const MAX_STALE_MS = 48 * 60 * 60 * 1000

/** This site's Google Business Profile, as shown on Google Maps. */
export const GOOGLE_PLACE = {
  query: 'Autoprestige Cars, Rosse Street, Bradford BD8 9AS',
  /** The found place must have this in its name and this postcode in its address, so another business's
   * reviews can never be shown. Spaces are ignored in the name, so "Autoprestige", "Auto Prestige" and
   * "Autoprestige Cars Ltd" all match. */
  nameMustInclude: 'autoprestige',
  postcode: 'BD8 9AS',
}

const compact = (value: string) => value.replace(/\s+/g, '').toUpperCase()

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

type PlaceDetails = {
  displayName?: { text?: string }
  formattedAddress?: string
  rating?: number
  userRatingCount?: number
  googleMapsUri?: string
  googleMapsLinks?: { writeAReviewUri?: string; reviewsUri?: string }
  reviews?: Array<{
    rating?: number
    text?: { text?: string }
    originalText?: { text?: string }
    relativePublishTimeDescription?: string
    publishTime?: string
    googleMapsUri?: string
    authorAttribution?: { displayName?: string; uri?: string; photoUri?: string }
  }>
}

let cache: { fetchedAt: number; data: GoogleReviewsData } | undefined
let pending: Promise<GoogleReviewsData> | undefined
let missingKeyLogged = false
let lastFailureAt: number | undefined
const RETRY_MS = 30 * 60 * 1000

async function findPlaceId(key: string): Promise<string> {
  if (process.env.GOOGLE_PLACE_ID) return process.env.GOOGLE_PLACE_ID
  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id' },
    body: JSON.stringify({ textQuery: GOOGLE_PLACE.query, regionCode: 'gb', pageSize: 1 }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Google place search failed: ${response.status}`)
  const body = (await response.json()) as { places?: Array<{ id?: string }> }
  const id = body.places?.[0]?.id
  if (!id) throw new Error('Google place search found no place for this dealer')
  return id
}

async function readPlace(key: string): Promise<GoogleReviewsData> {
  const placeId = await findPlaceId(key)
  const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en-GB&regionCode=gb`, {
    headers: {
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'displayName,formattedAddress,rating,userRatingCount,reviews,googleMapsUri,googleMapsLinks',
    },
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Google place details failed: ${response.status}`)
  const place = (await response.json()) as PlaceDetails
  const name = place.displayName?.text ?? ''
  const address = place.formattedAddress ?? ''
  if (!compact(name).toLowerCase().includes(GOOGLE_PLACE.nameMustInclude) || !compact(address).includes(compact(GOOGLE_PLACE.postcode))) {
    throw new Error(`Google place "${name}, ${address}" is not this dealer; reviews not shown`)
  }
  if (typeof place.rating !== 'number' || !place.userRatingCount) throw new Error('Google place has no rating yet')
  return {
    name,
    rating: place.rating,
    count: place.userRatingCount,
    placeUri: place.googleMapsLinks?.reviewsUri || place.googleMapsUri,
    writeReviewUri: place.googleMapsLinks?.writeAReviewUri,
    reviews: (place.reviews ?? [])
      .map((review) => ({
        authorName: review.authorAttribution?.displayName ?? 'Google user',
        authorUri: review.authorAttribution?.uri,
        authorPhotoUri: review.authorAttribution?.photoUri,
        rating: review.rating ?? 0,
        text: (review.text?.text || review.originalText?.text || '').trim(),
        relativeTime: review.relativePublishTimeDescription ?? '',
        publishTime: review.publishTime,
        reviewUri: review.googleMapsUri,
      }))
      .filter((review) => review.text && review.rating > 0),
  }
}

function refresh(key: string): Promise<GoogleReviewsData> {
  if (!pending) {
    pending = readPlace(key)
      .then((data) => {
        cache = { data, fetchedAt: Date.now() }
        return data
      })
      .finally(() => {
        pending = undefined
      })
  }
  return pending
}

/** The dealer's live Google rating, count and latest reviews, or null when they can't be shown. */
export async function getGoogleReviews(): Promise<GoogleReviewsData | null> {
  // Not while the site is being built: the build renders pages in several worker processes, each with its own
  // memory, so every deploy could use several of the 30 daily Google calls. Pages get the reviews on their first
  // refresh once live (homepage and area pages within a minute, the reviews page within the hour).
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return null
  const key = process.env[KEY_ENV]
  if (!key) {
    if (!missingKeyLogged) {
      missingKeyLogged = true
      console.warn(`[google-reviews] ${KEY_ENV} is not set: the Google reviews section is hidden.`)
    }
    return null
  }
  const age = cache ? Date.now() - cache.fetchedAt : Infinity
  const lastGood = cache && age < MAX_STALE_MS ? cache.data : null
  if (cache && age < FRESH_MS) return cache.data
  // After a failure, wait before asking Google again (one error report, not one per page view)
  if (lastFailureAt && Date.now() - lastFailureAt < RETRY_MS) return lastGood
  try {
    return await refresh(key)
  } catch (error) {
    lastFailureAt = Date.now()
    console.error('[google-reviews] could not read Google reviews', error)
    return lastGood
  }
}
