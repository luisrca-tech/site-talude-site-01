/** Form endpoint (ADR-026): see lib/naranja/formularios.ts for the rules. */
import { Resend } from 'resend'
import { type Envio, processarEnvio, type ResultadoEnvio } from '@/lib/naranja/formularios'
import { lerCorpoLimitado } from '@/lib/naranja/corpo'
import { criarLimitador } from '@/lib/naranja/limite'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_BYTES = 64 * 1024
const limitador = criarLimitador({ max: 5, janelaMs: 10 * 60_000 })

async function enviarPorResend(envio: Envio): Promise<ResultadoEnvio> {
  try {
    const resend = new Resend(envio.chave)
    const { error } = await resend.emails.send({
      from: envio.from,
      to: envio.to,
      subject: envio.subject,
      text: envio.text,
      ...(envio.replyTo ? { replyTo: envio.replyTo } : {}),
    })
    return error ? { ok: false, erro: error.name } : { ok: true }
  } catch {
    return { ok: false, erro: 'excecao' }
  }
}

function ipDe(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'desconhecido'
  )
}

export async function POST(req: Request, ctx: { params: Promise<{ form: string }> }) {
  // Counted on the stream: a chunked request has no content-length to trust.
  const lido = await lerCorpoLimitado(req, MAX_BYTES)
  if (lido.excedeu) {
    return Response.json({ status: 'invalido', campos: ['_corpo'] }, { status: 413 })
  }
  const { form } = await ctx.params
  const r = await processarEnvio({
    formId: form,
    corpo: lido.corpo,
    ip: ipDe(req),
    env: { RESEND_API_KEY: process.env.RESEND_API_KEY, FORMS_CONFIG: process.env.FORMS_CONFIG },
    enviar: enviarPorResend,
    limitador,
    log: (linha) => console.info(linha),
  })
  return Response.json(r.corpo, { status: r.status })
}
