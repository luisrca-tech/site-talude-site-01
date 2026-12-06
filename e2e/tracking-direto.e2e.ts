/** GA4 + Meta Pixel with consent 'nenhum' (app: direto). */
import { expect, test } from '@playwright/test'
import { chamadasFbq, dataLayer, interceptar } from './rastreadores'

test('scripts load at once, no banner, pageview on every route change', async ({ page }) => {
  const urls = await interceptar(page)
  await page.goto('/padroes-naranja')
  await expect.poll(() => urls.some((u) => u.includes('gtag/js?id=G-TESTE1234'))).toBe(true)
  await expect.poll(() => urls.some((u) => u.includes('fbevents.js'))).toBe(true)
  await expect(page.locator('[data-consent-banner]')).toHaveCount(0)
  await expect(page.locator('[data-consent-open]')).toHaveCount(0)

  const pageviews = async () =>
    (await dataLayer(page)).filter(
      (e) => Array.isArray(e) && e[0] === 'event' && e[1] === 'page_view',
    ) as Array<[string, string, { page_path: string }]>
  await expect
    .poll(async () => (await pageviews()).map((e) => e[2].page_path))
    .toEqual(['/padroes-naranja'])
  const dl = await dataLayer(page)
  expect(dl.some((e) => Array.isArray(e) && e[0] === 'consent')).toBe(false)
  expect(dl).toContainEqual(['config', 'G-TESTE1234', { send_page_view: false }])

  await page.getByTestId('link-b').click()
  await expect(page).toHaveURL('/padroes-naranja/b')
  await expect
    .poll(async () => (await pageviews()).map((e) => e[2].page_path))
    .toEqual(['/padroes-naranja', '/padroes-naranja/b'])

  const fbq = await chamadasFbq(page)
  expect(fbq).toContainEqual(['init', '1234567890'])
  expect(fbq.filter((c) => c[0] === 'track' && c[1] === 'PageView')).toHaveLength(2)
  expect(fbq.some((c) => c[0] === 'consent')).toBe(false)
})
