'use client'

/**
 * PageRunway — pattern `page-runway`.
 * Activation: a Mapa do site transition with trigger `fim_da_pagina` (end-of-page progress that
 * opens the next page). Put <PageRunway ordem={[...]} /> (or `proxima`) at the end of the page.
 * Scrolling through the runway fills the progress; at the end it navigates with router.push.
 * `loop` goes from the last route back to the first. With prefers-reduced-motion there is no
 * automatic navigation: the runway is a plain link. The link is always there for keyboard users.
 */
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { proximaRota } from '@/lib/naranja/runway'
import { useMenosMovimento } from './movimento'

export function PageRunway({
  ordem,
  proxima,
  loop = false,
  rotulo,
  className,
}: {
  ordem?: string[]
  proxima?: string
  loop?: boolean
  /** Visible label, e.g. "Próxima: Sobre". */
  rotulo?: string
  className?: string
}) {
  const atual = usePathname()
  const router = useRouter()
  const destino = proximaRota({ ordem, atual, proxima, loop })
  const pista = useRef<HTMLElement>(null)
  const [progresso, setProgresso] = useState(0)
  const navegou = useRef(false)
  const menosMovimento = useMenosMovimento()

  useEffect(() => {
    navegou.current = false
    if (destino) router.prefetch(destino)
  }, [destino, router])

  useEffect(() => {
    const el = pista.current
    if (!el || !destino || menosMovimento) return
    let quadro = 0
    const medir = () => {
      quadro = 0
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const p = Math.min(1, Math.max(0, (vh - r.top) / r.height))
      setProgresso(p)
      if (p >= 0.98 && !navegou.current) {
        navegou.current = true
        router.push(destino)
      }
    }
    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(medir)
    }
    window.addEventListener('scroll', agendar, { passive: true })
    window.addEventListener('resize', agendar)
    agendar()
    return () => {
      cancelAnimationFrame(quadro)
      window.removeEventListener('scroll', agendar)
      window.removeEventListener('resize', agendar)
    }
  }, [destino, menosMovimento, router])

  if (!destino) return null
  return (
    <section
      ref={pista}
      className={['nw-runway', className].filter(Boolean).join(' ')}
      data-page-runway=""
      data-reduzido={menosMovimento ? '' : undefined}
      aria-label="Próxima página"
    >
      <div className="nw-runway__fixo">
        <Link href={destino} className="nw-runway__link">
          {rotulo ?? 'Próxima página'}
        </Link>
        <div
          className="nw-runway__barra"
          role="progressbar"
          aria-label="Progresso até a próxima página"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progresso * 100)}
        >
          <span style={{ transform: `scaleX(${progresso})` }} />
        </div>
      </div>
    </section>
  )
}
