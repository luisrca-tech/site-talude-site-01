import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { HashRedirect } from '@/components/naranja/HashRedirect'
import Header from '@/components/site/layout/header'
import { Tracking } from '@/components/naranja/Tracking'
import { TrackingNoscript } from '@/components/naranja/TrackingNoscript'
import { envPublico } from '@/lib/naranja/env'
import { ambiente, metadataPara } from '@/lib/naranja/metadata'
import { planoDeTracking } from '@/lib/naranja/tracking'
import { site } from '@/lib/site/config'
import hashes from '@/lib/site/hashes.json'
import './globals.css'
import '@/lib/site/transicao.css'

const plano = planoDeTracking(envPublico())

export const metadata: Metadata = {
  ...metadataPara('/'),
  metadataBase: new URL(ambiente.url),
  title: { default: site.marca, template: `%s · ${site.marca}` },
  applicationName: site.marca,
  twitter: { card: 'summary_large_image' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={site.idioma}>
      <body>
        <TrackingNoscript plano={plano} />
        <a href="#conteudo" className="nw-pular">
          Pular para o conteúdo
        </a>
        <Header />
        <div id="conteudo">{children}</div>
        <HashRedirect mapa={hashes} />
        <Tracking plano={plano} textos={site.consentimento} />
      </body>
    </html>
  )
}
