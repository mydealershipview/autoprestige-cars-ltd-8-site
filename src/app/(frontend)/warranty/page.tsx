import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { getDealershipInfo } from '@/lib/services/dealership.service'

/**
 * Warranty page (website spec: required page). It showed "not found" because the template text (RAC
 * dealer, 12 months free breakdown cover, no excess) is not Autoprestige's. Now only what Autoprestige
 * already says on its profile page and homepage.
 */
export async function generateMetadata(): Promise<Metadata> {
  const dealership = await getDealershipInfo()

  return {
    title: `Warranty | ${dealership.name}`,
    description:
      "Our cars carry either the balance of the manufacturer's warranty or a 3 month comprehensive parts and labour warranty from our warranty partners (subject to age and mileage).",
    openGraph: {
      title: `Warranty | ${dealership.name}`,
      description: 'Warranty protection with the cars we sell, subject to age and mileage.',
      type: 'website',
      locale: 'en_GB',
    },
  }
}

const warrantyFeatures = [
  {
    title: 'Manufacturer or 3 Month Warranty',
    description:
      "Our vehicles carry either the balance of the manufacturer's warranty or a 3 month comprehensive parts and labour warranty from our warranty partners, subject to the age and mileage of the vehicle.",
    image: '/car_8.webp',
  },
  {
    title: 'Third Party or In-House Cover',
    description:
      'Protect your new car with warranty from leading third party providers or our in-house warranty. Ask our team about the options for your car.',
    image: '/car_9.webp',
  },
  {
    title: 'HPI Checked',
    description:
      'We have exacting standards in the preparation and presentation of our vehicles, which are all HPI checked prior to sale.',
    image: '/car_10.webp',
  },
]

const AccentBar = () => (
  <div className="flex items-center justify-center gap-0 mx-auto w-36 mt-3">
    <div className="h-[3px] flex-1 bg-blue-500" />
    <div className="w-4 h-4 bg-blue-500 rotate-45 -mx-1" />
    <div className="h-[3px] flex-1 bg-blue-500" />
  </div>
)

const FeatureCard = ({ feature }: { feature: (typeof warrantyFeatures)[number] }) => (
  <div className="relative flex flex-col items-center justify-center text-center px-10 py-16 overflow-hidden min-h-[340px] group">
    <div
      className="absolute inset-0 bg-cover bg-center !transition-transform !duration-700 group-hover:scale-105"
      style={{ backgroundImage: `url('${feature.image}')` }}
    />
    <div className="absolute inset-0 bg-black/70 group-hover:bg-black/55 !transition-colors !duration-300" />
    <div className="relative z-10">
      <h2 className="text-base md:text-lg font-black tracking-widest uppercase text-blue-400 mb-2">
        {feature.title}
      </h2>
      <div className="h-[2px] w-12 bg-blue-500 mx-auto mb-4" />
      <p className="text-white/80 text-sm leading-relaxed max-w-xs mx-auto">
        {feature.description}
      </p>
    </div>
  </div>
)

export default function WarrantyPage() {
  return (
    <div className="bg-black text-white min-h-screen">
      {/* ─── HERO ─── */}
      <section
        className="relative flex items-center justify-center overflow-hidden"
        style={{ minHeight: '52vh', paddingTop: '5rem' }}
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/car_9.webp')" }}
        />
        <div className="absolute inset-0 bg-black/60" />

        <div className="relative z-10 text-center px-4">
          <h1 className="text-5xl md:text-7xl font-black tracking-[0.2em] uppercase text-white mb-4">
            Warranty
          </h1>
          <AccentBar />
        </div>
      </section>

      {/* ─── INTRO ─── */}
      <section className="py-14 text-center px-4">
        <p className="text-white/70 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
          At Autoprestige we pride ourselves on selling the very best quality vehicles. Our vehicles are
          all HPI checked prior to sale and carry warranty cover, subject to the age and mileage of the
          vehicle.
        </p>
      </section>

      {/* ─── FEATURE CARDS ─── */}
      <section className="pb-6">
        <div className="grid grid-cols-1 md:grid-cols-3">
          {warrantyFeatures.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </div>
      </section>

      {/* ─── SMALL PRINT ─── */}
      <section className="py-10 px-4 border-t border-white/10">
        <p className="text-white/50 text-xs max-w-3xl mx-auto text-center leading-relaxed">
          Warranty cover depends on the age and mileage of the vehicle. Please ask a member of our team
          for full details, or{' '}
          <Link href="/contact" className="underline hover:text-white">
            contact us
          </Link>
          .
        </p>
      </section>
    </div>
  )
}
