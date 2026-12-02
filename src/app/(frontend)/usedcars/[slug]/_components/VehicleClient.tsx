'use client'

import type { WebsiteVehicle } from '@/lib/services/dmsWebsiteStock'
import { canReserve, isReserved } from '@/utilities/websiteVehicleStatus'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  X,
  Maximize2,
  MapPin,
  Heart,
  BellRing,
} from 'lucide-react'
import { AutoTraderVehicle } from '@/utilities/autotrader'
import { generateVehicleSlug } from '@/utilities/formatVehicleData'
import { trackEvent } from '@/lib/analytics'
import { sendDmsCarView } from '@/lib/dmsCarView'
import { useWishlist } from '@/contexts/WishlistContext'
import { toWishlistVehicle } from '@/utilities/wishlistVehicle'
import { stockAlertsEnabled } from '@/utilities/stockAlerts'

import {
  ReserveModal,
  CallUsModal,
  FinanceModal,
  PartExchangeModal,
  EmailModal,
} from './modals'
import PriceDropModal from './modals/PriceDropModal'

interface VehicleClientProps {
  vehicle: AutoTraderVehicle
  dealershipName: string
  phoneNumber: string
  whatsappNumber: string
  emailAddress: string
  /** Upgrade spec: on a sold car's page, similar cars in stock (empty for cars in stock). */
  similarVehicles?: AutoTraderVehicle[]
}

export default function VehicleClient({
  vehicle,
  dealershipName,
  phoneNumber,
  whatsappNumber,
  emailAddress,
  similarVehicles = [],
}: VehicleClientProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const lightboxThumbsRef = useRef<HTMLDivElement>(null)

  const openLightbox = (idx: number) => {
    setLightboxIndex(idx)
    document.body.style.overflow = 'hidden'
  }

  const closeLightbox = () => {
    setLightboxIndex(null)
    document.body.style.overflow = ''
  }

  const lightboxPrev = () =>
    setLightboxIndex((prev) => (prev !== null ? (prev === 0 ? images.length - 1 : prev - 1) : null))

  const lightboxNext = () =>
    setLightboxIndex((prev) => (prev !== null ? (prev === images.length - 1 ? 0 : prev + 1) : null))

  useEffect(() => {
    if (lightboxIndex === null) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowLeft') lightboxPrev()
      if (e.key === 'ArrowRight') lightboxNext()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [lightboxIndex])

  useEffect(() => {
    if (lightboxIndex === null || !lightboxThumbsRef.current) return
    const thumb = lightboxThumbsRef.current.children[lightboxIndex] as HTMLElement
    thumb?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [lightboxIndex])

  // Modal States
  const [showReserve, setShowReserve] = useState(false)
  const [showCallUs, setShowCallUs] = useState(false)
  const [showFinance, setShowFinance] = useState(false)
  const [showPartExchange, setShowPartExchange] = useState(false)
  const [showEmail, setShowEmail] = useState(false)
  const [showPriceDrop, setShowPriceDrop] = useState(false)
  const { toggleWishlist, isInWishlist } = useWishlist()
  const saved = isInWishlist(vehicle.metadata?.stockId || '')

  const make = vehicle.vehicle.make || vehicle.vehicle.standard?.make || ''
  const model = vehicle.vehicle.model || vehicle.vehicle.standard?.model || ''
  const derivative = vehicle.vehicle.derivative || vehicle.vehicle.standard?.derivative || ''

  const isSold = vehicle.metadata?.lifecycleState === 'SOLD'
  const websiteOnly = (vehicle as WebsiteVehicle).websiteOnly === true
  const unavailable = isSold || websiteOnly

  const price = vehicle.adverts?.forecourtPrice?.amountGBP || vehicle.adverts?.retailAdverts?.suppliedPrice?.amountGBP
  const wasPrice = vehicle.adverts?.soldPrice?.amountGBP || null

  const images = (vehicle.media?.images || []).filter((image) => {
    const href = image?.href?.toLowerCase() || ''
    return href && !href.includes('youtube.com') && !href.includes('youtu.be') && !href.includes('vimeo.com')
  })
  const hasImages = images.length > 0
  const activeImage = hasImages ? images[activeImageIndex].href : '/placeholder.svg'
  const secondaryImage = hasImages && activeImageIndex + 1 < images.length
    ? images[activeImageIndex + 1].href
    : null

  const getVehicleImageUrl = (vehicle: AutoTraderVehicle): string => {
    if (vehicle.media?.images && vehicle.media.images.length > 0) {
      const exteriorImages = vehicle.media.images
      const imagesToUse = exteriorImages.length > 0 ? exteriorImages : vehicle.media.images.filter((img: any) =>
        !img.classificationTags?.some((tag: any) => tag.label === 'Promotional Material')
      )

      if (imagesToUse.length > 0) {
        return imagesToUse[0].href // Return first actual vehicle image
      }
    }
    // Fallback to default image if no vehicle images found
    return 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&h=600&fit=crop&crop=center'
  }

  const nextImage = () => setActiveImageIndex((prev) => (prev + 2 >= images.length ? 0 : prev + 2))
  const prevImage = () => setActiveImageIndex((prev) =>
    prev < 2 ? (images.length % 2 === 0 ? images.length - 2 : images.length - 1) : prev - 2
  )

  const vehicleImageUrl = getVehicleImageUrl(vehicle)

  useEffect(() => {
    trackEvent('view_item', { currency: 'GBP', value: price || undefined, items: [{ item_id: vehicle.metadata?.stockId || undefined, item_name: `${make} ${model}`.trim(), price: price || undefined }] })
    trackEvent('vehicle_detail_view', {
      vehicle_id: vehicle.metadata?.stockId || undefined,
      dealer_id: vehicle.advertiser?.advertiserId || undefined,
      vehicle_mileage: vehicle.vehicle?.odometerReadingMiles ?? undefined,
      vehicle_make: make || undefined,
      vehicle_model: model || undefined,
    })
    sendDmsCarView(vehicle.metadata?.stockId)
  }, [vehicle.metadata?.stockId])

  useEffect(() => {
    if (websiteOnly) return
    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.src = 'https://plugins.codeweavers.app/scripts/v1/platform/finance?ApiKey=U86tH2vLnYI0LyA2D5'
    script.async = true
    document.head.appendChild(script)

    const setupCalculator = () => {
      const button = document.getElementById('cw_standalone_calculate_button')
      if (button && (window as any).codeweavers) {
        button.onclick = function () {
          loadPlugin()
        }
        loadPlugin() // Auto-load on initial load
      } else {
        setTimeout(setupCalculator, 100)
      }
    }

    const loadPlugin = () => {
      if ((window as any).codeweavers) {
        (window as any).codeweavers.main({
          pluginContentDivId: 'codeweavers-plugin',
          vehicle: {
            type: 'Car',
            cashPrice: price?.toString() || "0", // AUTO-POPULATED WITH VEHICLE PRICE
            mileage: vehicle?.vehicle?.odometerReadingMiles || "0",
            isNew: "false",
            identifierType: '',
            identifier: " ",
            imageUrl: vehicleImageUrl, // UPDATED: Use actual vehicle image instead of default
            linkBackUrl: "https://autoprestigecars.co.uk/",
            registration: {
              number: vehicle.vehicle?.registration || vehicle?.registration || "NOVEHICLE",
              date: vehicle?.vehicle?.firstRegistrationDate || "2000-01-01",
            }
          },
          defaultParameters: {
            deposit: {
              defaultValue: 10,
              defaultType: "Percentage"
            },
            term: {
              defaultValue: 60,
            },
            annualMileage: {
              defaultValue: 10000,
            },
          },
        })
      }
    }

    script.onload = setupCalculator

    return () => {
      document.head.removeChild(script)
    }
  }, [price, vehicleImageUrl, websiteOnly])

  const calculateMonthlyPayment = (priceValue: number | null) => {
    if (!priceValue || priceValue <= 0) return 'N/A'
    const deposit = priceValue * 0.2
    const loanAmount = priceValue - deposit
    const monthlyRate = 0.089 / 12
    const numPayments = 60
    const monthlyPayment = loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / (Math.pow(1 + monthlyRate, numPayments) - 1)
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
    }).format(monthlyPayment)
  }

  const specRows = [
    { label: 'Reg', value: vehicle.vehicle.registration || 'N/A' },
    { label: 'Year', value: vehicle.vehicle.yearOfManufacture ? vehicle.vehicle.yearOfManufacture.toString() : 'N/A' },
    { label: 'Transmission', value: vehicle.vehicle.transmissionType || vehicle.vehicle.standard?.transmissionType || 'N/A' },
    { label: 'Body Type', value: vehicle.vehicle.bodyType || vehicle.vehicle.standard?.bodyType || 'N/A' },
    { label: 'Fuel Type', value: vehicle.vehicle.fuelType || vehicle.vehicle.standard?.fuelType || 'N/A' },
    { label: 'Engine Size', value: vehicle.vehicle.badgeEngineSizeLitres ? `${vehicle.vehicle.badgeEngineSizeLitres.toFixed(1)}L` : 'N/A' },
    { label: 'Doors', value: vehicle.vehicle.doors ? vehicle.vehicle.doors.toString() : 'N/A' },
    { label: 'Mileage', value: vehicle.vehicle.odometerReadingMiles ? `${new Intl.NumberFormat('en-GB').format(vehicle.vehicle.odometerReadingMiles)} mi` : 'N/A' },
  ]

  const handleWhatsapp = () => {
    trackEvent('whatsapp_click', { link_location: 'vehicle_detail', item_id: vehicle.metadata?.stockId || undefined })
    const message = `Hello, I'm interested in the ${make} ${model} ${vehicle.vehicle.registration ? `(${vehicle.vehicle.registration})` : ''}. Could you please provide more information?`
    const whatsappUrl = `https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`

    window.open(whatsappUrl, '_blank')
  }

  return (
    <main className="min-h-screen bg-black text-white pt-22 pb-20">
      <div className="mx-auto w-full max-w-[1600px] px-3 md:px-6">
        <div className="mb-3 grid grid-cols-1 gap-3 border border-white/15 p-4 lg:grid-cols-[1fr_auto]">
          <Link href="/usedcars" className="inline-flex items-center gap-2 border border-white/30 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-200 hover:bg-white/10">
            <ArrowLeft className="h-4 w-4" />
            Back to Results
          </Link>
        </div>

        <div className="relative grid grid-cols-1 overflow-hidden border border-white/15 lg:grid-cols-2">
            {hasImages && images.length > 1 && (
              <>
                <button onClick={prevImage} aria-label="Previous image" className="absolute left-3 top-1/2 z-10 -translate-y-1/2 bg-black/55 p-2 text-white hover:bg-black/80">
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button onClick={nextImage} aria-label="Next image" className="absolute right-3 top-1/2 z-10 -translate-y-1/2 bg-black/55 p-2 text-white hover:bg-black/80">
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

          <div className="relative h-[320px] bg-zinc-900 sm:h-[420px] lg:h-[560px] xl:h-[620px] group/left overflow-hidden">
            {hasImages ? (
              <>
                <div
                  className="absolute inset-0 bg-center bg-cover blur-xl scale-110"
                  style={{ backgroundImage: `url(${activeImage})` }}
                />
                <div className="absolute inset-0 bg-black/40" />
                <img
                  src={activeImage}
                  alt={`${make} ${model}`}
                  className={`relative h-full w-full object-contain cursor-pointer ${isSold ? 'brightness-50' : ''}`}
                  onClick={() => openLightbox(activeImageIndex)}
                />
                <button
                  onClick={() => openLightbox(activeImageIndex)}
                  className="absolute top-3 right-3 z-10 bg-black/60 p-1.5 text-white opacity-0 group-hover/left:opacity-100 transition-opacity hover:bg-black/90"
                  aria-label="View fullscreen"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm uppercase tracking-[0.12em] text-zinc-500">
                No Image Available
              </div>
            )}

            {activeImageIndex === 0 && vehicle.adverts?.retailAdverts?.attentionGrabber && (
              <span className="absolute bottom-3 right-3 z-10 max-w-[80%] rounded bg-black/80 px-3 py-2 text-sm font-medium text-white pointer-events-none">
                {vehicle.adverts.retailAdverts.attentionGrabber}
              </span>
            )}
            {!isSold && isReserved(vehicle) && (
              <span className="absolute top-3 left-3 z-10 rounded bg-blue-700 px-3 py-2 text-sm font-semibold text-white pointer-events-none">
                Reserved
              </span>
            )}
            {isSold && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="border-4 border-red-500 px-8 py-4 -rotate-12">
                  <span className="text-5xl font-black uppercase tracking-[0.2em] text-red-500 drop-shadow-lg">SOLD</span>
                </div>
              </div>
            )}

            <div className="absolute bottom-3 left-3 bg-black/70 px-2 py-1 text-xs font-semibold text-zinc-200">
              {images.length > 0
                ? `${activeImageIndex + 1}–${Math.min(activeImageIndex + 2, images.length)} / ${images.length}`
                : '0 / 0'}
            </div>
          </div>

          <div className="relative h-[320px] border-t border-white/10 bg-zinc-950 sm:h-[420px] lg:h-[560px] lg:border-l lg:border-t-0 xl:h-[620px] group/right overflow-hidden">
            {secondaryImage ? (
              <>
                <div
                  className="absolute inset-0 bg-center bg-cover blur-xl scale-110"
                  style={{ backgroundImage: `url(${secondaryImage})` }}
                />
                <div className="absolute inset-0 bg-black/40" />
                <img
                  src={secondaryImage}
                  alt={`${make} ${model} secondary view`}
                  className="relative h-full w-full object-contain cursor-pointer"
                  width="1200"
                  height="900"
                  loading="lazy"
                  onClick={() => openLightbox(activeImageIndex + 1)}
                />
                <button
                  onClick={() => openLightbox(activeImageIndex + 1)}
                  className="absolute top-3 right-3 z-10 bg-black/60 p-1.5 text-white opacity-0 group-hover/right:opacity-100 transition-opacity hover:bg-black/90"
                  aria-label="View fullscreen"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm uppercase tracking-[0.12em] text-zinc-500">
                More Photos Coming Soon
              </div>
            )}
          </div>
        </div>

        {hasImages && (
          <div className="mb-4 flex gap-2 overflow-x-auto border-x border-b border-white/15 bg-black px-2 py-2 hide-scrollbar">
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImageIndex(idx % 2 === 0 ? idx : idx - 1)}
                className={`relative h-20 w-30 shrink-0 overflow-hidden border ${
                  idx === activeImageIndex || idx === activeImageIndex + 1 ? 'border-blue-400 border-2' : 'border-white/20'
                }`}
              >
                <img src={img.href} alt={`Thumbnail ${idx + 1}`} className="h-full w-full object-cover" width="96" height="64" loading="lazy" />
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_0.7fr]">
          <section className="border border-white/12 bg-black p-6 md:p-8">
            <h1 className="mb-2 text-3xl font-semibold uppercase tracking-[0.06em] text-white md:text-4xl">
              {make} {model}
            </h1>
            {derivative && (
              <p className="mb-6 text-sm uppercase tracking-[0.15em] text-zinc-400">{derivative}</p>
            )}

            {/* Attention Grabber banner */}
            {vehicle.adverts?.retailAdverts?.attentionGrabber && (
              <div className="mb-3 border-l-2 border-amber-400 bg-amber-400/8 px-4 py-2.5 text-sm font-medium text-amber-200">
                {vehicle.adverts.retailAdverts.attentionGrabber}
              </div>
            )}
            {/* Reservation Status banner */}
            {!isSold && isReserved(vehicle) && (
              <div className="mb-6 border-l-2 border-blue-400 bg-blue-400/8 px-4 py-2.5 text-sm font-medium text-blue-200">
                Reserved
              </div>
            )}

            {vehicle.adverts?.retailAdverts?.description ? (
              <div className="text-sm leading-7 text-zinc-300">
                {vehicle.adverts.retailAdverts.description}
              </div>
            ) : (
              <p className="text-sm text-zinc-400">Description coming soon.</p>
            )}

            {!websiteOnly && <div id='cw_standalone_calculate_button' className='mt-10'>
              <div style={{ width: '100%' }}>
                <div
                  id="codeweavers-plugin"
                  className="overflow-hidden bg-white/5 min-h-100"
                ></div>
              </div>
            </div>}
          </section>

          <aside className="border border-white/12 bg-black p-5">
            <p className="border-b border-white/10 pb-3 text-xs uppercase tracking-[0.14em] text-zinc-400">{dealershipName}</p>

            {vehicle.metadata?.stockId && (
              <div className="flex items-center justify-between border-b border-white/8 py-2.5">
                <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">Stock ID:</span>
                <span className="font-mono text-[11px] font-semibold tracking-wider text-zinc-300">{vehicle.metadata.stockId}</span>
              </div>
            )}

            {isSold && (
              <div className="mt-3 flex items-center gap-2 bg-red-600/15 border border-red-500/40 px-3 py-2">
                <span className="text-xs font-black uppercase tracking-[0.18em] text-red-400">SOLD</span>
                <span className="text-xs text-red-300/80">This vehicle has been sold</span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-zinc-400">Our Price</p>
                <p className="text-4xl font-bold text-white">{price ? `£${new Intl.NumberFormat('en-GB').format(price)}` : 'POA'}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-zinc-400">Est. Monthly</p>
                <p className="text-3xl font-bold text-blue-400">{price ? `${calculateMonthlyPayment(price)}/mo` : 'N/A'}</p>
                {price && (
                  // Habib 02/12/2026: the monthly figure is worked out on 20% deposit over 60 months
                  <p className="mt-1 text-[12px] text-zinc-300">20% deposit, 60 months</p>
                )}
                {wasPrice && <p className="mt-1 text-xs text-zinc-400 line-through">Was £{new Intl.NumberFormat('en-GB').format(wasPrice)}</p>}
                {price && !websiteOnly && (
                  <p className="mt-1.5 text-[12px] font-medium text-zinc-200 leading-snug">
                    For illustration only &middot;{' '}
                    <Link
                      href={`/finance?${new URLSearchParams({
                        price: price.toString(),
                        ...(vehicle.vehicle?.odometerReadingMiles ? { mileage: vehicle.vehicle.odometerReadingMiles.toString() } : {}),
                        imageUrl: vehicleImageUrl,
                        ...(vehicle.vehicle?.registration ? { registration: vehicle.vehicle.registration } : {}),
                        ...(vehicle.vehicle?.firstRegistrationDate ? { firstRegistrationDate: vehicle.vehicle.firstRegistrationDate } : {}),
                        ...(vehicle.metadata?.stockId ? { stockId: vehicle.metadata.stockId } : {}),
                      }).toString()}`}
                      className="text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      Get Quotes
                    </Link>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4">
              {specRows.map((item, i) => (
                <div key={item.label} className={`grid grid-cols-2 text-sm py-2 ${i < specRows.length - 1 ? 'border-b border-white/8' : ''}`}>
                  <span className="text-zinc-400">{item.label}</span>
                  <span className="text-right font-semibold text-white">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-2">
              {unavailable && (
                <p className="mb-1 text-xs leading-relaxed text-zinc-400 border border-white/10 bg-white/4 px-3 py-2">
                  {websiteOnly ? 'This vehicle is reserved and unavailable. Please contact us for similar options.' : 'This vehicle has already been sold and is no longer available. Please browse our current stock or contact us for similar options.'}
                </p>
              )}
              <button onClick={() => setShowEmail(true)} disabled={unavailable} className="w-full bg-white py-3 text-sm font-semibold uppercase tracking-[0.12em] text-black hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-white">
                Enquire Now
              </button>
              <button onClick={handleWhatsapp} disabled={unavailable} className="flex w-full items-center justify-center gap-2 bg-emerald-600 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white hover:bg-emerald-700 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-emerald-600">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </button>
              <button onClick={() => {
                trackEvent('finance_quote_started', { item_id: vehicle.metadata?.stockId || undefined })
                const section = document.getElementById("cw_standalone_calculate_button");
                section?.scrollIntoView({ behavior: "smooth" });
              }} disabled={unavailable} className="w-full bg-[#0c6dff] py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white hover:bg-blue-600 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-[#0c6dff]">
                Apply For Finance
              </button>
              <button onClick={() => { trackEvent('reservation_started', { item_id: vehicle.metadata?.stockId || undefined }); if (canReserve(vehicle)) setShowReserve(true) }} disabled={!canReserve(vehicle)} className="w-full border border-white/25 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white hover:bg-white/8 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent">
                Reserve Vehicle
              </button>
              <button onClick={() => setShowPartExchange(true)} disabled={unavailable} className="w-full border border-white/15 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-zinc-400 hover:border-white/30 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:border-white/15 disabled:hover:text-zinc-400">
                Part Exchange
              </button>
              {/* Upgrade spec 7: shortlist + price-drop alert (not on sold or unavailable cars) */}
              {!unavailable && vehicle.metadata?.stockId && (
                <div className={`grid gap-2 ${stockAlertsEnabled() ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(toWishlistVehicle(vehicle))}
                    aria-pressed={saved}
                    className="flex items-center justify-center gap-2 border border-white/15 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 hover:border-white/30 hover:text-white"
                  >
                    <Heart className={`h-4 w-4 ${saved ? 'fill-blue-400 text-blue-400' : ''}`} />
                    {saved ? 'Saved' : 'Save'}
                  </button>
                  {stockAlertsEnabled() && (
                  <button
                    type="button"
                    onClick={() => setShowPriceDrop(true)}
                    className="flex items-center justify-center gap-2 border border-white/15 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 hover:border-white/30 hover:text-white"
                  >
                    <BellRing className="h-4 w-4" />
                    Price Drop Alert
                  </button>
                  )}
                </div>
              )}
              {saved && (
                <Link href="/wishlist" className="text-center text-xs uppercase tracking-[0.12em] text-blue-400 hover:text-blue-300">
                  View shortlist &amp; compare
                </Link>
              )}
            </div>
          </aside>
        </div>

        {/* Upgrade spec: a sold car's page offers similar cars in stock (sold cars only) */}
        {isSold && similarVehicles.length > 0 && (
          <section aria-labelledby="similar-in-stock" className="mt-4 border border-white/15 p-4 md:p-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="similar-in-stock" className="text-lg font-bold uppercase tracking-[0.12em] text-white">Similar cars in stock</h2>
                <p className="mt-1 text-xs text-zinc-400">This one has gone, but these are available now.</p>
              </div>
              <Link href="/usedcars" className="border border-white/30 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-200 hover:bg-white/10">
                View all stock
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {similarVehicles.slice(0, 4).map((car) => {
                const carMake = car.vehicle?.make || car.vehicle?.standard?.make || ''
                const carModel = car.vehicle?.model || car.vehicle?.standard?.model || ''
                const carPrice = car.adverts?.forecourtPrice?.amountGBP ?? car.adverts?.retailAdverts?.totalPrice?.amountGBP ?? null
                const carImage = car.media?.images?.find((image) => image?.href)?.href
                const carMiles = car.vehicle?.odometerReadingMiles
                return (
                  <Link
                    key={car.metadata?.stockId}
                    href={`/usedcars/${generateVehicleSlug(car)}`}
                    className="group flex flex-col border border-white/10 bg-zinc-950 hover:border-white/30"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-zinc-900">
                      {carImage ? (
                        <img src={carImage} alt={`${carMake} ${carModel}`} className="h-full w-full object-cover !transition-transform !duration-500 group-hover:scale-105" loading="lazy" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] uppercase tracking-[0.16em] text-zinc-600">No image</div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">{carMake}</p>
                      <h3 className="text-sm font-semibold text-white">{carModel}</h3>
                      <p className="mt-1 text-xs text-zinc-400">
                        {[car.vehicle?.yearOfManufacture, carMiles ? `${new Intl.NumberFormat('en-GB').format(carMiles)} miles` : null].filter(Boolean).join(' · ')}
                      </p>
                      <p className="mt-auto pt-2 text-lg font-bold text-white">{carPrice ? `£${new Intl.NumberFormat('en-GB').format(carPrice)}` : 'POA'}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* Dealer Address */}
        <div className="mt-4 flex items-start gap-4 border border-white/10 bg-zinc-950 px-5 py-4">
          <div className="mt-0.5 shrink-0">
            <MapPin className="h-4 w-4 text-blue-500" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-400 mb-1">Our Location</span>
            <span className="text-sm text-zinc-200 leading-relaxed">
              Autoprestige House, Cars Unlimited T/A Autoprestige, Rosse Street, Bradford, West Yorkshire, BD8 9AS, United Kingdom
            </span>
          </div>
        </div>

      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-9999 flex flex-col bg-black/95 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) closeLightbox() }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
            <span className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-400">
              {make} {model} &mdash; {lightboxIndex + 1} / {images.length}
            </span>
            <button onClick={closeLightbox} className="p-2 text-zinc-400 hover:text-white transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Main image */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden min-h-0">
            <button
              onClick={lightboxPrev}
              className="absolute left-3 z-10 bg-black/60 p-3 text-white hover:bg-black/90 transition-colors"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <img
              key={lightboxIndex}
              src={images[lightboxIndex].href}
              alt={`${make} ${model} image ${lightboxIndex + 1}`}
              className="max-h-full max-w-full object-contain select-none"
              width="1200"
              height="900"
            />
            <button
              onClick={lightboxNext}
              className="absolute right-3 z-10 bg-black/60 p-3 text-white hover:bg-black/90 transition-colors"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          {/* Thumbnail strip */}
          <div
            ref={lightboxThumbsRef}
            className="flex gap-2 overflow-x-auto px-3 py-3 border-t border-white/10 shrink-0 hide-scrollbar"
          >
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setLightboxIndex(idx)}
                className={`relative h-16 w-24 shrink-0 overflow-hidden border-2 transition-colors ${
                  idx === lightboxIndex ? 'border-blue-400' : 'border-white/15 hover:border-white/40'
                }`}
              >
                <img src={img.href} alt={`Thumbnail ${idx + 1}`} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      {showReserve && canReserve(vehicle) && (
        <ReserveModal
          vehicleMake={make}
          vehicleModel={model}
          vehicleReg={vehicle.vehicle.registration || ''}
          vehiclePrice={price}
          stockId={vehicle.metadata?.stockId}
          onClose={() => setShowReserve(false)}
        />
      )}
      {showCallUs && (
        <CallUsModal
          phoneNumber={phoneNumber || ''}
          vehicleMake={make}
          vehicleModel={model}
          vehicleReg={vehicle.vehicle.registration || ''}
          vehiclePrice={price}
          stockId={vehicle.metadata?.stockId}
          onClose={() => setShowCallUs(false)}
        />
      )}
      {showFinance && (
        <FinanceModal
          vehicleMake={make}
          vehicleModel={model}
          vehicleReg={vehicle.vehicle.registration || ''}
          vehiclePrice={price}
          stockId={vehicle.metadata?.stockId}
          onClose={() => setShowFinance(false)}
        />
      )}
      {showPartExchange && (
        <PartExchangeModal
          vehicleMake={make}
          vehicleModel={model}
          vehicleReg={vehicle.vehicle.registration || ''}
          vehiclePrice={price}
          stockId={vehicle.metadata?.stockId}
          onClose={() => setShowPartExchange(false)}
        />
      )}
      {showPriceDrop && !unavailable && stockAlertsEnabled() && (
        <PriceDropModal
          vehicleMake={make}
          vehicleModel={model}
          vehicleReg={vehicle.vehicle.registration || ''}
          vehiclePrice={price ?? null}
          stockId={vehicle.metadata?.stockId}
          onClose={() => setShowPriceDrop(false)}
        />
      )}
      {showEmail && (
        <EmailModal
          emailAddress={emailAddress || 'info@dealership.co.uk'}
          vehicleMake={make}
          vehicleModel={model}
          vehicleReg={vehicle.vehicle.registration || ''}
          vehiclePrice={price}
          stockId={vehicle.metadata?.stockId}
          onClose={() => setShowEmail(false)}
        />
      )}
    </main>
  )
}
