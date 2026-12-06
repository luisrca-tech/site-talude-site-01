/** No tracking IDs (app: preview), or IDs outside production (app: staging): no tracker, no banner. */
import { expect, test } from '@playwright/test'
import { interceptar } from './rastreadores'

test('no IDs → no tracker at all', async ({ page }) => {
  const urls = await interceptar(page)
  await page.goto('/padroes-naranja')
  await page.getByTestId('link-b').click()
  await expect(page).toHaveURL('/padroes-naranja/b')
  await page.waitForTimeout(500)
  expect(urls).toEqual([])
  expect(
    await page.locator('script[src*="googletagmanager"], script[src*="facebook"]').count(),
  ).toBe(0)
  expect(await page.evaluate(() => typeof (window as { gtag?: unknown }).gtag)).toBe('undefined')
  await expect(page.locator('[data-consent-banner]')).toHaveCount(0)
  await expect(page.locator('[data-consent-open]')).toHaveCount(0)
})
