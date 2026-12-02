import type React from 'react'
import { Star } from 'lucide-react'
import { GOOGLE_PLACE, getGoogleReviews, type GoogleReview } from '@/lib/services/googleReviews'

/**
 * Live Google rating, count and latest reviews (website upgrade spec §2 item 7 and §7).
 * Each review credits its author and links to the review on Google Maps; the section says the reviews
 * come from Google (Places API attribution rules). Not shown at all when Google can't be read.
 * No aggregateRating markup on purpose (spec §5: Google ignores self-serving review stars).
 */
function Stars({ rating, size = 'h-4 w-4' }: { rating: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={`${size} ${i <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'fill-white/15 text-white/15'}`} />
      ))}
    </span>
  )
}

function ReviewCard({ review }: { review: GoogleReview }) {
  return (
    <li className="flex h-full flex-col rounded-xl border border-white/10 bg-[#111111] p-6">
      <div className="flex items-center gap-3">
        {review.authorPhotoUri ? (
          // eslint-disable-next-line @next/next/no-img-element -- Google-hosted avatar, shown as Google supplies it
          <img src={review.authorPhotoUri} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full" />
        ) : (
          <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0c6dff] font-semibold text-white">
            {review.authorName.charAt(0)}
          </span>
        )}
        <div className="min-w-0">
          {review.authorUri ? (
            <a href={review.authorUri} target="_blank" rel="noopener noreferrer" className="block truncate font-semibold text-white hover:underline">
              {review.authorName}
            </a>
          ) : (
            <p className="truncate font-semibold text-white">{review.authorName}</p>
          )}
          <p className="text-sm text-gray-400">{review.relativeTime}</p>
        </div>
      </div>
      <div className="mt-3">
        <Stars rating={review.rating} />
      </div>
      <p className="mt-3 line-clamp-6 whitespace-pre-line text-gray-300">{review.text}</p>
      {review.reviewUri && (
        <a href={review.reviewUri} target="_blank" rel="noopener noreferrer" className="mt-auto pt-4 text-sm font-semibold text-blue-400 hover:underline">
          Read on Google
        </a>
      )}
    </li>
  )
}

/** Google Maps search for the dealer: needs no API key, used when the live reviews can't be read. */
export const GOOGLE_MAPS_SEARCH = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(GOOGLE_PLACE.query)}`

export default async function GoogleReviews({
  heading = 'What our customers say',
  limit = 5,
  showLinkWhenUnavailable = false,
  note,
  fallback,
}: {
  heading?: string
  limit?: number
  /** Reviews page: when Google can't be read, still point visitors to the reviews on Google. */
  showLinkWhenUnavailable?: boolean
  /** Shown under the section. */
  note?: React.ReactNode
  /** Shown instead when Google can't be read (homepage: the site's own testimonials). */
  fallback?: React.ReactNode
}) {
  const data = await getGoogleReviews()
  if (!data) {
    if (fallback) return <>{fallback}</>
    if (!showLinkWhenUnavailable) return null
    return (
      <section className="bg-black py-20">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-black uppercase tracking-widest text-white lg:text-4xl">{heading}</h2>
          <a href={GOOGLE_MAPS_SEARCH} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block rounded-lg bg-[#0c6dff] px-5 py-3 font-bold uppercase tracking-wider text-white hover:bg-blue-600">
            Read our reviews on Google
          </a>
        </div>
      </section>
    )
  }
  const reviews = data.reviews.slice(0, limit)

  return (
    <section className="bg-black py-20" aria-labelledby="google-reviews-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 id="google-reviews-heading" className="text-3xl font-black uppercase tracking-widest text-white lg:text-4xl">{heading}</h2>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-lg text-gray-300">
              <span className="text-2xl font-bold text-white">{data.rating.toFixed(1)}</span>
              <Stars rating={data.rating} size="h-5 w-5" />
              <span>
                from {data.count.toLocaleString('en-GB')} Google review{data.count === 1 ? '' : 's'}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {data.placeUri && (
              <a href={data.placeUri} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/20 px-5 py-3 font-semibold text-white hover:bg-white/10">
                See all reviews on Google
              </a>
            )}
            {data.writeReviewUri && (
              <a href={data.writeReviewUri} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#0c6dff] px-5 py-3 font-bold uppercase tracking-wider text-white hover:bg-blue-600">
                Leave a review
              </a>
            )}
          </div>
        </div>

        {reviews.length > 0 && (
          <ul className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review, index) => (
              <ReviewCard key={`${review.authorName}-${review.publishTime ?? index}`} review={review} />
            ))}
          </ul>
        )}
        <p className="mt-6 text-sm text-gray-400">Reviews from Google Maps. Google shows its most relevant reviews first.</p>
        {note}
      </div>
    </section>
  )
}
