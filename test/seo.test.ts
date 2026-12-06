import { describe, expect, test } from 'bun:test'
import { lerAmbiente } from '../lib/naranja/ambiente'
import {
  cabecalhosDeIndexacao,
  canonicalPara,
  metadataDaPagina,
  monograma,
  robotsPara,
  sitemapPara,
} from '../lib/naranja/seo'

const producao = lerAmbiente({
  NEXT_PUBLIC_SITE_URL: 'https://www.exemplo.com/',
  NEXT_PUBLIC_SITE_ENV: 'production',
})
const staging = lerAmbiente({
  NEXT_PUBLIC_SITE_URL: 'https://staging-exemplo.vercel.app',
  NEXT_PUBLIC_SITE_ENV: 'staging',
})

const rotas = {
  marca: 'Exemplo Imóveis',
  paginas: [
    { rota: '/', titulo: 'Início', descricao: 'Página inicial' },
    { rota: '/sobre', titulo: 'Sobre', descricao: 'Quem somos' },
    { rota: '/privacidade', titulo: 'Privacidade', descricao: 'Política', indexar: false },
  ],
  colecoes: [
    {
      base: '/casos',
      itens: [
        { slug: 'casa-azul', titulo: 'Casa azul' },
        { slug: 'casa-verde', titulo: 'Casa verde' },
      ],
    },
  ],
}

describe('lerAmbiente', () => {
  test('normalizes the base URL and recognizes production', () => {
    expect(producao).toEqual({
      url: 'https://www.exemplo.com',
      ambiente: 'production',
      producao: true,
    })
  })

  test('anything but production is not production', () => {
    for (const valor of ['staging', 'preview', 'Production', '', undefined]) {
      expect(lerAmbiente({ NEXT_PUBLIC_SITE_ENV: valor }).producao).toBe(false)
    }
    expect(lerAmbiente({ NEXT_PUBLIC_SITE_ENV: 'qualquer' }).ambiente).toBe('preview')
  })

  test('falls back to localhost when the URL is missing or invalid', () => {
    expect(lerAmbiente({}).url).toBe('http://localhost:3000')
    expect(lerAmbiente({ NEXT_PUBLIC_SITE_URL: 'não é url' }).url).toBe('http://localhost:3000')
    expect(lerAmbiente({ NEXT_PUBLIC_SITE_URL: 'ftp://x.com' }).url).toBe('http://localhost:3000')
  })
})

describe('robotsPara', () => {
  test('production allows everything and points to the sitemap', () => {
    expect(robotsPara(producao)).toEqual({
      rules: [{ userAgent: '*', allow: '/' }],
      sitemap: 'https://www.exemplo.com/sitemap.xml',
    })
  })

  test('outside production disallows everything and has no sitemap', () => {
    expect(robotsPara(staging)).toEqual({ rules: [{ userAgent: '*', disallow: '/' }] })
  })
})

describe('cabecalhosDeIndexacao', () => {
  test('X-Robots-Tag noindex on every path outside production', () => {
    expect(cabecalhosDeIndexacao(staging)).toEqual([
      { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ])
  })

  test('no header in production', () => {
    expect(cabecalhosDeIndexacao(producao)).toEqual([])
  })
})

describe('sitemapPara', () => {
  test('lists indexable pages and every collection item in production', () => {
    expect(sitemapPara(producao, rotas).map((e) => e.url)).toEqual([
      'https://www.exemplo.com/',
      'https://www.exemplo.com/sobre',
      'https://www.exemplo.com/casos/casa-azul',
      'https://www.exemplo.com/casos/casa-verde',
    ])
  })

  test('is empty outside production', () => {
    expect(sitemapPara(staging, rotas)).toEqual([])
  })
})

describe('canonicalPara', () => {
  test('absolute canonical only in production', () => {
    expect(canonicalPara(producao, '/sobre')).toBe('https://www.exemplo.com/sobre')
    expect(canonicalPara(producao, '/')).toBe('https://www.exemplo.com/')
    expect(canonicalPara(staging, '/sobre')).toBeUndefined()
  })
})

describe('metadataDaPagina', () => {
  test('production: index, canonical, Open Graph', () => {
    const meta = metadataDaPagina(producao, rotas, '/sobre')
    expect(meta.title).toEqual({ absolute: 'Sobre · Exemplo Imóveis' })
    expect(meta.description).toBe('Quem somos')
    expect(meta.alternates).toEqual({ canonical: 'https://www.exemplo.com/sobre' })
    expect(meta.robots).toEqual({ index: true, follow: true })
    expect(meta.openGraph).toMatchObject({
      title: 'Sobre · Exemplo Imóveis',
      siteName: 'Exemplo Imóveis',
    })
  })

  test('preview keeps title, description and OG but noindex and no canonical', () => {
    const meta = metadataDaPagina(staging, rotas, '/sobre')
    expect(meta.title).toEqual({ absolute: 'Sobre · Exemplo Imóveis' })
    expect(meta.description).toBe('Quem somos')
    expect(meta.alternates).toBeUndefined()
    expect(meta.robots).toEqual({ index: false, follow: false })
    expect(meta.openGraph).toMatchObject({ title: 'Sobre · Exemplo Imóveis' })
  })

  test('a page marked indexar: false is noindex even in production', () => {
    expect(metadataDaPagina(producao, rotas, '/privacidade').robots).toEqual({
      index: false,
      follow: true,
    })
  })

  test('the home title is just the brand when the page title is the brand or Início', () => {
    expect(metadataDaPagina(producao, rotas, '/').title).toEqual({ absolute: 'Exemplo Imóveis' })
  })

  test('collection items resolve by base and slug', () => {
    const meta = metadataDaPagina(producao, rotas, '/casos/casa-verde')
    expect(meta.title).toEqual({ absolute: 'Casa verde · Exemplo Imóveis' })
    expect(meta.alternates).toEqual({ canonical: 'https://www.exemplo.com/casos/casa-verde' })
  })

  test('unknown routes fall back to the brand', () => {
    expect(metadataDaPagina(producao, rotas, '/nada').title).toEqual({
      absolute: 'Exemplo Imóveis',
    })
  })
})

describe('monograma', () => {
  test('two initials from the first two words', () => {
    expect(monograma('Exemplo Imóveis')).toBe('EI')
    expect(monograma("O'Kane Realty Group")).toBe('OR')
  })

  test('one word gives one letter; empty gives N', () => {
    expect(monograma('acme')).toBe('A')
    expect(monograma('  ')).toBe('N')
  })
})
