/** SEO outside production (app: preview). */
import { expect, test } from '@playwright/test'

test('noindex header and meta, no canonical, but title, description, icons and OG', async ({
  page,
}) => {
  const r = await page.goto('/')
  expect(r?.headers()['x-robots-tag']).toContain('noindex')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
  await expect(page).toHaveTitle(/\S/)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/)
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute('href', /icon/)
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /apple-icon/)
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200')
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630')
  const og = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(og).toBeTruthy()
  const imagem = await page.request.get(new URL(og ?? '').pathname + new URL(og ?? '').search)
  expect(imagem.status()).toBe(200)
  expect(imagem.headers()['content-type']).toContain('image/png')
})

test('every page has its own OG image, collection items included', async ({ page }) => {
  for (const rota of ['/padroes-naranja/b', '/padroes-naranja/itens/primeiro']) {
    await page.goto(rota)
    const og = await page.locator('meta[property="og:image"]').getAttribute('content')
    expect(og).toContain(`${rota}/opengraph-image`)
  }
})

test('robots.txt disallows everything and has no sitemap', async ({ request }) => {
  const r = await request.get('/robots.txt')
  const corpo = await r.text()
  expect(corpo).toContain('Disallow: /')
  expect(corpo).not.toMatch(/Sitemap:/i)
  expect(r.headers()['x-robots-tag']).toContain('noindex')
})

test('sitemap has no URL outside production', async ({ request }) => {
  const corpo = await (await request.get('/sitemap.xml')).text()
  expect(corpo).not.toContain('<loc>')
})
