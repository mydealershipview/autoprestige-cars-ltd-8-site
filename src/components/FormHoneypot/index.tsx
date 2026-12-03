'use client'
import React, { useCallback } from 'react'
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
 * Where the widget goes: just above the form's Send button (or the row of buttons it sits in), so a
 * visitor who is asked to tick does it right before sending. When the Send button is outside the
 * form, the box goes at the end of the form.
 */
/** Width available for the widget (the form column it sits in). */
function hostWidth(host: HTMLElement): number {
  return host.getBoundingClientRect().width || host.parentElement?.getBoundingClientRect().width || 300
}

function widgetHost(anchor: HTMLElement): HTMLElement {
  const host = document.createElement('div')
  host.setAttribute('data-turnstile-widget', '')
  const form = anchor.closest('form')
  const submit = form?.querySelector('button[type="submit"], input[type="submit"]') as HTMLElement | null
  if (!submit?.parentElement) {
    // Send button outside the form (a fixed popup footer using form="..."): last thing in the form,
    // right above that footer. No form at all: the component's own spot.
    if (form) form.appendChild(host)
    else anchor.after(host)
    return host
  }
  const row = submit.parentElement
  const isButtonRow = row.tagName !== 'FORM' && Array.from(row.children).every(el => el.tagName === 'BUTTON' || el.tagName === 'A')
  const before = isButtonRow ? row : submit
  before.parentElement!.insertBefore(host, before)
  return host
}

/**
 * Spam protection placed inside every enquiry form: a hidden honeypot field plus Cloudflare
 * Turnstile. The widget is created when the form is on the page (so popup forms work), shows itself
 * only when Cloudflare needs a click ("interaction-only") just above the Send button, and puts
 * its token in a hidden `cf-turnstile-response` field of the form.
 */
/**
 * Speed (03/12/2026): Cloudflare's script (up to ~1.5 MB with its check) used to load and run as soon
 * as a form was on the page. It now starts on the visitor's first click, tap or key in the form, and at
 * the latest when Send is pressed (turnstileTokenFrom starts it and waits), so a submission still
 * carries its token.
 */
const starters = new WeakMap<Element, () => Promise<void>>()

export function FormHoneypot() {
  const box = useCallback((el: HTMLSpanElement | null) => {
    if (!el) return
    let started: Promise<void> | null = null
    let host: HTMLElement | null = null
    let widgetId: string | null = null
    const start = (): Promise<void> => {
      started ??= loadTurnstile()
        .then(() => {
          if (!el.isConnected || !window.turnstile || el.dataset.hosted) return
          el.dataset.hosted = '1'
          const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(window.location.hostname)
          host = widgetHost(el)
          widgetId = host.dataset.turnstileId = window.turnstile.render(host, {
            sitekey: local ? TURNSTILE_TEST_SITE_KEY : TURNSTILE_SITE_KEY,
            appearance: 'interaction-only',
            // Fits the form on every screen: full width, or Cloudflare's compact box below 300 px
            size: hostWidth(host) < 300 ? 'compact' : 'flexible',
            'refresh-expired': 'auto',
          })
        })
        .catch(() => { started = null /* the server still accepts the lead when the check is unavailable */ })
      return started
    }
    const area = el.closest('form') ?? el.parentElement
    if (!area) return
    starters.set(area, start)
    const events = ['focusin', 'pointerdown', 'keydown'] as const
    const onFirstUse = () => {
      events.forEach((name) => area.removeEventListener(name, onFirstUse, true))
      void start()
    }
    events.forEach((name) => area.addEventListener(name, onFirstUse, true))
    // When the form leaves the page (sent and replaced by the thank-you message, popup closed, another
    // page opened), remove the widget too. Without this Cloudflare logged "Cannot find Widget ...,
    // consider using turnstile.remove()" each time (GlitchTip warnings since 02/12/2026); the other four
    // dealer sites already do this.
    return () => {
      events.forEach((name) => area.removeEventListener(name, onFirstUse, true))
      if (starters.get(area) === start) starters.delete(area)
      if (widgetId && window.turnstile) { try { window.turnstile.remove(widgetId) } catch { /* already gone */ } }
      host?.remove()
      widgetId = null
      host = null
      delete el.dataset.hosted
    }
  }, [])
  return <>
    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>Leave this field empty<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
    </div>
    <span ref={box} hidden />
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
  // Straight to Send: start the check now and wait up to 8 s for the widget
  const start = starters.get(root)
  if (start) await Promise.race([start(), new Promise(r => setTimeout(r, 8_000))])
  const read = () => (root.querySelector('[name="cf-turnstile-response"]') as HTMLInputElement | null)?.value || ''
  const widget = root.querySelector('[data-turnstile-widget]') as HTMLElement | null
  for (let i = 0; i < 25 && !read() && widget?.dataset.turnstileId; i++) await new Promise(r => setTimeout(r, 200))
  const token = read()
  const id = widget?.dataset.turnstileId
  if (id && window.turnstile) { try { window.turnstile.reset(id) } catch { /* widget gone */ } }
  return token
}
