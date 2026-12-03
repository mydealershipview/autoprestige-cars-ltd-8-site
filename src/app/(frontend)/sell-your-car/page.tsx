import type { Metadata } from 'next'
import ValuationPage from '@/components/ValuationPage'
import { getDealershipInfo } from '@/lib/services/dealership.service'

// Website spec: a Sell your car page, separate from Part exchange (both were /valuation before)
export async function generateMetadata(): Promise<Metadata> {
  const dealership = await getDealershipInfo()

  return {
    title: `Sell Your Car | ${dealership.name}`,
    description: `Sell your car to ${dealership.name} in Bradford. Send your vehicle details online and our team will contact you with a competitive valuation.`,
    openGraph: {
      title: `Sell Your Car | ${dealership.name}`,
      description: 'Get a valuation for your car online.',
      type: 'website',
      locale: 'en_GB',
    },
  }
}

export default function SellYourCarPage() {
  return <ValuationPage mode="sell" />
}
