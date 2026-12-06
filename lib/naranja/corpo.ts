/**
 * Body of a form request read with a byte cap (ADR-026): `content-length` is only a hint (a
 * chunked request has none), so the stream itself is counted and the read stops past `max`.
 * JSON and url-encoded/multipart forms are parsed; anything else (or a broken body) is null.
 */
export type CorpoLido = { excedeu: true } | { excedeu: false; corpo: unknown }

export async function lerCorpoLimitado(req: Request, max: number): Promise<CorpoLido> {
  if (Number(req.headers.get('content-length') ?? 0) > max) return { excedeu: true }
  const partes: Uint8Array[] = []
  let total = 0
  if (req.body) {
    const leitor = req.body.getReader()
    for (;;) {
      const { value, done } = await leitor.read()
      if (done) break
      total += value.byteLength
      if (total > max) {
        await leitor.cancel().catch(() => {})
        return { excedeu: true }
      }
      partes.push(value)
    }
  }
  const bytes = new Uint8Array(total)
  let pos = 0
  for (const p of partes) {
    bytes.set(p, pos)
    pos += p.byteLength
  }
  const tipo = req.headers.get('content-type') ?? ''
  try {
    if (tipo.includes('application/json')) {
      return { excedeu: false, corpo: JSON.parse(new TextDecoder().decode(bytes)) }
    }
    if (tipo.includes('form')) {
      // The capped bytes go through the platform's form parser.
      const copia = new Request(req.url, { method: 'POST', headers: { 'content-type': tipo }, body: bytes })
      const dados: Record<string, string> = {}
      for (const [k, v] of await copia.formData()) if (typeof v === 'string') dados[k] = v
      return { excedeu: false, corpo: dados }
    }
  } catch {
    return { excedeu: false, corpo: null }
  }
  return { excedeu: false, corpo: null }
}
