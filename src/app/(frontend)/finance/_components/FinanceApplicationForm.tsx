'use client'

import React, { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { FINANCE_ESTIMATE, financeExample } from '@/utilities/financeEstimate'

// Worked example on the site's finance basis (same sums as every monthly figure on the site).
const EXAMPLE = financeExample(20995)
const gbp = (n: number, pence = true) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: pence ? 2 : 0, maximumFractionDigits: pence ? 2 : 0 }).format(n)

const FinanceApplicationForm = () => {
  const searchParams = useSearchParams()

  const price = searchParams.get('price')
  const mileage = searchParams.get('mileage')
  const imageUrl = searchParams.get('imageUrl')
  const registration = searchParams.get('registration')
  const firstRegistrationDate = searchParams.get('firstRegistrationDate')
  const stockId = searchParams.get('stockId')

  const hasVehicleData = !!(price || registration)
  const priceNum = price ? parseFloat(price) : null
  const mileageNum = mileage ? parseInt(mileage, 10) : null

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)

  const formatMileage = (miles: number) =>
    `${new Intl.NumberFormat('en-GB').format(miles)} mi`

  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.async = true

    if (hasVehicleData) {
      // Finance calculator plugin — requires vehicle price
      script.src = 'https://plugins.codeweavers.app/scripts/v1/platform/finance?ApiKey=U86tH2vLnYI0LyA2D5'
      script.onload = () => {
        const loadPlugin = () => {
          if ((window as any).codeweavers) {
            ;(window as any).codeweavers.main({
              pluginContentDivId: 'cw-finance-plugin',
              vehicle: {
                type: 'Car',
                cashPrice: price || '0',
                mileage: mileage || '0',
                isNew: 'false',
                identifierType: '',
                identifier: ' ',
                imageUrl: imageUrl || '',
                linkBackUrl: 'https://autoprestigecars.co.uk/',
                registration: {
                  number: registration || 'NOVEHICLE',
                  date: firstRegistrationDate || '2000-01-01',
                },
              },
              defaultParameters: {
                deposit: { defaultValue: FINANCE_ESTIMATE.depositShare * 100, defaultType: 'Percentage' },
                term: { defaultValue: FINANCE_ESTIMATE.months },
                annualMileage: { defaultValue: 10000 },
              },
            })
          } else {
            setTimeout(loadPlugin, 100)
          }
        }
        loadPlugin()
      }
    } else {
      // Ecommerce apply plugin — works without vehicle data
      script.src = 'https://plugins.codeweavers.app/scripts/v1/platform/ecommerce?ApiKey=U86tH2vLnYI0LyA2D5'
      script.onload = () => {
        const loadPlugin = () => {
          if ((window as any).codeweavers?.ecommerce?.apply) {
            ;(window as any).codeweavers.ecommerce.apply.main({
              pluginContentDivId: 'cw-finance-plugin',
            })
          } else {
            setTimeout(loadPlugin, 100)
          }
        }
        loadPlugin()
      }
    }

    document.head.appendChild(script)

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script)
      }
    }
  }, [hasVehicleData, price, mileage, imageUrl, registration, firstRegistrationDate])

  return (
    <div className="space-y-8">
      {/* Vehicle summary — only rendered when params are present */}
      {hasVehicleData && (
        <div className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          {imageUrl && (
            <div className="h-32 w-full sm:w-48 shrink-0 overflow-hidden rounded-xl border border-white/10">
              <img
                src={imageUrl}
                alt="Selected vehicle"
                className="h-full w-full object-cover"
                width="192"
                height="128"
                loading="lazy"
              />
            </div>
          )}
          <div className="flex flex-col justify-center gap-2">
            {registration && (
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-500">
                Reg: {registration}
              </p>
            )}
            {priceNum && (
              <div className="flex items-baseline gap-3">
                <p className="text-3xl font-black text-white">{formatPrice(priceNum)}</p>
                <span className="text-xs text-zinc-500 uppercase tracking-wider">Cash Price</span>
              </div>
            )}
            {mileageNum && (
              <p className="text-sm text-zinc-400">{formatMileage(mileageNum)}</p>
            )}
            <div className="flex gap-3 mt-1">
              {stockId ? (
                <Link
                  href={`/usedcars`}
                  className="text-[11px] font-semibold uppercase tracking-wider text-blue-400 hover:text-blue-300 transition-colors"
                >
                  ← Back to Showroom
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Soft-search notice */}
      <div className="flex items-start gap-3 rounded-xl border border-teal-500/30 bg-teal-500/5 px-4 py-3">
        <span className="mt-0.5 text-teal-400 text-lg leading-none">✓</span>
        <div>
          <p className="text-sm font-bold text-teal-400 uppercase tracking-wider">Soft Search Available</p>
          <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
            Many of our lenders perform an initial soft search, which does not affect your credit score. A full hard search is only carried out upon acceptance of a finance proposal.
          </p>
        </div>
      </div>

      {/* Codeweavers calculator. The space is reserved at the plugin's real height (measured 03/12/2026: ~1053 px on a
          phone, ~1097 px on desktop); with 520 px it pushed the disclaimer and footer down when it loaded (layout shift). */}
      <div
        id="cw-finance-plugin"
        className="min-h-[1050px] md:min-h-[1100px] rounded-xl overflow-hidden bg-white/5"
      />

      {/* Representative example */}
      <p className="text-[10px] text-zinc-600 leading-relaxed text-center">
        Finance is subject to status. Representative example: {EXAMPLE.aprPercent}% APR. Based on a cash price of {gbp(EXAMPLE.cashPrice, false)},{' '}
        {FINANCE_ESTIMATE.depositShare * 100}% deposit ({gbp(EXAMPLE.deposit)}), {EXAMPLE.months} monthly repayments of {gbp(EXAMPLE.monthly)}. Total amount
        payable {gbp(EXAMPLE.totalPayable)}. We are a credit broker, not a lender.
      </p>
    </div>
  )
}

export default FinanceApplicationForm
