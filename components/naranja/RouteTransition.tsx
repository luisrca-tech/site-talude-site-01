'use client'

/**
 * RouteTransition — pattern `route-transition`.
 * Activation: a Mapa do site transition with effect View Transition or fade between pages. Used
 * by app/template.tsx, which remounts on every navigation. Every router navigation (links,
 * PageRunway, router.push) runs inside a React View Transition; only an empty full-screen layer is
 * named, so what animates is the root: the whole page, with the HTML's own duration, easings and
 * keyframes (lib/site/transicao.css, written by the esteira from the Mapa do site). The new page
 * is scrolled to the top in its commit, before the browser takes its snapshot
 * (lib/naranja/transicao.ts). An effect `corte` (lib/site/transicao.json) swaps with no
 * animation; browsers without the View Transitions API swap instantly; prefers-reduced-motion
 * zeroes the animation (globals.css).
 */
import { type ReactNode, useLayoutEffect, ViewTransition } from 'react'
import { prepararDestino, transicao } from '@/lib/naranja/transicao'

const CAMADA = { position: 'fixed', inset: 0, pointerEvents: 'none' } as const

export function RouteTransition({ children }: { children: ReactNode }) {
  // Runs in the commit of the new page, inside the transition, before the new snapshot.
  useLayoutEffect(() => {
    prepararDestino()
  }, [])

  return (
    <>
      {transicao.efeito === 'view_transition' && (
        <ViewTransition default="auto">
          <div aria-hidden="true" data-nw-troca="" style={CAMADA} />
        </ViewTransition>
      )}
      {children}
    </>
  )
}
