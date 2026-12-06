/** SEO in production (app: direto). */
import { expect, test } from '@playwright/test'

test('indexable, canonical and no X-Robots-Tag', async ({ page, baseURL }) => {
  const r = await page.goto('/')
  expect(r?.headers()['x-robots-tag']).toBeUndefined()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index, follow/)
  // Next.js prints the root canonical without the trailing slash (same URL).
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
  expect(canonical?.replace(/\/$/, '')).toBe(baseURL)
})

test('robots.txt allows and points to the sitemap; sitemap lists the routes', async ({
  request,
  baseURL,
}) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain('Allow: /')
  expect(robots).not.toContain('Disallow: /')
  expect(robots).toContain(`Sitemap: ${baseURL}/sitemap.xml`)
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain(`<loc>${baseURL}/</loc>`)
})
