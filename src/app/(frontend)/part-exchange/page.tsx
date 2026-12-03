import type { Metadata } from 'next'
import ValuationPage from '@/components/ValuationPage'
import { getDealershipInfo } from '@/lib/services/dealership.service'

// Website spec: a Part exchange page, separate from Sell your car (both were /valuation before)
export async function generateMetadata(): Promise<Metadata> {
  const dealership = await getDealershipInfo()

  return {
    title: `Part Exchange | ${dealership.name}`,
    description: `Part exchange your current car at ${dealership.name} in Bradford. Send your car's details online for a competitive valuation against any car in our stock.`,
    openGraph: {
      title: `Part Exchange | ${dealership.name}`,
      description: 'Get a part exchange valuation for your current car online.',
      type: 'website',
      locale: 'en_GB',
    },
  }
}

export default function PartExchangePage() {
  return <ValuationPage mode="part-exchange" />
}
