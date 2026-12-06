/** GA4 + Meta Pixel with consent 'banner' (app: banner): reference behaviour (Consent Mode v2). */
import { expect, test } from '@playwright/test'
import { chamadasFbq, dataLayer, interceptar } from './rastreadores'

const NEGADO = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
}

test('nothing loads before a choice; Decline keeps it that way', async ({ browser }) => {
  const ctx = await browser.newContext()
  const urls = await interceptar(ctx)
  const page = await ctx.newPage()
  await page.goto('/padroes-naranja')
  const banner = page.locator('[data-consent-banner]')
  await expect(banner).toBeVisible()
  expect((await dataLayer(page))[0]).toEqual(['consent', 'default', NEGADO])
  await page.waitForTimeout(500)
  expect(urls).toEqual([])

  await banner.getByRole('button', { name: 'Recusar' }).click()
  await expect(banner).toHaveCount(0)
  const cookies = await ctx.cookies()
  expect(cookies.find((c) => c.name === 'nw_consentimento')?.value).toBe('v1.recusado')
  await page.reload()
  await page.getByTestId('link-b').click()
  await expect(page).toHaveURL('/padroes-naranja/b')
  await page.waitForTimeout(500)
  await expect(page.locator('[data-consent-banner]')).toHaveCount(0)
  expect(urls).toEqual([])
  await ctx.close()
})

test('Accept loads the tags, counts pageviews, survives reload and can be revoked', async ({
  browser,
}) => {
  const ctx = await browser.newContext()
  const urls = await interceptar(ctx)
  const page = await ctx.newPage()
  await page.goto('/padroes-naranja')
  await page.locator('[data-consent-banner]').getByRole('button', { name: 'Aceitar' }).click()
  await expect.poll(() => urls.some((u) => u.includes('gtag/js?id=G-TESTE1234'))).toBe(true)
  await expect.poll(() => urls.some((u) => u.includes('fbevents.js'))).toBe(true)
  const dl = await dataLayer(page)
  const consent = dl.filter((e) => Array.isArray(e) && e[0] === 'consent')
  expect(consent.map((e) => (e as unknown[])[1])).toEqual(['default', 'update'])
  expect(dl).toContainEqual(expect.arrayContaining(['event', 'page_view']))
  expect(await chamadasFbq(page)).toContainEqual(['consent', 'grant'])

  await page.reload()
  await expect(page.locator('[data-consent-banner]')).toHaveCount(0)
  await expect.poll(async () => (await chamadasFbq(page)).some((c) => c[0] === 'track')).toBe(true)

  await page.locator('[data-consent-open]').click()
  await page.locator('[data-consent-banner]').getByRole('button', { name: 'Recusar' }).click()
  const depois = await dataLayer(page)
  expect(depois.at(-1)).toEqual(['consent', 'update', NEGADO])
  expect(
    await page.evaluate(
      () => (window as unknown as Record<string, unknown>)['ga-disable-G-TESTE1234'],
    ),
  ).toBe(true)
  expect(await chamadasFbq(page)).toContainEqual(['consent', 'revoke'])
  expect((await ctx.cookies()).find((c) => c.name === 'nw_consentimento')?.value).toBe(
    'v1.recusado',
  )
  await ctx.close()
})
