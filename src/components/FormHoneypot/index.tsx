'use client'
import React, { useCallback, useEffect } from 'react'
import { TURNSTILE_SITE_KEY, TURNSTILE_TEST_SITE_KEY } from '@/utilities/turnstile'

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}
declare global {
  interface Window { turnstile?: TurnstileApi }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise: Promise<void> | null = null
function loadTurnstile(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.turnstile) return Promise.resolve()
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => { scriptPromise = null; reject(new Error('Turnstile script failed to load')) }
    document.head.appendChild(script)
  })
  return scriptPromise
}

/**
 * Spam protection placed inside every enquiry form: a hidden honeypot field plus Cloudflare
 * Turnstile. The widget is created when the form is on the page (so popup forms work), shows itself
 * only when Cloudflare needs a click ("interaction-only"), and puts its token in a hidden
 * `cf-turnstile-response` field of the form.
 */
export function FormHoneypot() {
  const box = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(window.location.hostname)
    loadTurnstile()
      .then(() => {
        if (!el.isConnected || !window.turnstile || el.dataset.turnstileId) return
        el.dataset.turnstileId = window.turnstile.render(el, {
          sitekey: local ? TURNSTILE_TEST_SITE_KEY : TURNSTILE_SITE_KEY,
          appearance: 'interaction-only',
          'refresh-expired': 'auto',
        })
      })
      .catch(() => { /* the server still accepts the lead when the check is unavailable */ })
  }, [])
  // Load Cloudflare's script with the page, so a popup form is ready as soon as it opens
  useEffect(() => { loadTurnstile().catch(() => {}) }, [])
  return <>
    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>Leave this field empty<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
    </div>
    <div ref={box} data-turnstile-widget="" />
  </>
}

export function honeypotValue(form: EventTarget & Element) {
  return new FormData(form as HTMLFormElement).get('website') || ''
}

/**
 * The form's Turnstile token for this submission. Waits up to 5 s if the check is still running,
 * then gets a fresh token ready (a token can only be used once, so a failed send can be retried).
 */
export async function turnstileTokenFrom(form: EventTarget & Element): Promise<string> {
  const root = form as HTMLFormElement
  const read = () => (root.querySelector('[name="cf-turnstile-response"]') as HTMLInputElement | null)?.value || ''
  const widget = root.querySelector('[data-turnstile-widget]') as HTMLElement | null
  for (let i = 0; i < 25 && !read() && widget?.dataset.turnstileId; i++) await new Promise(r => setTimeout(r, 200))
  const token = read()
  const id = widget?.dataset.turnstileId
  if (id && window.turnstile) { try { window.turnstile.reset(id) } catch { /* widget gone */ } }
  return token
}
