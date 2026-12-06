/**
 * Social links fed by lib/site/sociais.json (filled by PORT from `configuracao.sociais`).
 * A network without a valid https link is not rendered (never `href="#"`).
 */
import type { ReactNode } from 'react'
import sociaisPadrao from '@/lib/site/sociais.json'

export type Sociais = Partial<Record<Rede, string>>
type Rede = 'facebook' | 'instagram' | 'linkedin' | 'x' | 'youtube'

const ICONES: Record<Rede, { nome: string; caminho: ReactNode }> = {
  facebook: {
    nome: 'Facebook',
    caminho: <path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H7v4h2v9h4v-9h3l1-4h-4V9c0-.6.4-1 1-1z" />,
  },
  instagram: {
    nome: 'Instagram',
    caminho: (
      <>
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.5" cy="6.5" r="1.2" />
      </>
    ),
  },
  linkedin: {
    nome: 'LinkedIn',
    caminho: (
      <path d="M4 9h4v12H4zM6 3a2 2 0 110 4 2 2 0 010-4zM10 9h4v2c.6-1.1 2-2.2 4-2.2 4 0 4.5 2.6 4.5 6V21h-4v-5.3c0-1.3 0-3-1.8-3S14 14 14 15.6V21h-4z" />
    ),
  },
  x: {
    nome: 'X',
    caminho: (
      <path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" />
    ),
  },
  youtube: {
    nome: 'YouTube',
    caminho: (
      <path d="M23 7.2a3 3 0 00-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 001 7.2 31 31 0 00.5 12a31 31 0 00.5 4.8 3 3 0 002.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 002.1-2.1 31 31 0 00.5-4.8 31 31 0 00-.5-4.8zM9.6 15V9l5.8 3z" />
    ),
  },
}

const ORDEM: Rede[] = ['instagram', 'facebook', 'linkedin', 'x', 'youtube']

export function linkSocialValido(url: string | undefined): url is string {
  if (!url) return false
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

export function SocialLinks({
  sociais = sociaisPadrao as Sociais,
  className,
}: {
  sociais?: Sociais
  className?: string
}) {
  const redes = ORDEM.filter((r) => linkSocialValido(sociais[r]))
  if (redes.length === 0) return null
  return (
    <ul className={['nw-sociais', className].filter(Boolean).join(' ')} data-social-links="">
      {redes.map((r) => (
        <li key={r}>
          <a href={sociais[r]} target="_blank" rel="noopener noreferrer" data-rede={r}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              {ICONES[r].caminho}
            </svg>
            <span className="sr-only">{ICONES[r].nome}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
