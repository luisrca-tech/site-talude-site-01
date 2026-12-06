/**
 * SEO by environment (ADR-026). Production: index, canonical and sitemap. Anything else: noindex
 * (meta + X-Robots-Tag), robots.txt Disallow: /, no sitemap, no canonical. Title, description,
 * icons and Open Graph render in every environment.
 * Shapes match Next.js `MetadataRoute.Robots`, `MetadataRoute.Sitemap` and `Metadata`, kept
 * structural so these functions stay free of framework imports (bun tests run without `next`).
 */
import type { AmbienteSite } from './ambiente'

export type Pagina = { rota: string; titulo: string; descricao?: string; indexar?: boolean }
export type ItemColecao = { slug: string; titulo: string; descricao?: string }
export type Colecao = { base: string; itens: ItemColecao[] }
export type RotasSite = {
  marca: string
  descricao?: string
  paginas: Pagina[]
  colecoes: Colecao[]
}

export type Robots = {
  rules: Array<{ userAgent: string; allow?: string; disallow?: string }>
  sitemap?: string
}

export function robotsPara(amb: AmbienteSite): Robots {
  if (!amb.producao) return { rules: [{ userAgent: '*', disallow: '/' }] }
  return { rules: [{ userAgent: '*', allow: '/' }], sitemap: `${amb.url}/sitemap.xml` }
}

export type CabecalhoRota = { source: string; headers: Array<{ key: string; value: string }> }

/** For `next.config.ts` `headers()`. */
export function cabecalhosDeIndexacao(amb: AmbienteSite): CabecalhoRota[] {
  if (amb.producao) return []
  return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
}

function normalizarRota(rota: string): string {
  const limpa = rota.split(/[?#]/)[0] ?? '/'
  const semBarra = limpa.replace(/\/+$/, '')
  return semBarra === '' ? '/' : semBarra.startsWith('/') ? semBarra : `/${semBarra}`
}

function absoluta(amb: AmbienteSite, rota: string): string {
  const r = normalizarRota(rota)
  return r === '/' ? `${amb.url}/` : `${amb.url}${r}`
}

export function canonicalPara(amb: AmbienteSite, rota: string): string | undefined {
  return amb.producao ? absoluta(amb, rota) : undefined
}

export function sitemapPara(amb: AmbienteSite, rotas: RotasSite): Array<{ url: string }> {
  if (!amb.producao) return []
  const paginas = rotas.paginas.filter((p) => p.indexar !== false).map((p) => p.rota)
  const itens = rotas.colecoes.flatMap((c) =>
    c.itens.map((i) => `${normalizarRota(c.base)}/${encodeURIComponent(i.slug)}`),
  )
  return [...paginas, ...itens].map((rota) => ({ url: absoluta(amb, rota) }))
}

type Resolvida = { titulo: string; descricao?: string; indexar: boolean }

function resolver(rotas: RotasSite, rota: string): Resolvida | null {
  const alvo = normalizarRota(rota)
  const pagina = rotas.paginas.find((p) => normalizarRota(p.rota) === alvo)
  if (pagina) {
    return { titulo: pagina.titulo, descricao: pagina.descricao, indexar: pagina.indexar !== false }
  }
  for (const c of rotas.colecoes) {
    const base = normalizarRota(c.base)
    if (!alvo.startsWith(`${base}/`)) continue
    const slug = decodeURIComponent(alvo.slice(base.length + 1))
    const item = c.itens.find((i) => i.slug === slug)
    if (item) return { titulo: item.titulo, descricao: item.descricao, indexar: true }
  }
  return null
}

/** "Título · Marca"; the home (or a page titled as the brand) is just the brand. */
export function tituloDaPagina(rotas: RotasSite, rota: string): string {
  const r = resolver(rotas, rota)
  if (!r || normalizarRota(rota) === '/' || r.titulo === rotas.marca) return rotas.marca
  return `${r.titulo} · ${rotas.marca}`
}

export type MetadataPagina = {
  title: { absolute: string }
  description?: string
  alternates?: { canonical: string }
  robots: { index: boolean; follow: boolean }
  openGraph: {
    title: string
    description?: string
    siteName: string
    type: 'website'
    url?: string
  }
}

export function metadataDaPagina(
  amb: AmbienteSite,
  rotas: RotasSite,
  rota: string,
): MetadataPagina {
  const r = resolver(rotas, rota)
  const titulo = tituloDaPagina(rotas, rota)
  const descricao = r?.descricao ?? rotas.descricao
  const canonical = canonicalPara(amb, rota)
  const robots = amb.producao
    ? { index: r?.indexar ?? true, follow: true }
    : { index: false, follow: false }
  return {
    title: { absolute: titulo },
    ...(descricao ? { description: descricao } : {}),
    ...(canonical ? { alternates: { canonical } } : {}),
    robots,
    openGraph: {
      title: titulo,
      ...(descricao ? { description: descricao } : {}),
      siteName: rotas.marca,
      type: 'website',
      ...(canonical ? { url: canonical } : {}),
    },
  }
}

/** Brand initials for the generated icon when the site has no logo. */
export function monograma(marca: string): string {
  const palavras = marca
    .split(/\s+/)
    .map((p) => p.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean)
  const letras = palavras
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase('pt-BR') ?? '')
    .join('')
  return letras || 'N'
}
