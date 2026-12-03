import type { Metadata } from 'next'
import Link from 'next/link'
import { getDealershipInfo } from '@/lib/services/dealership.service'

// Website spec: a dedicated success page after the contact, part exchange and sell your car forms
export const metadata: Metadata = {
  title: 'Thank You | Autoprestige',
  robots: { index: false, follow: true },
}

export default async function ThankYouPage() {
  const dealership = await getDealershipInfo()
  const phone = dealership.phone || '07725 124729'

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto max-w-3xl px-6 pt-32 pb-20 text-center">
        <h1 className="text-3xl md:text-4xl font-black tracking-widest uppercase mb-2">Thank You</h1>
        <div className="w-16 h-1 bg-blue-500 mx-auto mb-8" />
        <p className="text-white/80 leading-relaxed mb-8">
          We&apos;ve received your details and a member of our team will be in touch.
        </p>
        <p className="text-white/70 mb-10">
          Need us sooner? Call{' '}
          <a href={`tel:${phone.replace(/\s+/g, '')}`} className="text-white font-semibold hover:text-blue-400 !transition-colors">
            {phone}
          </a>
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/usedcars"
            className="bg-[#0c6dff] hover:bg-blue-600 text-white font-black tracking-widest uppercase px-8 py-3 !transition-colors text-sm"
          >
            Browse Our Cars
          </Link>
          <Link
            href="/"
            className="border border-white/30 hover:border-blue-400 text-white font-black tracking-widest uppercase px-8 py-3 !transition-colors text-sm"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  )
}
