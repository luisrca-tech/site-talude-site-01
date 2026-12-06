/**
 * Tracker interception for e2e: every request to Google/Meta hosts is recorded and answered
 * locally. fbevents.js is replaced by a stub that records fbq calls in window.__fbq; gtag.js and
 * gtm.js are empty scripts (assertions read window.dataLayer).
 */
import type { BrowserContext, Page } from '@playwright/test'

export const HOST_RASTREADOR =
  /(^|\.)(facebook\.net|facebook\.com|googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net)$/i

const FBEVENTS_STUB = `(function(){var f=window.fbq;if(!f)return;window.__fbq=window.__fbq||[];
f.callMethod=function(){window.__fbq.push([].slice.call(arguments));};
var q=f.queue||[];f.queue=[];q.forEach(function(a){f.callMethod.apply(f,a);});})();`

export async function interceptar(alvo: BrowserContext | Page): Promise<string[]> {
  const urls: string[] = []
  await alvo.route(
    (url) => HOST_RASTREADOR.test(url.hostname),
    (route) => {
      const u = route.request().url()
      urls.push(u)
      if (/fbevents\.js/.test(u)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: FBEVENTS_STUB,
        })
      }
      if (/\.js|gtag\/js|gtm\.js/.test(u)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: '/* stub */',
        })
      }
      return route.fulfill({ status: 204, body: '' })
    },
  )
  return urls
}

/** window.dataLayer with gtag `arguments` entries turned into arrays. */
export function dataLayer(page: Page): Promise<unknown[]> {
  return page.evaluate(() =>
    (window.dataLayer ?? []).map((e) =>
      e && typeof e === 'object' && 'length' in (e as object)
        ? Array.from(e as ArrayLike<unknown>)
        : e,
    ),
  )
}

export function chamadasFbq(page: Page): Promise<unknown[][]> {
  return page.evaluate(() => (window as unknown as { __fbq?: unknown[][] }).__fbq ?? [])
}

declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}
