import { describe, expect, test } from 'bun:test'
import {
  chamadasDePageview,
  escolhaDoCookie,
  planoDeTracking,
  valorDoCookie,
} from '../lib/naranja/tracking'

const P = { NEXT_PUBLIC_SITE_ENV: 'production' }

describe('planoDeTracking', () => {
  test('outside production no tracker loads, even with IDs (staging/preview never count)', () => {
    const ids = {
      NEXT_PUBLIC_GTM_ID: 'GTM-ABC123',
      NEXT_PUBLIC_GA4_ID: 'G-XYZ789',
      NEXT_PUBLIC_CONSENT_MODE: 'banner',
    }
    for (const SITE_ENV of ['staging', 'preview', undefined]) {
      expect(planoDeTracking({ ...ids, NEXT_PUBLIC_SITE_ENV: SITE_ENV })).toEqual({
        provedores: { tipo: 'nenhum' },
        consentimento: 'nenhum',
      })
    }
  })

  test('no IDs → no providers', () => {
    expect(planoDeTracking({})).toEqual({ provedores: { tipo: 'nenhum' }, consentimento: 'nenhum' })
  })

  test('GTM wins over GA4 and Pixel', () => {
    const plano = planoDeTracking({
        ...P,
      NEXT_PUBLIC_GTM_ID: 'GTM-ABC123',
      NEXT_PUBLIC_GA4_ID: 'G-XYZ789',
      NEXT_PUBLIC_META_PIXEL_ID: '123456789012345',
    })
    expect(plano.provedores).toEqual({ tipo: 'gtm', gtm: 'GTM-ABC123' })
  })

  test('GA4 and Pixel directly when there is no GTM', () => {
    expect(
      planoDeTracking({
        ...P,
        NEXT_PUBLIC_GA4_ID: 'G-XYZ789',
        NEXT_PUBLIC_META_PIXEL_ID: '123456789012345',
      }).provedores,
    ).toEqual({ tipo: 'direto', ga4: 'G-XYZ789', pixel: '123456789012345' })
    expect(planoDeTracking({ ...P, NEXT_PUBLIC_META_PIXEL_ID: '123456789012345' }).provedores).toEqual({
      tipo: 'direto',
      pixel: '123456789012345',
    })
  })

  test('malformed IDs are ignored (they would be injected into scripts)', () => {
    expect(
      planoDeTracking({
        ...P,
        NEXT_PUBLIC_GTM_ID: 'GTM-1"></script>',
        NEXT_PUBLIC_GA4_ID: 'UA-123',
        NEXT_PUBLIC_META_PIXEL_ID: 'abc',
      }).provedores,
    ).toEqual({ tipo: 'nenhum' })
  })

  test('consent mode defaults to nenhum; banner only when asked', () => {
    const ids = { ...P, NEXT_PUBLIC_GA4_ID: 'G-XYZ789' }
    expect(planoDeTracking(ids).consentimento).toBe('nenhum')
    expect(planoDeTracking({ ...ids, NEXT_PUBLIC_CONSENT_MODE: 'qualquer' }).consentimento).toBe(
      'nenhum',
    )
    expect(planoDeTracking({ ...ids, NEXT_PUBLIC_CONSENT_MODE: 'banner' }).consentimento).toBe(
      'banner',
    )
  })

  test('banner without trackers is pointless: no banner', () => {
    expect(planoDeTracking({ ...P, NEXT_PUBLIC_CONSENT_MODE: 'banner' }).consentimento).toBe('nenhum')
  })
})

describe('chamadasDePageview', () => {
  const url = { caminho: '/sobre?x=1', endereco: 'https://exemplo.com/sobre?x=1', titulo: 'Sobre' }

  test('direct providers: gtag page_view and fbq PageView', () => {
    expect(
      chamadasDePageview({ tipo: 'direto', ga4: 'G-XYZ789', pixel: '123456789012345' }, url),
    ).toEqual([
      {
        alvo: 'gtag',
        args: [
          'event',
          'page_view',
          {
            page_path: '/sobre?x=1',
            page_location: 'https://exemplo.com/sobre?x=1',
            page_title: 'Sobre',
            send_to: 'G-XYZ789',
          },
        ],
      },
      { alvo: 'fbq', args: ['track', 'PageView'] },
    ])
  })

  test('GTM: one dataLayer event', () => {
    expect(chamadasDePageview({ tipo: 'gtm', gtm: 'GTM-ABC123' }, url)).toEqual([
      {
        alvo: 'dataLayer',
        valor: {
          event: 'page_view',
          page_path: '/sobre?x=1',
          page_location: 'https://exemplo.com/sobre?x=1',
          page_title: 'Sobre',
        },
      },
    ])
  })

  test('no providers: nothing', () => {
    expect(chamadasDePageview({ tipo: 'nenhum' }, url)).toEqual([])
  })
})

describe('consent cookie', () => {
  test('round trip of the versioned value', () => {
    expect(valorDoCookie(1, 'aceito')).toBe('v1.aceito')
    expect(escolhaDoCookie('a=b; nw_consentimento=v1.aceito; c=d', 1)).toBe('aceito')
    expect(escolhaDoCookie('nw_consentimento=v1.recusado', 1)).toBe('recusado')
  })

  test('another version, garbage or no cookie → no choice', () => {
    expect(escolhaDoCookie('nw_consentimento=v0.aceito', 1)).toBeNull()
    expect(escolhaDoCookie('nw_consentimento=v1.talvez', 1)).toBeNull()
    expect(escolhaDoCookie('', 1)).toBeNull()
  })
})
