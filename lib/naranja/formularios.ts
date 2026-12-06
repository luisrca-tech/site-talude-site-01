/**
 * Form submissions (ADR-026): Zod validation, honeypot, rate limit per IP and delivery through
 * Resend when RESEND_API_KEY exists. Without the key (or without recipients for the form) the
 * visitor still sees success, the response says `pendente_configuracao` and one structured log
 * line without PII tells the operation. The sender is injected so tests never reach Resend.
 */
import { z } from 'zod'
import type { Env } from './ambiente'
import type { Limitador } from './limite'

export const REMETENTE_PADRAO = 'onboarding@resend.dev'
/** Hidden field real visitors never fill. */
export const CAMPO_HONEYPOT = 'nw_hp'
/**
 * Verification submission (the pipeline's check after keys are applied): answers whether the form
 * is configured (key + recipients) without validating fields or sending anything.
 */
export const CAMPO_VERIFICACAO = 'nw_verificacao'

const ID_FORMULARIO = /^[a-z0-9][a-z0-9_-]{0,39}$/
const MAX_EXTRAS = 20

const ConfiguracaoFormularioSchema = z.object({
  to: z.array(z.email()).min(1),
  from: z.string().min(3).optional(),
  subject: z.string().min(1).max(200).optional(),
})
const FormsConfigSchema = z.record(z.string(), ConfiguracaoFormularioSchema)

export type ConfiguracaoFormulario = { to: string[]; from: string; subject: string }

/** FORMS_CONFIG: `{"<formId>": {"to": [...], "from"?: "...", "subject"?: "..."}}`. Invalid → `{}`. */
export function lerConfiguracaoDeFormularios(
  bruto: string | undefined,
): Record<string, ConfiguracaoFormulario> {
  if (!bruto) return {}
  let json: unknown
  try {
    json = JSON.parse(bruto)
  } catch {
    return {}
  }
  const r = FormsConfigSchema.safeParse(json)
  if (!r.success) return {}
  return Object.fromEntries(
    Object.entries(r.data).map(([id, c]) => [
      id,
      {
        to: c.to,
        from: c.from ?? REMETENTE_PADRAO,
        subject: c.subject ?? `Novo envio do formulário ${id}`,
      },
    ]),
  )
}

const texto = (max: number) => z.string().trim().max(max)

export const EnvioFormularioSchema = z
  .object({
    nome: texto(120).optional(),
    email: z.email().max(254).optional(),
    telefone: texto(40).optional(),
    mensagem: texto(5000).optional(),
    [CAMPO_HONEYPOT]: z.string().optional(),
  })
  .catchall(texto(1000))
  .superRefine((v, ctx) => {
    if (!v.email && !v.telefone) {
      ctx.addIssue({ code: 'custom', path: ['email'], message: 'Informe e-mail ou telefone.' })
    }
    const extras = Object.keys(v).filter(
      (k) => !['nome', 'email', 'telefone', 'mensagem', CAMPO_HONEYPOT].includes(k),
    )
    if (extras.length > MAX_EXTRAS) {
      ctx.addIssue({ code: 'custom', path: ['_extras'], message: 'Campos demais.' })
    }
    for (const k of extras) {
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(k)) {
        ctx.addIssue({ code: 'custom', path: [k], message: 'Nome de campo inválido.' })
      }
    }
  })

export type Envio = {
  chave: string
  from: string
  to: string[]
  subject: string
  text: string
  replyTo?: string
}

export type ResultadoEnvio = { ok: true } | { ok: false; erro: string }

export type RespostaFormulario =
  | { status: 200; corpo: { status: 'enviado' | 'pendente_configuracao' | 'configurado' } }
  | { status: 404; corpo: { status: 'formulario_desconhecido' } }
  | { status: 422; corpo: { status: 'invalido'; campos: string[] } }
  | { status: 429; corpo: { status: 'limite' } }
  | { status: 502; corpo: { status: 'falha_envio' } }

const ROTULOS: Record<string, string> = {
  nome: 'Nome',
  email: 'E-mail',
  telefone: 'Telefone',
  mensagem: 'Mensagem',
}

function corpoDoEmail(formId: string, dados: Record<string, string | undefined>): string {
  const linhas = Object.entries(dados)
    .filter(([k, v]) => k !== CAMPO_HONEYPOT && v)
    .map(([k, v]) => `${ROTULOS[k] ?? k}: ${v}`)
  return [`Formulário: ${formId}`, '', ...linhas].join('\n')
}

export async function processarEnvio(entrada: {
  formId: string
  corpo: unknown
  ip: string
  env: Env
  enviar: (envio: Envio) => Promise<ResultadoEnvio>
  limitador: Limitador
  log: (linha: string) => void
}): Promise<RespostaFormulario> {
  const { formId, env } = entrada
  if (!ID_FORMULARIO.test(formId))
    return { status: 404, corpo: { status: 'formulario_desconhecido' } }
  if (!entrada.limitador.permitir(`${formId}:${entrada.ip}`)) {
    return { status: 429, corpo: { status: 'limite' } }
  }

  const bruto = entrada.corpo
  if (bruto && typeof bruto === 'object' && (bruto as Record<string, unknown>)[CAMPO_HONEYPOT]) {
    return { status: 200, corpo: { status: 'enviado' } }
  }

  const chave = env.RESEND_API_KEY
  const config = lerConfiguracaoDeFormularios(env.FORMS_CONFIG)[formId]
  if (bruto && typeof bruto === 'object' && (bruto as Record<string, unknown>)[CAMPO_VERIFICACAO]) {
    return {
      status: 200,
      corpo: { status: chave && config ? 'configurado' : 'pendente_configuracao' },
    }
  }

  const r = EnvioFormularioSchema.safeParse(bruto)
  if (!r.success) {
    const campos = [...new Set(r.error.issues.map((i) => String(i.path[0] ?? '_corpo')))]
    return { status: 422, corpo: { status: 'invalido', campos } }
  }

  if (!chave || !config) {
    entrada.log(
      JSON.stringify({
        evento: 'formulario.pendente_configuracao',
        formulario: formId,
        motivo: chave ? 'sem_destinatarios' : 'sem_resend_api_key',
      }),
    )
    return { status: 200, corpo: { status: 'pendente_configuracao' } }
  }

  const resultado = await entrada.enviar({
    chave,
    from: config.from,
    to: config.to,
    subject: config.subject,
    text: corpoDoEmail(formId, r.data),
    ...(r.data.email ? { replyTo: r.data.email } : {}),
  })
  if (!resultado.ok) {
    entrada.log(
      JSON.stringify({
        evento: 'formulario.falha_envio',
        formulario: formId,
        erro: resultado.erro,
      }),
    )
    return { status: 502, corpo: { status: 'falha_envio' } }
  }
  return { status: 200, corpo: { status: 'enviado' } }
}
