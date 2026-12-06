/** Legacy `#slug` → route. Keys with or without `#`, case-insensitive; only same-site paths. */
export function destinoDoHash(mapa: Record<string, string>, hash: string): string | null {
  const chave = hash.replace(/^#/, '').toLowerCase()
  if (!chave) return null
  for (const [k, destino] of Object.entries(mapa)) {
    if (k.replace(/^#/, '').toLowerCase() !== chave) continue
    return destino.startsWith('/') && !destino.startsWith('//') ? destino : null
  }
  return null
}
