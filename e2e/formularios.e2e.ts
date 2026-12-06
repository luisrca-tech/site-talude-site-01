/** Forms without RESEND_API_KEY (app: preview): success pending configuration. */
import { expect, test } from '@playwright/test'

test('submitting shows success and the API says pendente_configuracao', async ({ page }) => {
  await page.goto('/padroes-naranja')
  const form = page.locator('form[data-form-id="contato"]')
  await form.getByLabel('Nome').fill('Teste')
  await form.getByLabel('E-mail').fill('teste@exemplo.com')
  await form.getByLabel('Mensagem').fill('Olá')
  const resposta = page.waitForResponse('**/api/forms/contato')
  await form.getByRole('button', { name: 'Enviar' }).click()
  const r = await resposta
  expect(await r.json()).toEqual({ status: 'pendente_configuracao' })
  await expect(form).toHaveAttribute('data-estado', 'sucesso')
  await expect(form.getByRole('status')).toContainText('Recebemos')
})

test('invalid payload shows the error state', async ({ page }) => {
  await page.goto('/padroes-naranja')
  const form = page.locator('form[data-form-id="contato"]')
  await form.getByLabel('Nome').fill('Sem contato')
  await form.getByRole('button', { name: 'Enviar' }).click()
  await expect(form).toHaveAttribute('data-estado', 'erro')
  await expect(form.getByRole('alert')).toHaveAttribute('data-campos', 'email')
})

test('honeypot and unknown form ids', async ({ request }) => {
  const hp = await request.post('/api/forms/newsletter', {
    data: { email: 'bot@exemplo.com', nw_hp: 'x' },
  })
  expect(await hp.json()).toEqual({ status: 'enviado' })
  const desconhecido = await request.post('/api/forms/..%2Fx', { data: { email: 'a@b.com' } })
  expect(desconhecido.status()).toBe(404)
})
