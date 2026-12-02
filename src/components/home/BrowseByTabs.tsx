'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Car, CarFront, Fuel, PoundSterling } from 'lucide-react'

export type BrowseGroup = {
  kind: 'make' | 'body' | 'fuel' | 'price'
  title: string
  items: { path: string; label: string; count: number; from: number | null; image: string | null }[]
}

/** Site colours for this section (each dealer site sets its own) */
const STYLE = {
  tabActive: 'bg-[#0c6dff] text-white border-[#0c6dff]',
  tabIdle: 'bg-transparent text-white border-white/25 hover:border-[#0c6dff] hover:text-blue-400',
  tile: 'bg-zinc-900 ring-1 ring-white/10 hover:ring-2 hover:ring-[#0c6dff]',
  badge: 'bg-[#0c6dff] text-white',
}

const ICONS = { make: Car, body: CarFront, fuel: Fuel, price: PoundSterling }
const gbp = (value: number) => `£${value.toLocaleString('en-GB')}`

/**
 * Tabs (Make / Body type / Fuel / Price) over photo tiles: each tile shows a real car from that group with the
 * name and count over it. Every tab's links are in the page HTML (inactive panels are only hidden), so search
 * engines see all the landing page links.
 */
export default function BrowseByTabs({ groups }: { groups: BrowseGroup[] }) {
  const [active, setActive] = useState(groups[0]?.kind)
  return (
    <div>
      <div role="tablist" aria-label="Browse our cars by" className="mb-8 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-center">
        {groups.map((group) => {
          const Icon = ICONS[group.kind]
          const selected = group.kind === active
          return (
            <button
              key={group.kind}
              type="button"
              role="tab"
              id={`browse-tab-${group.kind}`}
              aria-selected={selected}
              aria-controls={`browse-panel-${group.kind}`}
              onClick={() => setActive(group.kind)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition-colors ${selected ? STYLE.tabActive : STYLE.tabIdle}`}
            >
              <Icon aria-hidden className="h-4 w-4" />
              {group.title}
            </button>
          )
        })}
      </div>
      {groups.map((group) => (
        <div key={group.kind} role="tabpanel" id={`browse-panel-${group.kind}`} aria-labelledby={`browse-tab-${group.kind}`} hidden={group.kind !== active}>
          {/* Centred so a tab with only a few tiles doesn't leave a gap on one side */}
          <ul className="flex flex-wrap justify-center gap-4">
            {group.items.map((item) => (
              <li key={item.path} className="w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.667rem)] lg:w-[calc(25%-0.75rem)]">
                <Link href={item.path} className={`group relative block aspect-[4/3] overflow-hidden rounded-2xl transition-shadow hover:shadow-xl ${STYLE.tile}`}>
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : null}
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold ${STYLE.badge}`}>
                    {item.count} {item.count === 1 ? 'car' : 'cars'}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                    <span>
                      <span className="block text-lg font-bold leading-tight text-white sm:text-xl">{item.label}</span>
                      {item.from ? <span className="mt-0.5 block text-sm text-white/80">from {gbp(item.from)}</span> : null}
                    </span>
                    <ArrowRight aria-hidden className="h-5 w-5 shrink-0 text-white transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
