import type { Metadata } from 'next'
import React from 'react'
import { notFound } from 'next/navigation'
import PageClient from './page.client'
import { getDealershipInfo } from '@/lib/services/dealership.service'
import { siteDescription } from '@/utilities/dealershipInfo'
import AreaPage from '@/components/AreaPage'
import { AREA_PAGES, getAreaPage } from '@/utilities/areaPages'

// Area pages show the latest stock: refresh at most every 60 seconds (website spec)
export const revalidate = 60

const staticSlugPages: Record<string, { title: string; paragraphs: string[] }> = {
  about: {
    title: 'About Us',
    paragraphs: [
      'We focus on quality used vehicles, clear communication, and customer-first service at every step.',
      'From first enquiry to handover, our team is here to help you choose the right vehicle with confidence.',
    ],
  },
}

export async function generateStaticParams() {
  // Area pages ("/used-cars-leeds" etc.) live in code alongside the static pages
  return [...Object.keys(staticSlugPages), ...AREA_PAGES.map((area) => area.slug)].map((slug) => ({ slug }))
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function Page({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const area = getAreaPage(slug)
  if (area) return <AreaPage area={area} />
  const page = staticSlugPages[slug]

  if (!page) {
    notFound()
  }


  return (
    <article className='pt-24 pb-24'>
      <PageClient />

      <div className='container max-w-4xl'>
        <h1 className='text-4xl md:text-6xl font-black tracking-[0.14em] uppercase mb-3'>
          {page.title}
        </h1>

        <div className="space-y-6 text-zinc-200 leading-8">
          {page.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const area = getAreaPage(slug)
  if (area) {
    const url = `https://autoprestigecars.co.uk/${area.slug}`
    return {
      title: area.title,
      description: area.description,
      alternates: { canonical: url },
      openGraph: { title: area.title, description: area.description, url, type: 'website', locale: 'en_GB' },
    }
  }
  const dealership = await getDealershipInfo()
  const page = staticSlugPages[slug]
  if (!page) notFound()
  const titleText =
    page?.title ||
    slug
      .split('-')
      .filter(Boolean)
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join(' ') ||
    'Page'

  return {
    title: `${titleText} | ${dealership.name}`,
    // Website admin "SEO text" not in use (20/11/2026); to use it again: page?.paragraphs[0] || dealership.seoText
    description: page?.paragraphs[0] || siteDescription(dealership),
  }
}
