/** Probe of the mobile menu pattern (patterns.json → `mobile-menu`). App: preview. */
import { expect, test } from '@playwright/test'

const A = '/padroes-naranja'
const B = '/padroes-naranja/b'

test.describe('mobile-menu', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('opens a sheet with the links, traps focus, closes with Esc and returns focus', async ({
    page,
  }) => {
    await page.goto(A)
    const botao = page.getByRole('button', { name: 'Abrir menu' })
    await expect(botao).toBeVisible()
    await expect(botao).toHaveAttribute('aria-expanded', 'false')
    // Added where the reference has nothing: the ruler does not count its pixels.
    await expect(botao).toHaveAttribute('data-nw-acrescimo', '')
    const painel = page.locator(`#${await botao.getAttribute('aria-controls')}`)
    await expect(painel).toBeHidden()
    await botao.click()
    const alternador = page.locator('button[data-nw-menu]')
    await expect(alternador).toHaveAttribute('aria-expanded', 'true')
    await expect(alternador).toHaveAccessibleName('Fechar menu')
    const dialogo = page.getByRole('dialog', { name: 'Menu' })
    await expect(dialogo).toBeVisible()
    await expect(dialogo.getByRole('link', { name: 'Página A' })).toBeFocused()
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab')
      expect(await dialogo.evaluate((d) => d.contains(document.activeElement))).toBe(true)
    }
    await page.keyboard.press('Shift+Tab')
    expect(await dialogo.evaluate((d) => d.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialogo).toBeHidden()
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeFocused()
  })

  test('a click outside the sheet closes it', async ({ page }) => {
    await page.goto(A)
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const dialogo = page.getByRole('dialog', { name: 'Menu' })
    await expect(dialogo).toBeVisible()
    await page.mouse.click(10, 400)
    await expect(dialogo).toBeHidden()
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  test('every link is reachable by clicks and navigating closes the sheet', async ({ page }) => {
    await page.goto(A)
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Página B' }).click()
    await expect(page).toHaveURL(new RegExp(`${B}$`))
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})

test.describe('mobile-menu on desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('the menu button is hidden above the breakpoint', async ({ page }) => {
    await page.goto(A)
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeHidden()
  })
})
