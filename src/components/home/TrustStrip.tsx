import type { ComponentType } from 'react'
import { BadgeCheck, CalendarCheck, ShieldCheck, Star } from 'lucide-react'
import { getGoogleReviews } from '@/lib/services/googleReviews'

type Fact = { icon: ComponentType<{ className?: string }>; title: string; sub: string; href?: string }

/**
 * Facts this dealer already states elsewhere on its own site (footer, AA section, about text). Never add a claim
 * here that the site doesn't already make: the strip repeats them, it doesn't invent them.
 */
const FACTS: Fact[] = [
  { icon: ShieldCheck, title: 'FCA authorised', sub: 'FCA No. 715892', href: 'https://register.fca.org.uk/s/search?q=715892&type=Companies' },
  { icon: BadgeCheck, title: '3-month warranty', sub: 'On every eligible car' },
  { icon: CalendarCheck, title: '15 years', sub: 'Prestige car specialist' },
]

/** Site colours for this strip (each dealer site sets its own) */
const STYLE = {
  section: 'bg-black border-y border-white/10',
  icon: 'bg-white/10 text-[#60a5fa]',
  title: 'text-white',
  sub: 'text-zinc-400',
  link: 'hover:text-[#60a5fa]',
}

/**
 * Homepage trust strip (website upgrade spec §3 item 2, right under the hero): live Google rating and count, FCA
 * status, approvals and years trading. The rating item is left out when Google can't be read; the strip is hidden
 * if fewer than two items are left (spec: never render an empty section).
 */
export default async function TrustStrip() {
  const google = await getGoogleReviews()
  const items: Fact[] = [
    ...(google && google.count > 0
      ? [{ icon: Star, title: `${google.rating.toFixed(1)} on Google`, sub: `${google.count} reviews`, href: google.placeUri }]
      : []),
    ...FACTS,
  ]
  if (items.length < 2) return null

  return (
    <section aria-label="Why buy from us" className={STYLE.section}>
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-5 px-4 py-6 sm:px-6 lg:flex lg:justify-between lg:gap-8 lg:px-8">
        {items.map((item) => {
          const Icon = item.icon
          const body = (
            <>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${STYLE.icon}`}>
                <Icon aria-hidden className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className={`block text-sm font-bold leading-tight ${STYLE.title}`}>{item.title}</span>
                <span className={`block text-xs ${STYLE.sub}`}>{item.sub}</span>
              </span>
            </>
          )
          return (
            <li key={item.title} className="flex">
              {item.href ? (
                <a href={item.href} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-3 transition-colors ${STYLE.link}`}>
                  {body}
                </a>
              ) : (
                <span className="flex items-center gap-3">{body}</span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
