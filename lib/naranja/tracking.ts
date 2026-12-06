/**
 * Tracking decision (ADR-026), production only (NEXT_PUBLIC_SITE_ENV=production): staging and
 * previews never load a tracker. NEXT_PUBLIC_GTM_ID wins: only GTM loads. Otherwise GA4 and the
 * Meta Pixel load directly when their IDs exist (Instagram ads use the Meta Pixel). No IDs, no
 * tracker script. NEXT_PUBLIC_CONSENT_MODE: 'nenhum' (default) loads at once with no banner;
 * 'banner' keeps Consent Mode v2 with default denied until the visitor accepts.
 */
import { type Env, lerAmbiente } from './ambiente'

export type Provedores =
  | { tipo: 'nenhum' }
  | { tipo: 'gtm'; gtm: string }
  | { tipo: 'direto'; ga4?: string; pixel?: string }

export type ModoConsentimento = 'nenhum' | 'banner'

export type PlanoTracking = { provedores: Provedores; consentimento: ModoConsentimento }

const FORMATOS = {
  gtm: /^GTM-[A-Z0-9]{4,12}$/,
  ga4: /^G-[A-Z0-9]{4,16}$/,
  pixel: /^\d{6,20}$/,
}

function id(valor: string | undefined, formato: RegExp): string | undefined {
  const v = valor?.trim()
  return v && formato.test(v) ? v : undefined
}

export function planoDeTracking(env: Env): PlanoTracking {
  // Tracking IDs only count in production: staging and previews never load a tracker, even
  // when an ID leaks into their scope.
  if (!lerAmbiente(env).producao) {
    return { provedores: { tipo: 'nenhum' }, consentimento: 'nenhum' }
  }
  const gtm = id(env.NEXT_PUBLIC_GTM_ID, FORMATOS.gtm)
  const ga4 = id(env.NEXT_PUBLIC_GA4_ID, FORMATOS.ga4)
  const pixel = id(env.NEXT_PUBLIC_META_PIXEL_ID, FORMATOS.pixel)
  const provedores: Provedores = gtm
    ? { tipo: 'gtm', gtm }
    : ga4 || pixel
      ? { tipo: 'direto', ...(ga4 ? { ga4 } : {}), ...(pixel ? { pixel } : {}) }
      : { tipo: 'nenhum' }
  const consentimento: ModoConsentimento =
    provedores.tipo !== 'nenhum' && env.NEXT_PUBLIC_CONSENT_MODE === 'banner' ? 'banner' : 'nenhum'
  return { provedores, consentimento }
}

export type Pageview = { caminho: string; endereco: string; titulo: string }

export type Chamada =
  | { alvo: 'gtag'; args: unknown[] }
  | { alvo: 'fbq'; args: unknown[] }
  | { alvo: 'dataLayer'; valor: Record<string, unknown> }

/** Calls for one pageview (initial load and every client route change). */
export function chamadasDePageview(provedores: Provedores, pv: Pageview): Chamada[] {
  const campos = { page_path: pv.caminho, page_location: pv.endereco, page_title: pv.titulo }
  if (provedores.tipo === 'gtm')
    return [{ alvo: 'dataLayer', valor: { event: 'page_view', ...campos } }]
  if (provedores.tipo === 'nenhum') return []
  const chamadas: Chamada[] = []
  if (provedores.ga4) {
    chamadas.push({
      alvo: 'gtag',
      args: ['event', 'page_view', { ...campos, send_to: provedores.ga4 }],
    })
  }
  if (provedores.pixel) chamadas.push({ alvo: 'fbq', args: ['track', 'PageView'] })
  return chamadas
}

/** Consent Mode v2 signals. */
export const CONSENTIMENTO_NEGADO = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
} as const
export const CONSENTIMENTO_CONCEDIDO = {
  ad_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'granted',
  analytics_storage: 'granted',
} as const

export type Escolha = 'aceito' | 'recusado'

export const COOKIE_CONSENTIMENTO = 'nw_consentimento'
export const VERSAO_CONSENTIMENTO = 1
export const DIAS_CONSENTIMENTO = 180

export function valorDoCookie(versao: number, escolha: Escolha): string {
  return `v${versao}.${escolha}`
}

export function escolhaDoCookie(cookies: string, versao: number): Escolha | null {
  for (const parte of cookies.split(/;\s*/)) {
    const [nome, ...resto] = parte.split('=')
    if (nome !== COOKIE_CONSENTIMENTO) continue
    const [v, escolha] = decodeURIComponent(resto.join('=')).split('.')
    if (v !== `v${versao}`) return null
    return escolha === 'aceito' || escolha === 'recusado' ? escolha : null
  }
  return null
}
