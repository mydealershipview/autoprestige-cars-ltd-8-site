// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { ErrorEvent } from '@sentry/nextjs'
import { prepareEvent } from '@/utilities/monitoring'

// GlitchTip events from this site (30/10/2026): say which dealer, carry no customer details
const event = (e: Partial<ErrorEvent>) => prepareEvent({ type: undefined, ...e } as ErrorEvent) as ErrorEvent
const raw = (e: Partial<ErrorEvent>, browser = false) => prepareEvent({ type: undefined, ...e } as ErrorEvent, { browser })

describe('GlitchTip events', () => {
  it('start with [Auto Prestige] and are tagged dealer=Auto Prestige', () => {
    const e = event({ exception: { values: [{ type: 'TypeError', value: 'x is undefined' }] }, message: 'stock failed' })
    expect(e.exception?.values?.[0].value).toBe('[Auto Prestige] x is undefined')
    expect(e.message).toBe('[Auto Prestige] stock failed')
    expect(e.tags?.dealer).toBe('Auto Prestige')
    expect(event({ message: '[Auto Prestige] once' }).message).toBe('[Auto Prestige] once')
  })
  it('drop the form body on lead routes and redact personal fields everywhere', () => {
    const lead = event({ request: { url: 'https://autoprestigecars.co.uk/api/submit-form', data: { personal: { email: 'a@b.c' } }, query_string: 'x=1' } })
    expect(lead.request?.data).toBeUndefined()
    expect(lead.request?.query_string).toBeUndefined()
    const other = event({
      request: { url: 'https://autoprestigecars.co.uk/api/listing', data: { firstName: 'Jo', stockId: 's1' }, cookies: { a: 'b' }, headers: { cookie: 'c', authorization: 't', 'user-agent': 'ua' } },
      extra: { arguments: [{ email: 'a@b.c', phone_number: '07', make: 'BMW' }] },
      user: { email: 'a@b.c' },
      contexts: { browser: { name: 'Chrome' } },
    })
    expect(other.request?.data).toEqual({ firstName: '[Redacted]', stockId: 's1' })
    expect(other.request?.cookies).toBeUndefined()
    expect(other.request?.headers).toEqual({ 'user-agent': 'ua' })
    expect(other.extra).toEqual({ arguments: [{ email: '[Redacted]', phone_number: '[Redacted]', make: 'BMW' }] })
    expect(other.user).toBeUndefined()
    expect(other.contexts).toEqual({ browser: { name: 'Chrome' } })
  })
  it('name a cancelled link preload, mark it info and group it; a real failed request stays an error', () => {
    const failed = (url: string) => event({
      exception: { values: [{ type: 'TypeError', value: 'Failed to fetch (autoprestigecars.co.uk)' }] },
      breadcrumbs: [{ category: 'fetch', level: 'error', data: { method: 'GET', url } }],
    })
    // A cancelled link preload is not sent at all since 24/11/2026
    expect(raw({
      exception: { values: [{ type: 'TypeError', value: 'Failed to fetch (autoprestigecars.co.uk)' }] },
      breadcrumbs: [{ category: 'fetch', level: 'error', data: { method: 'GET', url: 'https://autoprestigecars.co.uk/used-cars?_rsc=abc' } }],
    }, true)).toBeNull()
    const real = failed('https://autoprestigecars.co.uk/api/listings')
    expect(real.exception?.values?.[0].value).toBe('[Auto Prestige] Failed to fetch (autoprestigecars.co.uk)')
    expect(real.level).toBeUndefined()
    expect(real.fingerprint).toBeUndefined()
  })
  it('name the start-up notices, mark them info and group them; other warnings unchanged', () => {
    expect(raw({ level: 'error', message: '(node:27) ExperimentalWarning: SQLite is an experimental feature and might change at any time' })).toBeNull()
    const key = event({ level: 'warning', logentry: { message: '[dealer-site] DMS_WEBSITE_KEY is not set: using dealer-email stock access.' } })
    expect(key.logentry?.message).toBe('[Auto Prestige] Stock uses the old email method (works; key not set up yet)')
    expect(key.level).toBe('info')
    expect(key.fingerprint).toEqual(['dms-email-access'])
    const other = event({ level: 'warning', message: '[dealer-site] dms_stock_unavailable' })
    expect(other.message).toBe('[Auto Prestige] [dealer-site] dms_stock_unavailable')
    expect(other.level).toBe('warning')
    expect(other.fingerprint).toBeUndefined()
  })
  it('name the Google Maps old-pin notice and mark it info', () => {
    expect(raw({ level: 'warning', message: 'As of February 21st, 2024, google.maps.Marker is deprecated. Please use google.maps.marker.AdvancedMarkerElement instead.' }, true)).toBeNull()
  })
  it('name Next.js 404 and redirect signals as info, not errors', () => {
    expect(raw({ exception: { values: [{ type: 'Error', value: 'NEXT_HTTP_ERROR_FALLBACK;404' }] } })).toBeNull()
    expect(raw({ exception: { values: [{ type: 'Error', value: 'NEXT_REDIRECT;replace;/used-cars;308;' }] } })).toBeNull()
  })
  it('never send the stock-admin login body (it carries the password)', () => {
    const login = event({ request: { url: 'https://autoprestigecars.co.uk/api/stock-admin-auth', data: { username: 'u', password: 'p' } } })
    expect(login.request?.data).toBeUndefined()
  })
  it('name a ChunkLoadError after a deploy and mark it info', () => {
    expect(raw({ exception: { values: [{ type: 'ChunkLoadError', value: 'Loading chunk 2619 failed.' }] } }, true)).toBeNull()
  })
  it('name a bot\'s fake form request as info, one issue; a real missing server action stays an error', () => {
    for (const value of ['The Server Reference ID did not match the expected format. Received "x".', 'Invalid Server Actions request.']) {
      expect(raw({ exception: { values: [{ type: 'Error', value }] } })).toBeNull()
    }
    const real = event({ exception: { values: [{ type: 'Error', value: 'Failed to find Server Action "7f7ff1ab4916b7857cc2003b466a976a60bd37c451".' }] } })
    expect(real.exception?.values?.[0].value).toBe('[Auto Prestige] Failed to find Server Action "7f7ff1ab4916b7857cc2003b466a976a60bd37c451".')
    expect(real.level).toBeUndefined()
    expect(real.fingerprint).toBeUndefined()
  })
  it('mark errors from search-engine crawlers as info, labelled; customer errors unchanged', () => {
    const bot = event({ request: { url: 'https://autoprestigecars.co.uk/used-cars/x', headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 6.0.1) Chrome/141 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } }, exception: { values: [{ type: 'SyntaxError', value: "Failed to execute 'json' on 'Response'" }] } })
    expect(bot.level).toBe('info')
    expect(bot.exception?.values?.[0].value).toBe("[Auto Prestige] (search-engine crawler, not a customer) Failed to execute 'json' on 'Response'")
    const person = event({ request: { url: 'https://autoprestigecars.co.uk/used-cars/x', headers: { 'User-Agent': 'Mozilla/5.0 (iPhone) Safari/605.1.15' } }, exception: { values: [{ type: 'TypeError', value: 'x is undefined' }] } })
    expect(person.level).toBeUndefined()
    expect(person.exception?.values?.[0].value).toBe('[Auto Prestige] x is undefined')
  })
  it('08/12/2026: an error in our own files is not labelled "not our code" any more', () => {
    const ours = event({ exception: { values: [{ type: 'Error', value: 'Minified React error #418', stacktrace: { frames: [{ filename: 'app:///_next/static/chunks/4bd1b696.js' }] } }] } })
    expect(ours.level).toBeUndefined()
    expect(ours.exception?.values?.[0].value).toBe('[Auto Prestige] Minified React error #418')
    expect(ours.tags?.in_app_browser_script).toBeUndefined()
    // An in-app browser's own script with none of our files is still not sent (24/11 rule)
    expect(raw({ exception: { values: [{ type: 'SyntaxError', value: 'bad selector', stacktrace: { frames: [{ filename: 'app:///', function: 'checkButtonSignals' }] } }] } }, true)).toBeNull()
  })
  it('08/12/2026: browser dropped connections are not sent; the same text on the server, or another error, still is', () => {
    const ourFrames = { frames: [{ filename: 'app:///_next/static/chunks/560-88567fac20ff0d72.js' }] }
    for (const value of ['Failed to fetch (empire-autos.co.uk)', 'Failed to fetch', 'Load failed (m.atcdn.co.uk)', 'Load failed', 'NetworkError when attempting to fetch resource.', 'network error']) {
      expect(raw({ exception: { values: [{ type: 'TypeError', value, stacktrace: ourFrames }] } }, true)).toBeNull()
    }
    expect(raw({ level: 'warning', message: 'TypeError: Failed to fetch' }, true)).toBeNull()
    expect(raw({ exception: { values: [{ type: 'TypeError', value: 'Failed to fetch' }] } })).not.toBeNull()
    expect(raw({ exception: { values: [{ type: 'TypeError', value: "Cannot read properties of undefined (reading 'price')", stacktrace: ourFrames }] } }, true)).not.toBeNull()
    expect(raw({ exception: { values: [{ type: 'Error', value: 'Upload failed: file too large', stacktrace: ourFrames }] } }, true)).not.toBeNull()
  })
  it('08/12/2026: Google Maps and Turnstile console notices, and the browser\'s own bugs, are not sent', () => {
    for (const message of [
      'As of March 1st, 2025, google.maps.places.AutocompleteService is not available to new customers.',
      'Google Maps JavaScript API has been loaded directly without loading=async.',
      'Failed to load Google Maps script, retrying in 8 ms.',
      '[Cloudflare Turnstile] Turnstile already has been loaded. Was Turnstile imported multiple times?',
      '[Cloudflare Turnstile] Error: 600010.',
    ]) expect(raw({ level: 'warning', message }, true)).toBeNull()
    for (const value of ["Can't find variable: EmptyRanges", 'Invalid call to runtime.sendMessage(). Tab not found.', 'The operation is insecure.', 'Event `Event` (type=error) captured as promise rejection']) {
      expect(raw({ exception: { values: [{ type: 'Error', value }] } }, true)).toBeNull()
    }
  })
  it('08/12/2026: automated browsers are not sent; a person on the same page still is', () => {
    const err = (ua: string) => ({ request: { url: 'https://empire-autos.co.uk/contact-us', headers: { 'User-Agent': ua } }, exception: { values: [{ type: 'TypeError', value: 'window.gtag is not a function' }] } })
    expect(raw(err('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/151.0.7922.34 Safari/537.36'), true)).toBeNull()
    expect(raw(err('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36'), true)).not.toBeNull()
  })
  it('08/12/2026: bots\' broken page requests and scrapers\' failed image requests are not sent; a person\'s failed image still is', () => {
    expect(raw({ exception: { values: [{ type: 'Error', value: 'The router state header was sent but could not be parsed.' }] } })).toBeNull()
    const image = (ua: string) => ({ level: 'error' as const, message: '⨯ internal image response failed for /aa-aproved.png 308', request: { url: 'https://empire-autos.co.uk/_next/image?url=%2Faa-aproved.png', headers: { 'user-agent': ua } } })
    expect(raw(image('Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:72.0) Gecko/20100101 Firefox/72.0 (compatible; img2dataset; +https://github.com/rom1504/img2dataset)'))).toBeNull()
    expect(raw(image('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'))).toBeNull()
    expect(raw(image('Mozilla/5.0 (iPhone) Safari/605.1.15'))).not.toBeNull()
  })
  it('24/11/2026: browser errors from a named search crawler are not sent; the same error from a person, or on the server, still is', () => {
    const googlebot = 'Mozilla/5.0 (Linux; Android 6.0.1) Chrome/141 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
    const err = (ua: string) => ({ request: { url: 'https://autoprestigecars.co.uk/', headers: { 'User-Agent': ua } }, exception: { values: [{ type: 'SyntaxError', value: 'Unexpected end of JSON input' }] } })
    expect(raw(err(googlebot), true)).toBeNull()
    expect(raw(err('Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'), true)).toBeNull()
    // A real phone whose name contains "bot" (Cubot) is still sent (labelled as before by the loose check)
    expect(raw(err('Mozilla/5.0 (Linux; Android 13; CUBOT KINGKONG 9) Chrome/131 Mobile Safari/537.36'), true)).not.toBeNull()
    expect(raw(err('Mozilla/5.0 (iPhone) Safari/605.1.15'), true)).not.toBeNull()
    // A server report a crawler caused is still sent, labelled as before
    expect(raw(err(googlebot))?.level).toBe('info')
  })
  it('24/11/2026: browser errors with no file of ours in the stack are not sent; errors in our files still are', () => {
    const extension = { exception: { values: [{ type: 'SyntaxError', value: "'.border-white/25' is not a valid selector.", stacktrace: { frames: [{ filename: '[native code]', function: 'querySelector' }, { filename: 'app://availability_signals_extractor', function: 'checkButtonSignals' }] } }] } }
    expect(raw(extension, true)).toBeNull()
    const ourChunk = { exception: { values: [{ type: 'Error', value: 'Minified React error #418', stacktrace: { frames: [{ filename: 'app:///_next/static/chunks/4bd1b696.js' }] } }] } }
    expect(raw(ourChunk, true)).not.toBeNull()
    const mixed = { exception: { values: [{ type: 'TypeError', value: 'x is undefined', stacktrace: { frames: [{ filename: 'app://extension' }, { filename: 'app:///_next/static/chunks/page.js' }] } }] } }
    expect(raw(mixed, true)).not.toBeNull()
    const noFrames = { exception: { values: [{ type: 'TypeError', value: 'x is undefined' }] } }
    expect(raw(noFrames, true)).not.toBeNull()
    // The same extension error on the server side is not touched by this rule
    expect(raw(extension)).not.toBeNull()
  })
  it('24/11/2026: the old-email-method notice and real errors are still sent', () => {
    expect(raw({ level: 'warning', logentry: { message: '[dealer-site] DMS_WEBSITE_KEY is not set' } })).not.toBeNull()
    expect(raw({ level: 'warning', message: '[dealer-site] dms_stock_unavailable' })).not.toBeNull()
  })
  it('08/12/2026: browser errors from any self-declared crawler are not sent; a phone named Cubot still is', () => {
    const err = (ua: string) => ({ request: { url: 'https://example.co.uk/', headers: { 'User-Agent': ua } }, exception: { values: [{ type: 'Error', value: 'HTTP error! status: 504' }] } })
    for (const ua of [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36 (compatible; meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))',
      'meta-externalads/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)',
      'Mozilla/5.0 (compatible; research-crawler/0.1)',
      'Mozilla/5.0 (compatible; YisouSpider/5.0)',
    ]) expect(raw(err(ua), true)).toBeNull()
    expect(raw(err('Mozilla/5.0 (Linux; Android 13; CUBOT KINGKONG 9) Chrome/131 Mobile Safari/537.36'), true)).not.toBeNull()
    expect(raw(err('Mozilla/5.0 (iPhone) Safari/605.1.15'), true)).not.toBeNull()
  })
})
