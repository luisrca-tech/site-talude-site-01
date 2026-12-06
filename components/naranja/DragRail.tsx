'use client'

/**
 * DragRail — pattern `drag-rail`.
 * Activation: a horizontal rail with overflow (cards, logos, images) the HTML ships without drag,
 * trackpad or keyboard support (gap `trilho_sem_arrasto`). Replace the container with <DragRail>.
 * Native horizontal scrolling keeps touch and trackpad (horizontal wheel) working; on top of it:
 * mouse drag with momentum, ←/→/Home/End on the focused rail, and no click-through after a drag.
 * With prefers-reduced-motion there is no momentum and keyboard scrolling is instant.
 */
import { type ReactNode, useEffect, useRef } from 'react'
import { prefereMenosMovimento } from './movimento'

const LIMIAR_ARRASTO = 5

export function DragRail({
  children,
  rotulo,
  className,
}: {
  children: ReactNode
  /** Accessible name of the rail region. */
  rotulo: string
  className?: string
}) {
  const trilho = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = trilho.current
    if (!el) return
    let ativo = false
    let arrastou = false
    let xInicial = 0
    let scrollInicial = 0
    let ultimoX = 0
    let ultimoT = 0
    let velocidade = 0
    let quadro = 0

    const parar = () => cancelAnimationFrame(quadro)

    const aoPressionar = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      parar()
      ativo = true
      arrastou = false
      xInicial = e.clientX
      ultimoX = e.clientX
      ultimoT = e.timeStamp
      scrollInicial = el.scrollLeft
      velocidade = 0
    }

    const aoMover = (e: PointerEvent) => {
      if (!ativo) return
      const dx = e.clientX - xInicial
      if (!arrastou && Math.abs(dx) < LIMIAR_ARRASTO) return
      if (!arrastou) {
        arrastou = true
        el.setPointerCapture(e.pointerId)
        el.dataset.arrastando = ''
      }
      el.scrollLeft = scrollInicial - dx
      const dt = e.timeStamp - ultimoT
      if (dt > 0) velocidade = (e.clientX - ultimoX) / dt
      ultimoX = e.clientX
      ultimoT = e.timeStamp
    }

    const aoSoltar = (e: PointerEvent) => {
      if (!ativo) return
      ativo = false
      delete el.dataset.arrastando
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      if (!arrastou || prefereMenosMovimento()) return
      let v = -velocidade * 16
      const passo = () => {
        if (Math.abs(v) < 0.5) return
        el.scrollLeft += v
        v *= 0.92
        quadro = requestAnimationFrame(passo)
      }
      quadro = requestAnimationFrame(passo)
    }

    // Capture phase on the rail: runs before bubbling handlers (a LightboxGroup around it).
    const aoClicar = (e: MouseEvent) => {
      if (!arrastou) return
      arrastou = false
      e.preventDefault()
      e.stopPropagation()
    }
    const semArrastoNativo = (e: DragEvent) => e.preventDefault()

    el.addEventListener('pointerdown', aoPressionar)
    el.addEventListener('pointermove', aoMover)
    el.addEventListener('pointerup', aoSoltar)
    el.addEventListener('pointercancel', aoSoltar)
    el.addEventListener('click', aoClicar, true)
    el.addEventListener('dragstart', semArrastoNativo)
    el.addEventListener('wheel', parar, { passive: true })
    return () => {
      parar()
      el.removeEventListener('pointerdown', aoPressionar)
      el.removeEventListener('pointermove', aoMover)
      el.removeEventListener('pointerup', aoSoltar)
      el.removeEventListener('pointercancel', aoSoltar)
      el.removeEventListener('click', aoClicar, true)
      el.removeEventListener('dragstart', semArrastoNativo)
      el.removeEventListener('wheel', parar)
    }
  }, [])

  const aoTeclar = (e: React.KeyboardEvent<HTMLElement>) => {
    const el = trilho.current
    if (!el || e.target !== el) return
    const passo = Math.max(el.clientWidth * 0.8, 120)
    const destino: Record<string, number> = {
      ArrowRight: el.scrollLeft + passo,
      ArrowLeft: el.scrollLeft - passo,
      Home: 0,
      End: el.scrollWidth,
    }
    const left = destino[e.key]
    if (left === undefined) return
    e.preventDefault()
    el.scrollTo({ left, behavior: prefereMenosMovimento() ? 'auto' : 'smooth' })
  }

  return (
    <section
      ref={trilho}
      aria-label={rotulo}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be keyboard reachable
      tabIndex={0}
      onKeyDown={aoTeclar}
      className={['nw-drag-rail', className].filter(Boolean).join(' ')}
      data-drag-rail=""
    >
      {children}
    </section>
  )
}
