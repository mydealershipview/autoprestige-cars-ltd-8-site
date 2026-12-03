import type { Metadata } from 'next'
import Link from 'next/link'
import { getDealershipInfo } from '@/lib/services/dealership.service'
import { openingHoursSentence } from '@/data/openingHours'
import { showroomAddress } from '@/utilities/dealershipInfo'

/**
 * FAQ page (website spec: required page on every site). Every answer repeats something the site already
 * says (About page, homepage FAQ, footer, opening hours); no new claims.
 */
export async function generateMetadata(): Promise<Metadata> {
  const dealership = await getDealershipInfo()

  return {
    title: `Frequently Asked Questions | ${dealership.name}`,
    description: `Answers to common questions about buying a prestige used car from ${dealership.name} in Bradford: viewings, warranty, finance, part exchange and selling your car.`,
    openGraph: {
      title: `Frequently Asked Questions | ${dealership.name}`,
      description: 'Answers to common questions about buying a car from us.',
      type: 'website',
      locale: 'en_GB',
    },
  }
}

export default async function FaqPage() {
  const dealership = await getDealershipInfo()
  const phone = dealership.phone || '07725 124729'

  const questions = [
    {
      q: 'Where are you based?',
      a: `Our purpose built showroom is at ${showroomAddress(dealership)}, adjacent to the Mercedes-Benz dealership.`,
    },
    {
      q: 'Do I need an appointment to view a car?',
      a: `Yes. We operate on an appointment only basis. Call us on ${phone} to arrange a viewing or test drive. We are open ${openingHoursSentence()}.`,
    },
    {
      q: 'Do your cars come with a warranty?',
      a: "Our vehicles carry either the balance of the manufacturer's warranty or a 3 month comprehensive parts and labour warranty from our warranty partners, subject to the age and mileage of the vehicle. See our warranty page for the details.",
    },
    {
      q: 'Are your cars checked before sale?',
      a: 'Yes. We have exacting standards in the preparation and presentation of our vehicles, which are all HPI checked prior to sale.',
    },
    {
      q: 'Do you offer car finance?',
      a: `Yes. As an FCA-authorised credit broker (FCA No. ${dealership.fcaNumber || '715892'}), we work with a panel of carefully selected lenders. We act as a credit broker, not a lender. Finance is subject to status, UK residents aged 18+ only.`,
    },
    {
      q: 'Can I part exchange my current car?',
      a: 'Yes. We offer competitive part exchange valuations against any car in our stock. Send your car\'s details on our Part Exchange page, or visit the showroom for a no-obligation valuation.',
    },
    {
      q: 'Can I sell my car to you without buying one?',
      a: 'Yes, we can buy your car outright. Send your vehicle details on our Sell Your Car page and our team will contact you with a valuation.',
    },
    {
      q: 'How long have you been in business?',
      a: 'Autoprestige is a family run independent sports and prestige car specialist with over 15 years experience at selecting only the highest quality vehicles.',
    },
  ]

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <div className="container mx-auto max-w-4xl px-6 pt-32 pb-16">
        <h1 className="text-2xl md:text-3xl font-black tracking-widest uppercase mb-2">Frequently Asked Questions</h1>
        <div className="w-16 h-1 bg-blue-500 mb-10" />

        <div className="space-y-3">
          {questions.map(({ q, a }, index) => (
            <details key={q} open={index === 0} className="group border border-white/10 bg-white/[0.02] p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold tracking-wide text-white">
                {q}
                <span className="text-blue-400 text-xl transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 leading-relaxed text-white/75">{a}</p>
            </details>
          ))}
        </div>

        <p className="mt-10 text-white/75">
          See our{' '}
          <Link href="/warranty" className="text-blue-400 hover:text-blue-300 underline">warranty</Link>,{' '}
          <Link href="/part-exchange" className="text-blue-400 hover:text-blue-300 underline">part exchange</Link> and{' '}
          <Link href="/sell-your-car" className="text-blue-400 hover:text-blue-300 underline">sell your car</Link> pages, or{' '}
          <Link href="/contact" className="text-blue-400 hover:text-blue-300 underline">contact us</Link> with any other question.
        </p>
      </div>
    </div>
  )
}
