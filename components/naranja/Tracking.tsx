'use client'

/**
 * Tracking runtime (ADR-026). Gets the plan computed on the server (`planoDeTracking`):
 * - no provider: renders nothing and loads nothing;
 * - consent 'nenhum': loads GTM, or GA4/Meta Pixel, at once; no banner, no "Cookie settings";
 * - consent 'banner': Consent Mode v2 default denied before anything; scripts load only after
 *   Accept (first-party versioned cookie); Decline after Accept revokes (consent update denied,
 *   ga-disable, fbq consent revoke).
 * Pageview on every client route change: GA4 `page_view` (config with send_page_view false) and
 * Pixel `PageView`; with GTM a `page_view` dataLayer event on each change after the first load
 * (the GTM container's own page trigger covers the first one).
 */
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  CONSENTIMENTO_CONCEDIDO,
  CONSENTIMENTO_NEGADO,
  COOKIE_CONSENTIMENTO,
  chamadasDePageview,
  DIAS_CONSENTIMENTO,
  type Escolha,
  escolhaDoCookie,
  type PlanoTracking,
  type Provedores,
  VERSAO_CONSENTIMENTO,
  valorDoCookie,
} from '@/lib/naranja/tracking'

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void
  queue: unknown[]
  push: Fbq
  loaded: boolean
  version: string
}

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
    fbq?: Fbq
    _fbq?: Fbq
  }
}

export type TextosConsentimento = {
  texto: string
  aceitar: string
  recusar: string
  privacidade?: { rotulo: string; href: string }
}

const EVENTO_ABRIR = 'nw:abrir-consentimento'

function script(src: string) {
  if (document.querySelector(`script[src="${src}"]`)) return
  const s = document.createElement('script')
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

function iniciar(plano: PlanoTracking) {
  if (window.gtag) return
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // biome-ignore lint/complexity/noArguments: gtag requires the arguments object
    window.dataLayer?.push(arguments)
  }
  if (plano.consentimento === 'banner') window.gtag('consent', 'default', CONSENTIMENTO_NEGADO)
}

function carregar(provedores: Provedores, banner: boolean) {
  const gtag = window.gtag
  if (!gtag) return
  if (banner) gtag('consent', 'update', CONSENTIMENTO_CONCEDIDO)
  if (provedores.tipo === 'gtm') {
    const src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(provedores.gtm)}`
    if (!document.querySelector(`script[src="${src}"]`)) {
      window.dataLayer?.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
      script(src)
    }
    return
  }
  if (provedores.tipo !== 'direto') return
  if (provedores.ga4) {
    const chave = `ga-disable-${provedores.ga4}` as const
    ;(window as unknown as Record<string, boolean>)[chave] = false
    if (!document.querySelector('script[src*="gtag/js"]')) {
      gtag('js', new Date())
      gtag('config', provedores.ga4, { send_page_view: false })
      script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(provedores.ga4)}`)
    }
  }
  if (provedores.pixel) {
    if (!window.fbq) {
      const n = function fbq(...args: unknown[]) {
        if (n.callMethod) n.callMethod(...args)
        else n.queue.push(args)
      } as Fbq
      n.push = n
      n.loaded = true
      n.version = '2.0'
      n.queue = []
      window.fbq = n
      window._fbq = n
      script('https://connect.facebook.net/en_US/fbevents.js')
      if (banner) n('consent', 'grant')
      n('init', provedores.pixel)
    } else if (banner) {
      window.fbq('consent', 'grant')
    }
  }
}

function revogar(provedores: Provedores) {
  window.gtag?.('consent', 'update', CONSENTIMENTO_NEGADO)
  if (provedores.tipo === 'direto' && provedores.ga4) {
    ;(window as unknown as Record<string, boolean>)[`ga-disable-${provedores.ga4}`] = true
  }
  window.fbq?.('consent', 'revoke')
}

function gravar(escolha: Escolha) {
  const seguro = window.location.protocol === 'https:' ? '; Secure' : ''
  // biome-ignore lint/suspicious/noDocumentCookie: first-party consent cookie, no Cookie Store API in Safari
  document.cookie = `${COOKIE_CONSENTIMENTO}=${valorDoCookie(VERSAO_CONSENTIMENTO, escolha)}; Max-Age=${
    DIAS_CONSENTIMENTO * 86400
  }; Path=/; SameSite=Lax${seguro}`
}

export function Tracking({ plano, textos }: { plano: PlanoTracking; textos: TextosConsentimento }) {
  const caminho = usePathname()
  const banner = plano.consentimento === 'banner'
  const nenhum = plano.provedores.tipo === 'nenhum'
  const [escolha, setEscolha] = useState<Escolha | null | 'lendo'>('lendo')
  const [bannerAberto, setBannerAberto] = useState(false)
  const carregado = useRef(false)
  const primeiraVista = useRef(true)

  useEffect(() => {
    if (nenhum) return
    iniciar(plano)
    const atual = banner ? escolhaDoCookie(document.cookie, VERSAO_CONSENTIMENTO) : null
    setEscolha(atual)
    setBannerAberto(banner && atual === null)
    const abrir = () => setBannerAberto(true)
    window.addEventListener(EVENTO_ABRIR, abrir)
    return () => window.removeEventListener(EVENTO_ABRIR, abrir)
  }, [nenhum, banner, plano])

  const liberado = !nenhum && (!banner || escolha === 'aceito')

  useEffect(() => {
    if (!liberado) return
    if (!carregado.current) {
      carregar(plano.provedores, banner)
      carregado.current = true
    }
  }, [liberado, plano.provedores, banner])

  useEffect(() => {
    if (!liberado || !caminho) return
    const primeira = primeiraVista.current
    primeiraVista.current = false
    if (plano.provedores.tipo === 'gtm' && primeira) return
    const pv = {
      caminho: `${window.location.pathname}${window.location.search}`,
      endereco: window.location.href,
      titulo: document.title,
    }
    for (const c of chamadasDePageview(plano.provedores, pv)) {
      if (c.alvo === 'gtag') window.gtag?.(...c.args)
      else if (c.alvo === 'fbq') window.fbq?.(...c.args)
      else window.dataLayer?.push(c.valor)
    }
  }, [caminho, liberado, plano.provedores])

  if (!banner || !bannerAberto) return null

  const decidir = (nova: Escolha) => {
    gravar(nova)
    if (nova === 'recusado' && carregado.current) revogar(plano.provedores)
    if (nova === 'aceito' && carregado.current) carregar(plano.provedores, true)
    setEscolha(nova)
    setBannerAberto(false)
  }

  return (
    <section
      className="nw-consentimento"
      aria-label="Consentimento de cookies"
      data-consent-banner=""
    >
      <p>
        {textos.texto}{' '}
        {textos.privacidade ? (
          <a href={textos.privacidade.href}>{textos.privacidade.rotulo}</a>
        ) : null}
      </p>
      <div className="nw-consentimento__acoes">
        <button type="button" data-consent="aceitar" onClick={() => decidir('aceito')}>
          {textos.aceitar}
        </button>
        <button type="button" data-consent="recusar" onClick={() => decidir('recusado')}>
          {textos.recusar}
        </button>
      </div>
    </section>
  )
}

/** "Cookie settings" link: only in banner mode (render it in the footer). */
export function ConfiguracoesDeCookies({
  plano,
  rotulo = 'Configurações de cookies',
}: {
  plano: PlanoTracking
  rotulo?: string
}) {
  if (plano.consentimento !== 'banner') return null
  return (
    <button
      type="button"
      className="nw-link-botao"
      data-consent-open=""
      onClick={() => window.dispatchEvent(new Event(EVENTO_ABRIR))}
    >
      {rotulo}
    </button>
  )
}
