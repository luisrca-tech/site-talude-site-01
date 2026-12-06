/** Next route for PageRunway: explicit `proxima`, else the following route in `ordem` (loop optional). */
export function proximaRota(opcoes: {
  ordem?: string[]
  atual: string
  proxima?: string
  loop?: boolean
}): string | null {
  if (opcoes.proxima) return opcoes.proxima
  const ordem = opcoes.ordem ?? []
  const limpa = (r: string) => r.replace(/\/+$/, '') || '/'
  const i = ordem.map(limpa).indexOf(limpa(opcoes.atual))
  if (i < 0) return null
  if (i + 1 < ordem.length) return ordem[i + 1] ?? null
  return opcoes.loop && ordem.length > 1 ? (ordem[0] ?? null) : null
}
