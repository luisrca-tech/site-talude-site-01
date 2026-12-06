/**
 * Site environment from the shared env contract (T9 envcontract): NEXT_PUBLIC_SITE_URL and
 * NEXT_PUBLIC_SITE_ENV. Anything but exactly 'production' is treated as not production.
 * Pure: callers pass the env object (see `env.ts` for the literal reads Next.js inlines).
 */
export type Env = Record<string, string | undefined>

export type NomeAmbiente = 'production' | 'staging' | 'preview'

export type AmbienteSite = {
  /** Absolute origin without trailing slash. */
  url: string
  ambiente: NomeAmbiente
  producao: boolean
}

const URL_PADRAO = 'http://localhost:3000'

function origem(valor: string | undefined): string {
  if (!valor) return URL_PADRAO
  try {
    const url = new URL(valor.trim())
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return URL_PADRAO
    return `${url.origin}${url.pathname}`.replace(/\/+$/, '')
  } catch {
    return URL_PADRAO
  }
}

export function lerAmbiente(env: Env): AmbienteSite {
  const bruto = env.NEXT_PUBLIC_SITE_ENV
  const ambiente: NomeAmbiente = bruto === 'production' || bruto === 'staging' ? bruto : 'preview'
  return { url: origem(env.NEXT_PUBLIC_SITE_URL), ambiente, producao: ambiente === 'production' }
}
