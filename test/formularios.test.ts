import { describe, expect, mock, test } from 'bun:test'
import {
  type Envio,
  lerConfiguracaoDeFormularios,
  processarEnvio,
} from '../lib/naranja/formularios'
import { criarLimitador } from '../lib/naranja/limite'

const config = JSON.stringify({
  contato: { to: ['equipe@exemplo.com'], from: 'Site <onboarding@resend.dev>', subject: 'Contato' },
  newsletter: { to: ['marketing@exemplo.com'] },
})

const valido = { nome: 'Ana', email: 'ana@exemplo.com', mensagem: 'Olá', bairro: 'Centro' }

function cenario(
  env: Record<string, string | undefined>,
  limitador = criarLimitador({ max: 5, janelaMs: 60_000 }),
) {
  const enviar = mock(async (_: Envio) => ({ ok: true as const }))
  const logs: string[] = []
  const rodar = (formId: string, corpo: unknown, ip = '10.0.0.1') =>
    processarEnvio({ formId, corpo, ip, env, enviar, limitador, log: (l) => logs.push(l) })
  return { enviar, logs, rodar }
}

describe('lerConfiguracaoDeFormularios', () => {
  test('fills from and subject defaults', () => {
    expect(lerConfiguracaoDeFormularios(config)).toEqual({
      contato: {
        to: ['equipe@exemplo.com'],
        from: 'Site <onboarding@resend.dev>',
        subject: 'Contato',
      },
      newsletter: {
        to: ['marketing@exemplo.com'],
        from: 'onboarding@resend.dev',
        subject: 'Novo envio do formulário newsletter',
      },
    })
  })

  test('missing or invalid config is empty', () => {
    expect(lerConfiguracaoDeFormularios(undefined)).toEqual({})
    expect(lerConfiguracaoDeFormularios('{')).toEqual({})
    expect(lerConfiguracaoDeFormularios('{"x":{"to":["não é email"]}}')).toEqual({})
  })
})

describe('processarEnvio', () => {
  test('sends through Resend with the form config when the key exists', async () => {
    const { enviar, rodar, logs } = cenario({ RESEND_API_KEY: 're_test', FORMS_CONFIG: config })
    const r = await rodar('contato', valido)
    expect(r).toEqual({ status: 200, corpo: { status: 'enviado' } })
    expect(enviar).toHaveBeenCalledTimes(1)
    const envio = enviar.mock.calls[0]?.[0]
    expect(envio).toMatchObject({
      chave: 're_test',
      from: 'Site <onboarding@resend.dev>',
      to: ['equipe@exemplo.com'],
      subject: 'Contato',
      replyTo: 'ana@exemplo.com',
    })
    expect(envio?.text).toContain('Nome: Ana')
    expect(envio?.text).toContain('bairro: Centro')
    expect(logs).toEqual([])
  })

  test('without the key: success pending configuration, one log line without PII', async () => {
    const { enviar, rodar, logs } = cenario({ FORMS_CONFIG: config })
    const r = await rodar('contato', valido)
    expect(r).toEqual({ status: 200, corpo: { status: 'pendente_configuracao' } })
    expect(enviar).not.toHaveBeenCalled()
    expect(logs).toHaveLength(1)
    expect(JSON.parse(logs[0] ?? '')).toEqual({
      evento: 'formulario.pendente_configuracao',
      formulario: 'contato',
      motivo: 'sem_resend_api_key',
    })
    expect(logs[0]).not.toContain('ana@exemplo.com')
    expect(logs[0]).not.toContain('Ana')
  })

  test('key but no recipients for the form: pending too', async () => {
    const { enviar, rodar, logs } = cenario({ RESEND_API_KEY: 're_test' })
    expect((await rodar('contato', valido)).corpo).toEqual({ status: 'pendente_configuracao' })
    expect(enviar).not.toHaveBeenCalled()
    expect(JSON.parse(logs[0] ?? '').motivo).toBe('sem_destinatarios')
  })

  test('a verification submission says whether the form is configured and never sends', async () => {
    const verificacao = { nw_verificacao: '1' }
    const pronto = cenario({ RESEND_API_KEY: 're_test', FORMS_CONFIG: config })
    expect(await pronto.rodar('contato', verificacao)).toEqual({
      status: 200,
      corpo: { status: 'configurado' },
    })
    expect(pronto.enviar).not.toHaveBeenCalled()
    const semChave = cenario({ FORMS_CONFIG: config })
    expect((await semChave.rodar('contato', verificacao)).corpo).toEqual({
      status: 'pendente_configuracao',
    })
    expect(semChave.enviar).not.toHaveBeenCalled()
    const semDestino = cenario({ RESEND_API_KEY: 're_test' })
    expect((await semDestino.rodar('newsletter', verificacao)).corpo).toEqual({
      status: 'pendente_configuracao',
    })
  })

  test('honeypot filled: pretends success and never sends', async () => {
    const { enviar, rodar } = cenario({ RESEND_API_KEY: 're_test', FORMS_CONFIG: config })
    const r = await rodar('contato', { ...valido, nw_hp: 'http://spam' })
    expect(r).toEqual({ status: 200, corpo: { status: 'enviado' } })
    expect(enviar).not.toHaveBeenCalled()
  })

  test('validation errors list the fields', async () => {
    const { rodar } = cenario({})
    expect(await rodar('contato', { email: 'x' })).toEqual({
      status: 422,
      corpo: { status: 'invalido', campos: ['email'] },
    })
    expect(await rodar('contato', { nome: 'Ana' })).toEqual({
      status: 422,
      corpo: { status: 'invalido', campos: ['email'] },
    })
    expect((await rodar('contato', 'texto')).status).toBe(422)
    expect((await rodar('contato', { ...valido, mensagem: 'x'.repeat(5001) })).corpo).toEqual({
      status: 'invalido',
      campos: ['mensagem'],
    })
  })

  test('a phone alone is enough contact', async () => {
    const { rodar } = cenario({})
    expect((await rodar('contato', { nome: 'Ana', telefone: '+55 11 99999-0000' })).status).toBe(
      200,
    )
  })

  test('too many extra fields are refused', async () => {
    const { rodar } = cenario({})
    const extras = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`campo${i}`, 'x']))
    expect((await rodar('contato', { ...valido, ...extras })).status).toBe(422)
  })

  test('invalid form id → 404', async () => {
    const { rodar } = cenario({})
    expect((await rodar('../etc', valido)).status).toBe(404)
  })

  test('rate limit per IP', async () => {
    const { rodar } = cenario({}, criarLimitador({ max: 2, janelaMs: 60_000 }))
    expect((await rodar('contato', valido)).status).toBe(200)
    expect((await rodar('contato', valido)).status).toBe(200)
    expect(await rodar('contato', valido)).toEqual({ status: 429, corpo: { status: 'limite' } })
    expect((await rodar('contato', valido, '10.0.0.2')).status).toBe(200)
  })

  test('provider failure → 502 and an error line without PII', async () => {
    const enviar = mock(async (_: Envio) => ({ ok: false as const, erro: 'validation_error' }))
    const logs: string[] = []
    const r = await processarEnvio({
      formId: 'contato',
      corpo: valido,
      ip: '1.1.1.1',
      env: { RESEND_API_KEY: 're_test', FORMS_CONFIG: config },
      enviar,
      limitador: criarLimitador({ max: 5, janelaMs: 1000 }),
      log: (l) => logs.push(l),
    })
    expect(r).toEqual({ status: 502, corpo: { status: 'falha_envio' } })
    expect(JSON.parse(logs[0] ?? '')).toEqual({
      evento: 'formulario.falha_envio',
      formulario: 'contato',
      erro: 'validation_error',
    })
  })
})

describe('criarLimitador', () => {
  test('the window expires', () => {
    let agora = 0
    const l = criarLimitador({ max: 1, janelaMs: 1000, agora: () => agora })
    expect(l.permitir('a')).toBe(true)
    expect(l.permitir('a')).toBe(false)
    agora = 1001
    expect(l.permitir('a')).toBe(true)
  })
})
