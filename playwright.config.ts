/**
 * e2e of the site-base (front G runs it): one production build per environment/consent mode,
 * side by side (NW_DIST_DIR), because NEXT_PUBLIC_* values are fixed at build time.
 * Trackers are always intercepted and stubbed (e2e/rastreadores.ts): nothing reaches Google/Meta.
 * E2E_ALVOS=preview,direto limits which apps are built and tested (default: all).
 */
import { defineConfig, devices } from '@playwright/test'

type Alvo = { nome: string; porta: number; env: Record<string, string>; testes: string[] }

const producao = (porta: number) => ({
  NEXT_PUBLIC_SITE_ENV: 'production',
  NEXT_PUBLIC_SITE_URL: `http://localhost:${porta}`,
})

const ALVOS: Alvo[] = [
  {
    nome: 'preview',
    porta: 3301,
    env: { NEXT_PUBLIC_SITE_ENV: 'preview', NEXT_PUBLIC_SITE_URL: 'http://localhost:3301' },
    testes: [
      'padroes.e2e.ts',
      'menu-mobile.e2e.ts',
      'seo-preview.e2e.ts',
      'tracking-sem-ids.e2e.ts',
      'formularios.e2e.ts',
    ],
  },
  {
    // Tracking IDs leaked into staging: still no tracker (only production loads them).
    nome: 'staging',
    porta: 3305,
    env: {
      NEXT_PUBLIC_SITE_ENV: 'staging',
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3305',
      NEXT_PUBLIC_GTM_ID: 'GTM-TESTE12',
      NEXT_PUBLIC_GA4_ID: 'G-TESTE1234',
      NEXT_PUBLIC_META_PIXEL_ID: '1234567890',
      NEXT_PUBLIC_CONSENT_MODE: 'banner',
    },
    testes: ['tracking-sem-ids.e2e.ts'],
  },
  {
    nome: 'direto',
    porta: 3302,
    env: {
      ...producao(3302),
      NEXT_PUBLIC_GA4_ID: 'G-TESTE1234',
      NEXT_PUBLIC_META_PIXEL_ID: '1234567890',
      NEXT_PUBLIC_CONSENT_MODE: 'nenhum',
    },
    testes: ['seo-producao.e2e.ts', 'tracking-direto.e2e.ts'],
  },
  {
    nome: 'banner',
    porta: 3303,
    env: {
      ...producao(3303),
      NEXT_PUBLIC_GA4_ID: 'G-TESTE1234',
      NEXT_PUBLIC_META_PIXEL_ID: '1234567890',
      NEXT_PUBLIC_CONSENT_MODE: 'banner',
    },
    testes: ['tracking-banner.e2e.ts'],
  },
  {
    nome: 'gtm',
    porta: 3304,
    env: {
      ...producao(3304),
      NEXT_PUBLIC_GTM_ID: 'GTM-TESTE12',
      NEXT_PUBLIC_GA4_ID: 'G-TESTE1234',
      NEXT_PUBLIC_META_PIXEL_ID: '1234567890',
    },
    testes: ['tracking-gtm.e2e.ts'],
  },
]

const filtro = process.env.E2E_ALVOS?.split(',').filter(Boolean)
const alvos = filtro ? ALVOS.filter((a) => filtro.includes(a.nome)) : ALVOS

export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.e2e\.ts$/,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  projects: alvos.map((a) => ({
    name: a.nome,
    testMatch: a.testes,
    use: { baseURL: `http://localhost:${a.porta}` },
  })),
  webServer: alvos.map((a) => ({
    command: `pnpm exec next build && pnpm exec next start --port ${a.porta}`,
    url: `http://localhost:${a.porta}/robots.txt`,
    timeout: 600_000,
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'pipe',
    env: {
      ...a.env,
      NW_PADROES: '1',
      NW_DIST_DIR: `.next-e2e/${a.nome}`,
      NEXT_TELEMETRY_DISABLED: '1',
      RESEND_API_KEY: '',
      FORMS_CONFIG: '',
    },
  })),
})
