import type { NextConfig } from 'next'
import { lerAmbiente } from './lib/naranja/ambiente'
import { cabecalhosDeIndexacao } from './lib/naranja/seo'

const ambiente = lerAmbiente({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SITE_ENV: process.env.NEXT_PUBLIC_SITE_ENV,
})

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // e2e builds one app per environment/consent mode side by side (playwright.config.ts).
  distDir: process.env.NW_DIST_DIR || '.next',
  // Outside production every response carries X-Robots-Tag: noindex (ADR-026).
  async headers() {
    return cabecalhosDeIndexacao(ambiente)
  },
}

export default nextConfig
