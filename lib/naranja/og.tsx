/**
 * Generated icons and Open Graph images. Every page gets its own 1200×630 image:
 * `app/<rota>/opengraph-image.tsx` exports `default ogDaRota('/<rota>')` plus `size`/`contentType`.
 * With `site.og` (the share image the pipeline chose, already cut to 1200×630 under public/) the
 * picture fills the frame and the title and brand sit over a dark gradient at the bottom, white,
 * so they read on any photo. Without it (last resort): title + brand on the brand colors, with the
 * logo when `site.logo` exists, else the brand monogram.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { site } from '@/lib/site/config'
import { monograma, tituloDaPagina } from './seo'

export const TAMANHO_OG = { width: 1200, height: 630 }

const TIPOS: Record<string, string> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
}

/** A file under public/ as a data URI (the image renderer reads no URLs), or null. */
async function dataUriPublica(caminho: string | null): Promise<string | null> {
  if (!caminho) return null
  try {
    const bytes = await readFile(join(process.cwd(), 'public', caminho.replace(/^\/+/, '')))
    const tipo = TIPOS[caminho.split('.').pop()?.toLowerCase() ?? ''] ?? 'image/png'
    return `data:${tipo};base64,${bytes.toString('base64')}`
  } catch {
    return null
  }
}

const logoDataUri = () => dataUriPublica(site.logo)

function Marca({ tamanho, logo }: { tamanho: number; logo: string | null }) {
  if (logo) {
    return (
      <img src={logo} width={tamanho} height={tamanho} alt="" style={{ objectFit: 'contain' }} />
    )
  }
  return (
    <div
      style={{
        width: tamanho,
        height: tamanho,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: site.cores.destaque,
        color: site.cores.fundo,
        borderRadius: tamanho * 0.22,
        fontSize: tamanho * 0.46,
        fontWeight: 700,
        letterSpacing: -tamanho * 0.02,
      }}
    >
      {monograma(site.marca)}
    </div>
  )
}

function OgComImagem({
  fundo,
  logo,
  titulo,
  mostrarTitulo,
}: {
  fundo: string
  logo: string | null
  titulo: string
  mostrarTitulo: boolean
}) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative' }}>
      <img
        src={fundo}
        width={TAMANHO_OG.width}
        height={TAMANHO_OG.height}
        alt=""
        style={{ position: 'absolute', inset: 0, objectFit: 'cover' }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '62%',
          display: 'flex',
          backgroundImage:
            'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.82) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 64,
          right: 64,
          bottom: 56,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          color: '#ffffff',
          textShadow: '0 2px 12px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ fontSize: mostrarTitulo ? 64 : 76, fontWeight: 700, lineHeight: 1.05 }}>
          {mostrarTitulo ? titulo : site.marca}
        </div>
        {mostrarTitulo || logo ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 30 }}>
            {logo ? <Marca tamanho={44} logo={logo} /> : null}
            {mostrarTitulo ? <span style={{ opacity: 0.9 }}>{site.marca}</span> : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export async function imagemOg(
  titulo: string,
  { fundo = site.og }: { fundo?: string | null } = {},
): Promise<ImageResponse> {
  const logo = await logoDataUri()
  const mostrarTitulo = titulo !== site.marca
  const imagem = await dataUriPublica(fundo ?? null)
  if (imagem) {
    return new ImageResponse(
      <OgComImagem
        fundo={imagem}
        logo={logo}
        titulo={titulo.replace(` · ${site.marca}`, '')}
        mostrarTitulo={mostrarTitulo}
      />,
      TAMANHO_OG,
    )
  }
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background: site.cores.fundo,
        color: site.cores.texto,
      }}
    >
      <Marca tamanho={96} logo={logo} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ fontSize: mostrarTitulo ? 72 : 88, fontWeight: 700, lineHeight: 1.05 }}>
          {mostrarTitulo ? titulo.replace(` · ${site.marca}`, '') : site.marca}
        </div>
        {mostrarTitulo ? (
          <div style={{ fontSize: 36, color: site.cores.destaque }}>{site.marca}</div>
        ) : null}
      </div>
    </div>,
    TAMANHO_OG,
  )
}

/** Default export factory for a page's opengraph-image.tsx. */
export function ogDaRota(rota: string) {
  return async function Image() {
    return imagemOg(tituloDaPagina(site, rota))
  }
}

export async function icone(tamanho: number): Promise<ImageResponse> {
  const logo = await logoDataUri()
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: 'transparent' }}>
      <Marca tamanho={tamanho} logo={logo} />
    </div>,
    { width: tamanho, height: tamanho },
  )
}
