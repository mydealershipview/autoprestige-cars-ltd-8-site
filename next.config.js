import { withPayload } from '@payloadcms/next/withPayload'

import redirects from './redirects.js'

const NEXT_PUBLIC_SERVER_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined || process.env.__NEXT_PRIVATE_ORIGIN || 'http://localhost:3000'

/**
 * Content-Security-Policy (website upgrade spec §7 security headers). Report-only from 03/12/2026; ENFORCED after a full live check found nothing to block (all page types, cookies accepted, forms used). Was: the browser only reports in the
 * console what it would block; nothing is blocked. Sources are what the live site was seen loading (03/12/2026 crawl:
 * home, all cars, a car page, finance, contact) plus the tags that load only after cookie consent (GA4, Google Ads,
 * Clarity, Meta). Before ever switching to the enforcing header, check a few days of console reports.
 */
const cspOriginOf = (value) => {
  try {
    return new URL(value).origin
  } catch {
    return ''
  }
}
const cspConfiguredSources = [
  process.env.NEXT_PUBLIC_SERVER_URL,
  process.env.NEXT_PUBLIC_SITE_URL,
  process.env.DMS_URL,
  process.env.S3_ENDPOINT,
  ...(process.env.DMS_IMAGE_ORIGINS || '').split(','),
]
  .map((value) => (value ? cspOriginOf(value.trim()) : ''))
  .filter(Boolean)
  .join(' ')
const CSP_GOOGLE = 'https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://www.google.co.uk'
const CSP_MAPS = 'https://maps.googleapis.com https://maps.gstatic.com'
const CSP_CLARITY = 'https://*.clarity.ms'
const CSP_META = 'https://connect.facebook.net https://www.facebook.com'
const CSP_TURNSTILE = 'https://challenges.cloudflare.com'
const CSP_FINANCE = 'https://plugins.codeweavers.app https://services.codeweavers.net https://cookies.codeweavers.software https://d144llvnz6jij3.cloudfront.net https://d1806rkt9yqgzg.cloudfront.net https://d3he9si2xmpgay.cloudfront.net'
const CSP_VIDEO = 'https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://vimeo.com https://*.vimeocdn.com'
const CSP_IMAGES = 'https://m.atcdn.co.uk https://m-qa.atcdn.co.uk https://images.unsplash.com https://img.youtube.com https://*.googleusercontent.com https://*.r2.dev'
const CSP_DMS = 'https://mydealershipview.com https://*.mydealershipview.com'
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self' https://plugins.codeweavers.app",
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${CSP_TURNSTILE} ${CSP_GOOGLE} ${CSP_MAPS} ${CSP_CLARITY} ${CSP_META} ${CSP_FINANCE} https://vimeo.com https://player.vimeo.com ${process.env.CSP_SCRIPT_SOURCES || ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://d144llvnz6jij3.cloudfront.net https://d1806rkt9yqgzg.cloudfront.net",
  "font-src 'self' data: https://fonts.gstatic.com https://d144llvnz6jij3.cloudfront.net",
  `img-src 'self' data: blob: ${CSP_IMAGES} ${CSP_GOOGLE} ${CSP_MAPS} ${CSP_CLARITY} ${CSP_META} ${CSP_FINANCE} ${CSP_TURNSTILE} ${cspConfiguredSources}`,
  `media-src 'self' blob: https://*.r2.dev ${cspConfiguredSources}`,
  `connect-src 'self' ${CSP_TURNSTILE} https://*.cloudflare.com ${CSP_GOOGLE} ${CSP_MAPS} ${CSP_CLARITY} ${CSP_META} ${CSP_FINANCE} ${CSP_DMS} ${cspConfiguredSources} ${process.env.CSP_CONNECT_SOURCES || ''}`,
  `frame-src 'self' ${CSP_TURNSTILE} https://www.google.com https://maps.google.com ${CSP_FINANCE} ${CSP_VIDEO} https://td.doubleclick.net https://www.facebook.com ${process.env.CSP_FRAME_SOURCES || ''}`,
]
  .join('; ')
  .replace(/\s+/g, ' ')

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  htmlLimitedBots: /.*/,
  // Next 16 builds with Turbopack by default; this site keeps webpack (its webpack() config
  // below), built with `next build --webpack` like MWA, Empire, Ideal Car, Motor Time and Buy Brand
  turbopack: {},
  images: {
    // Next 16 only allows quality 75 by default; CMS images (ImageMedia) use 100
    qualities: [75, 100],
    // Next 16 refuses local image paths with a query string unless listed here. Payload's storage
    // plugin adds ?prefix=media to every upload URL, so those are allowed exactly; every other local
    // image must have no query string (the Next default). Next adds /_next/static/media itself.
    localPatterns: [
      { pathname: '/api/media/file/**', search: '?prefix=media' },
      { pathname: '/**', search: '' },
    ],
    remotePatterns: [
      {
        hostname: 'm.atcdn.co.uk',
        protocol: 'https',
      },
      {
        hostname: 'm-qa.atcdn.co.uk',
        protocol: 'https',
      },
      {
        hostname: 'images.unsplash.com',
        protocol: 'https',
      },
      ...[NEXT_PUBLIC_SERVER_URL /* 'https://example.com' */].map((item) => {
        const url = new URL(item)

        return {
          hostname: url.hostname,
          protocol: url.protocol.replace(':', ''),
        }
      }),
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          { key: 'Content-Security-Policy', value: csp },
        ],
      },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  reactStrictMode: true,
  redirects,
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
