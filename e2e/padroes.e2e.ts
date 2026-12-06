/** Probes of the Naranja patterns catalog (patterns.json → `sonda`). App: preview. */
import { expect, type Page, test } from '@playwright/test'

const A = '/padroes-naranja'
const B = '/padroes-naranja/b'

const scrollLeft = (page: Page, rotulo: string) =>
  page.getByRole('region', { name: rotulo }).evaluate((el) => el.scrollLeft)

test.describe('lightbox', () => {
  test('opens from the gallery, navigates by keyboard, traps focus and restores it', async ({
    page,
  }) => {
    await page.goto(A)
    const primeira = page.locator('img[alt="Imagem 1"]').first()
    await primeira.click()
    const dialogo = page.getByRole('dialog', { name: 'Galeria de imagens' })
    await expect(dialogo).toBeVisible()
    await expect(dialogo.locator('figcaption')).toHaveText('1 / 4')
    await page.keyboard.press('ArrowRight')
    await expect(dialogo.locator('figcaption')).toHaveText('2 / 4')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(dialogo.locator('figcaption')).toHaveText('4 / 4')
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab')
      expect(await dialogo.evaluate((d) => d.contains(document.activeElement))).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(dialogo).toBeHidden()
    await expect(primeira).toBeFocused()
  })

  test('opens with Enter and swipes', async ({ page }) => {
    await page.goto(A)
    await page.locator('img[alt="Imagem 1"]').first().focus()
    await page.keyboard.press('Enter')
    const dialogo = page.getByRole('dialog')
    await expect(dialogo).toBeVisible()
    const caixa = await dialogo.locator('figure img').boundingBox()
    if (!caixa) throw new Error('no image box')
    const y = caixa.y + caixa.height / 2
    await page.mouse.move(caixa.x + caixa.width * 0.8, y)
    await page.mouse.down()
    await page.mouse.move(caixa.x + caixa.width * 0.2, y, { steps: 5 })
    await page.mouse.up()
    await expect(dialogo.locator('figcaption')).toHaveText('2 / 4')
  })

  test('previous and next show another image, also when opened from a copy', async ({ page }) => {
    // The gallery repeats its four images (as a looping carousel does): copies are one image.
    await page.goto(A)
    await page.locator('img[alt="Imagem 2"]').nth(1).click()
    const dialogo = page.getByRole('dialog', { name: 'Galeria de imagens' })
    const imagem = dialogo.locator('figure img')
    await expect(dialogo.locator('figcaption')).toHaveText('2 / 4')
    await expect(imagem).toHaveAttribute('src', /\/padroes\/2\.svg$/)
    await dialogo.getByRole('button', { name: 'Próxima imagem' }).click()
    await expect(imagem).toHaveAttribute('src', /\/padroes\/3\.svg$/)
    await dialogo.getByRole('button', { name: 'Imagem anterior' }).click()
    await dialogo.getByRole('button', { name: 'Imagem anterior' }).click()
    await expect(imagem).toHaveAttribute('src', /\/padroes\/1\.svg$/)
    await expect(dialogo.locator('figcaption')).toHaveText('1 / 4')
  })

  test('one image repeated opens alone, with no previous/next to press', async ({ page }) => {
    await page.goto(A)
    await page.locator('img[alt="Repetida"]').nth(2).click()
    const dialogo = page.getByRole('dialog', { name: 'Imagem repetida' })
    await expect(dialogo).toBeVisible()
    await expect(dialogo.getByRole('button', { name: 'Próxima imagem' })).toHaveCount(0)
    await expect(dialogo.getByRole('button', { name: 'Imagem anterior' })).toHaveCount(0)
    await expect(dialogo.locator('figcaption')).toHaveCount(0)
  })

  test('opens from a carousel that captures the pointer on its box', async ({ page }) => {
    // With pointer capture the click is retargeted to the box: the trigger is the one under it.
    await page.goto(A)
    await page.locator('img[alt="Slide 2"]').click()
    const dialogo = page.getByRole('dialog', { name: 'Pointer capture carousel' })
    await expect(dialogo).toBeVisible()
    await expect(dialogo.locator('figcaption')).toHaveText('2 / 3')
  })
})

test.describe('drag-rail', () => {
  test('mouse drag scrolls, has momentum and never clicks', async ({ page }) => {
    await page.goto(A)
    const trilho = page.getByRole('region', { name: 'Trilho de botões' })
    await trilho.scrollIntoViewIfNeeded()
    const caixa = await trilho.boundingBox()
    if (!caixa) throw new Error('no rail box')
    const y = caixa.y + caixa.height / 2
    await page.mouse.move(caixa.x + 600, y)
    await page.mouse.down()
    await page.mouse.move(caixa.x + 200, y, { steps: 8 })
    await page.mouse.up()
    const aoSoltar = await scrollLeft(page, 'Trilho de botões')
    expect(aoSoltar).toBeGreaterThan(300)
    await expect.poll(() => scrollLeft(page, 'Trilho de botões')).toBeGreaterThan(aoSoltar)
    await expect(page.getByTestId('cliques')).toHaveText('0')
    await page.getByRole('button', { name: 'Cartão 3', exact: true }).click()
    await expect(page.getByTestId('cliques')).toHaveText('1')
  })

  test('a drag over images does not open the lightbox', async ({ page }) => {
    await page.goto(A)
    const caixa = await page.getByRole('region', { name: 'Trilho de teste' }).boundingBox()
    if (!caixa) throw new Error('no rail box')
    const y = caixa.y + caixa.height / 2
    await page.mouse.move(caixa.x + 500, y)
    await page.mouse.down()
    await page.mouse.move(caixa.x + 100, y, { steps: 8 })
    await page.mouse.up()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await scrollLeft(page, 'Trilho de teste')).toBeGreaterThan(200)
  })

  test('trackpad horizontal wheel and keyboard arrows', async ({ page }) => {
    await page.goto(A)
    const trilho = page.getByRole('region', { name: 'Trilho de botões' })
    await trilho.scrollIntoViewIfNeeded()
    await trilho.hover()
    await page.mouse.wheel(250, 0)
    await expect.poll(() => scrollLeft(page, 'Trilho de botões')).toBeGreaterThan(100)
    await trilho.evaluate((el) => {
      el.scrollLeft = 0
    })
    await trilho.focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => scrollLeft(page, 'Trilho de botões')).toBeGreaterThan(100)
    await page.keyboard.press('Home')
    await expect.poll(() => scrollLeft(page, 'Trilho de botões')).toBe(0)
  })
})

test.describe('page-runway', () => {
  test('the end of the page opens the next route, and loops back', async ({ page }) => {
    await page.goto(A)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(page).toHaveURL(B)
    await expect(page.locator('[data-pagina="b"]')).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(page).toHaveURL(A)
  })

  test('reduced motion: no automatic navigation, a plain link', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.goto(A)
    await expect(page.locator('[data-page-runway]')).toHaveAttribute('data-reduzido', '')
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(800)
    await expect(page).toHaveURL(A)
    await page.getByRole('link', { name: 'Próxima: B' }).click()
    await expect(page).toHaveURL(B)
    await ctx.close()
  })
})

test.describe('route-transition', () => {
  test('client navigation goes through a View Transition and history works', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __vt: number }
      w.__vt = 0
      const original = document.startViewTransition?.bind(document)
      if (!original) return
      document.startViewTransition = ((arg: Parameters<typeof original>[0]) => {
        w.__vt++
        return original(arg)
      }) as typeof document.startViewTransition
    })
    await page.goto(A)
    await page.getByTestId('link-b').click()
    await expect(page).toHaveURL(B)
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __vt: number }).__vt))
      .toBeGreaterThan(0)
    await page.goBack()
    await expect(page.locator('[data-pagina="a"]')).toBeVisible()
    await page.goForward()
    await expect(page.locator('[data-pagina="b"]')).toBeVisible()
    await page.reload()
    await expect(page.locator('[data-pagina="b"]')).toBeVisible()
  })

  test('collection routes render by direct access', async ({ page }) => {
    const r = await page.goto('/padroes-naranja/itens/segundo')
    expect(r?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: 'Segundo item' })).toBeVisible()
  })
})

test('hash-redirect: legacy #slug lands on the route', async ({ page }) => {
  await page.goto(`${A}#pagina-b`)
  await expect(page).toHaveURL(B)
})

test('smooth-scroll: Lenis on when opted in, off with reduced motion', async ({
  page,
  browser,
}) => {
  await page.goto(B)
  await expect(page.locator('html')).toHaveAttribute('data-smooth-scroll', '')
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const reduzida = await ctx.newPage()
  await reduzida.goto(B)
  await reduzida.waitForTimeout(300)
  await expect(reduzida.locator('html')).not.toHaveAttribute('data-smooth-scroll', '')
  await ctx.close()
})

test('not-found: unknown route answers 404 with a way home', async ({ page }) => {
  const r = await page.goto('/nao-existe')
  expect(r?.status()).toBe(404)
  await expect(page.locator('[data-not-found]')).toBeVisible()
  await expect(page.getByRole('link', { name: /Voltar para o início/ })).toHaveAttribute(
    'href',
    '/',
  )
})

test('focus-visible: keyboard focus has a visible outline', async ({ page }) => {
  await page.goto(A)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const contorno = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const s = getComputedStyle(el)
    return { tag: el.tagName, estilo: s.outlineStyle, largura: Number.parseFloat(s.outlineWidth) }
  })
  expect(contorno.tag).toBe('A')
  expect(contorno.estilo).not.toBe('none')
  expect(contorno.largura).toBeGreaterThan(0)
})

test('reduced-motion: transitions are instant', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.goto(A)
  const duracao = await page.evaluate(() => {
    const el = document.createElement('div')
    el.style.transition = 'opacity 1s'
    document.body.appendChild(el)
    return getComputedStyle(el).transitionDuration
  })
  expect(Number.parseFloat(duracao)).toBeLessThan(0.001)
  await ctx.close()
})

test('social links: only valid https links render', async ({ page }) => {
  await page.goto(A)
  const sociais = page.locator('[data-social-links] a')
  await expect(sociais).toHaveCount(1)
  await expect(sociais.first()).toHaveAttribute('data-rede', 'instagram')
  await expect(sociais.first()).toHaveAttribute('href', 'https://instagram.com/exemplo')
})

test.describe('share image', () => {
  /** Luminance spread of a 1200x630 PNG, measured in the page (canvas). */
  const medir = (page: Page, caminho: string) =>
    page.evaluate(async (url) => {
      const img = new Image()
      img.src = url
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      const g = c.getContext('2d') as CanvasRenderingContext2D
      g.drawImage(img, 0, 0)
      const d = g.getImageData(0, 0, c.width, c.height).data
      let s = 0
      let s2 = 0
      const n = d.length / 4
      for (let i = 0; i < d.length; i += 4) {
        const l = (0.2126 * (d[i] ?? 0) + 0.7152 * (d[i + 1] ?? 0) + 0.0722 * (d[i + 2] ?? 0)) / 255
        s += l
        s2 += l * l
      }
      const m = s / n
      const [r, gr, b] = g.getImageData(1100, 60, 1, 1).data
      return {
        largura: c.width,
        altura: c.height,
        desvio: Math.sqrt(s2 / n - m * m),
        cantoSuperior: [r, gr, b],
      }
    }, caminho)

  test('a page with a chosen image shares it full bleed, with title and brand over it', async ({
    page,
  }) => {
    await page.goto(A)
    const comImagem = await medir(page, `${B}/opengraph-image`)
    expect(comImagem).toMatchObject({ largura: 1200, altura: 630 })
    expect(comImagem.desvio).toBeGreaterThan(0.06)
    // The picture fills the frame: the top corner shows its sky, not the brand background.
    const [r, , b] = comImagem.cantoSuperior as number[]
    expect(b).toBeGreaterThan(150)
    expect(b).toBeGreaterThan((r ?? 0) + 40)
  })
})
