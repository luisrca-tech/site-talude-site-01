'use client'

/**
 * SmoothScroll — pattern `smooth-scroll` (opt-in).
 * Activation: only when the HTML uses Lenis (or equivalent smooth scrolling). Add <SmoothScroll />
 * to the layout. Never starts with prefers-reduced-motion. Horizontal-only wheel gestures are left
 * to the browser, so DragRail keeps trackpad scrolling. Scrolls to top on route change; during a
 * page swap (RouteTransition) it is reset and held by lib/naranja/transicao.ts.
 */
import Lenis from 'lenis'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { registrarRolagem, transicao } from '@/lib/naranja/transicao'
import { useMenosMovimento } from './movimento'

export function SmoothScroll({ duracao = 1.1 }: { duracao?: number }) {
  const menosMovimento = useMenosMovimento()
  const lenis = useRef<Lenis | null>(null)
  const caminho = usePathname()

  useEffect(() => {
    if (menosMovimento) return
    const instancia = new Lenis({ duration: duracao, autoRaf: true })
    lenis.current = instancia
    registrarRolagem(instancia)
    document.documentElement.dataset.smoothScroll = ''
    return () => {
      registrarRolagem(null)
      instancia.destroy()
      lenis.current = null
      delete document.documentElement.dataset.smoothScroll
    }
  }, [duracao, menosMovimento])

  useEffect(() => {
    if (caminho && transicao.scrollDepois === 'topo') lenis.current?.scrollTo(0, { immediate: true })
  }, [caminho])

  return null
}
