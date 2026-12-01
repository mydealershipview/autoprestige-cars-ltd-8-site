/**
 * Cloudflare Turnstile spam check on every enquiry form (website upgrade spec, section 7).
 * The site key is public. The secret lives only in the server env `TURNSTILE_SECRET_KEY`; while it
 * is not set the check is skipped, so forms keep working until the key is added in Coolify.
 */
export const TURNSTILE_SITE_KEY = '0x4AAAAAAGbed7czBkui50no'
/** Cloudflare's always-pass test key, used on localhost (the real key only works on the live domains). */
export const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA'

export type TurnstileResult = 'passed' | 'skipped' | 'failed'

/** Verifies a widget token. A Cloudflare outage never blocks a lead: it is logged and let through. */
export async function verifyTurnstile(token: unknown, ip?: string): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  if (!secret) return 'skipped'
  if (typeof token !== 'string' || !token || token.length > 2048) return 'failed'
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (ip && ip !== 'unknown') body.set('remoteip', ip)
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(8_000),
    })
    if (!response.ok) throw new Error(`siteverify ${response.status}`)
    const result = (await response.json()) as { success?: boolean; 'error-codes'?: string[] }
    if (result.success) return 'passed'
    console.warn('Turnstile rejected a form submission', { errors: result['error-codes'] })
    return 'failed'
  } catch (error) {
    console.error('Turnstile check unavailable, submission allowed', error instanceof Error ? error.message : error)
    return 'skipped'
  }
}
