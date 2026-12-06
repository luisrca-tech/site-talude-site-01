/** GTM precedence (app: gtm, which also has GA4 and Pixel IDs): only GTM loads. */
import { expect, test } from '@playwright/test'
import { dataLayer, interceptar } from './rastreadores'

test('only GTM, noscript iframe, dataLayer page_view on route changes', async ({ page }) => {
  const urls = await interceptar(page)
  const r = await page.goto('/padroes-naranja')
  expect(await r?.text()).toContain('googletagmanager.com/ns.html?id=GTM-TESTE12')
  await expect.poll(() => urls.some((u) => u.includes('gtm.js?id=GTM-TESTE12'))).toBe(true)
  expect(urls.some((u) => u.includes('gtag/js') || u.includes('fbevents'))).toBe(false)
  await expect(page.locator('[data-consent-banner]')).toHaveCount(0)

  const eventos = async () =>
    (await dataLayer(page))
      .filter((e) => !Array.isArray(e) && (e as { event?: string }).event === 'page_view')
      .map((e) => (e as { page_path: string }).page_path)
  expect(await eventos()).toEqual([])
  await page.getByTestId('link-b').click()
  await expect(page).toHaveURL('/padroes-naranja/b')
  await expect.poll(eventos).toEqual(['/padroes-naranja/b'])
})
