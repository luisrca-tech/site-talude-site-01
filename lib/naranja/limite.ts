/** Fixed-window rate limit per key (in memory, per server instance: best effort against bursts). */
export type Limitador = { permitir(chave: string): boolean }

export function criarLimitador(opcoes: {
  max: number
  janelaMs: number
  agora?: () => number
}): Limitador {
  const agora = opcoes.agora ?? Date.now
  const janelas = new Map<string, { inicio: number; total: number }>()
  return {
    permitir(chave) {
      const t = agora()
      if (janelas.size > 10_000) {
        for (const [k, j] of janelas) if (t - j.inicio > opcoes.janelaMs) janelas.delete(k)
      }
      const j = janelas.get(chave)
      if (!j || t - j.inicio > opcoes.janelaMs) {
        janelas.set(chave, { inicio: t, total: 1 })
        return true
      }
      j.total += 1
      return j.total <= opcoes.max
    },
  }
}
