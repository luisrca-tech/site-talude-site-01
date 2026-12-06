import type { PlanoTracking } from '@/lib/naranja/tracking'

/** GTM <noscript> iframe at the top of <body>: only with GTM and consent 'nenhum'. */
export function TrackingNoscript({ plano }: { plano: PlanoTracking }) {
  if (plano.provedores.tipo !== 'gtm' || plano.consentimento !== 'nenhum') return null
  return (
    <noscript>
      <iframe
        title="Google Tag Manager"
        src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(plano.provedores.gtm)}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
      />
    </noscript>
  )
}
