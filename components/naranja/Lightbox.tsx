'use client'

/**
 * Lightbox — pattern `lightbox`.
 * Activation: an image gallery or carousel the HTML shows without enlargement
 * (gap `carrossel_sem_lightbox`). Wrap the group in <LightboxGroup> and mark each image (or link)
 * with `data-lightbox` (optional `data-lightbox-src` for the large version). Opens a modal dialog
 * with the group's images, one per distinct source (the copies a looping carousel renders are one
 * image): Esc closes, ←/→ navigate, focus is trapped and returns to the trigger, swipe on touch.
 * Clicks swallowed by a DragRail drag never open it.
 */
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { type ItemLightbox as Item, itensUnicos } from '@/lib/naranja/lightbox'

function itensDo(grupo: HTMLElement): { itens: Item[]; gatilhos: HTMLElement[] } {
  const gatilhos = [...grupo.querySelectorAll<HTMLElement>('[data-lightbox]')]
  const itens = gatilhos.map((el) => {
    const img = el instanceof HTMLImageElement ? el : el.querySelector('img')
    const src =
      el.dataset.lightboxSrc ||
      (el instanceof HTMLAnchorElement ? el.href : '') ||
      img?.currentSrc ||
      img?.src ||
      ''
    return { src, alt: img?.alt || el.getAttribute('aria-label') || '' }
  })
  return { itens, gatilhos }
}

/**
 * The trigger a click is for. A carousel that drags with pointer capture on its box gets the click
 * retargeted to the box: then the trigger is the one under the pointer, but only when that element
 * sits inside the click target (a button over a slide keeps its own click).
 */
function clickTrigger(e: ReactMouseEvent): HTMLElement | null {
  const target = e.target as HTMLElement
  const direct = target.closest<HTMLElement>('[data-lightbox]')
  if (direct) return direct
  const topmost = document.elementFromPoint(e.clientX, e.clientY)
  if (!topmost || topmost === target || !target.contains(topmost)) return null
  return topmost.closest<HTMLElement>('[data-lightbox]')
}

export function LightboxGroup({
  children,
  className,
  rotulo = 'Galeria de imagens',
}: {
  children: ReactNode
  className?: string
  rotulo?: string
}) {
  const grupo = useRef<HTMLDivElement>(null)
  const [aberto, setAberto] = useState<{ itens: Item[]; indice: number } | null>(null)
  const gatilho = useRef<HTMLElement | null>(null)

  // Make triggers reachable and operable by keyboard.
  useEffect(() => {
    const el = grupo.current
    if (!el) return
    for (const g of itensDo(el).gatilhos) {
      if (!g.hasAttribute('tabindex') && !(g instanceof HTMLAnchorElement)) g.tabIndex = 0
      if (!g.hasAttribute('role') && !(g instanceof HTMLAnchorElement))
        g.setAttribute('role', 'button')
      if (!g.hasAttribute('aria-haspopup')) g.setAttribute('aria-haspopup', 'dialog')
    }
  })

  const abrir = useCallback((alvo: HTMLElement) => {
    const el = grupo.current
    if (!el) return
    const { itens, gatilhos } = itensDo(el)
    const clicado = gatilhos.indexOf(alvo)
    if (clicado < 0) return
    gatilho.current = alvo
    setAberto(itensUnicos(itens, clicado))
  }, [])

  const aoClicar = (e: ReactMouseEvent) => {
    if (e.defaultPrevented) return
    const alvo = clickTrigger(e)
    if (!alvo || !grupo.current?.contains(alvo)) return
    e.preventDefault()
    abrir(alvo)
  }

  const aoTeclar = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const alvo = (e.target as HTMLElement).closest<HTMLElement>('[data-lightbox]')
    if (!alvo || e.target !== alvo) return
    e.preventDefault()
    abrir(alvo)
  }

  const fechar = useCallback(() => {
    setAberto(null)
    gatilho.current?.focus({ preventScroll: true })
  }, [])

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: delegates to the marked triggers inside
    <div
      ref={grupo}
      className={className}
      onClick={aoClicar}
      onKeyDown={aoTeclar}
      data-lightbox-group=""
    >
      {children}
      {aberto
        ? createPortal(
            <LightboxDialog
              itens={aberto.itens}
              indice={aberto.indice}
              rotulo={rotulo}
              aoMudar={(indice) => setAberto((a) => (a ? { ...a, indice } : a))}
              aoFechar={fechar}
            />,
            document.body,
          )
        : null}
    </div>
  )
}

function LightboxDialog({
  itens,
  indice,
  rotulo,
  aoMudar,
  aoFechar,
}: {
  itens: Item[]
  indice: number
  rotulo: string
  aoMudar: (i: number) => void
  aoFechar: () => void
}) {
  const dialogo = useRef<HTMLDivElement>(null)
  const fecharBtn = useRef<HTMLButtonElement>(null)
  const toque = useRef<{ x: number; y: number } | null>(null)
  const total = itens.length
  const ir = useCallback(
    (d: number) => aoMudar((indice + d + total) % total),
    [indice, total, aoMudar],
  )
  const item = itens[indice]

  useEffect(() => {
    fecharBtn.current?.focus({ preventScroll: true })
    const html = document.documentElement
    const antes = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = antes
    }
  }, [])

  const aoTeclar = (e: ReactKeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      aoFechar()
    } else if (e.key === 'ArrowRight' && total > 1) {
      e.preventDefault()
      ir(1)
    } else if (e.key === 'ArrowLeft' && total > 1) {
      e.preventDefault()
      ir(-1)
    } else if (e.key === 'Tab') {
      const focaveis = [
        ...(dialogo.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? []),
      ]
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]
      if (!primeiro || !ultimo) return
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primeiro.focus()
      }
    }
  }

  if (!item) return null
  return (
    <div
      ref={dialogo}
      role="dialog"
      aria-modal="true"
      aria-label={rotulo}
      className="nw-lightbox"
      onKeyDown={aoTeclar}
      onPointerDown={(e) => {
        toque.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerUp={(e) => {
        const inicio = toque.current
        toque.current = null
        if (!inicio || total < 2) return
        const dx = e.clientX - inicio.x
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - inicio.y)) ir(dx < 0 ? 1 : -1)
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click closes, Esc covers keyboard */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Esc on the dialog closes it */}
      <div className="nw-lightbox__fundo" onClick={aoFechar} data-lightbox-backdrop="" />
      <figure className="nw-lightbox__figura">
        <img src={item.src} alt={item.alt} draggable={false} />
        {total > 1 ? (
          <figcaption aria-live="polite">
            {indice + 1} / {total}
          </figcaption>
        ) : null}
      </figure>
      {total > 1 ? (
        <>
          <button
            type="button"
            className="nw-lightbox__anterior"
            aria-label="Imagem anterior"
            onClick={() => ir(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="nw-lightbox__proxima"
            aria-label="Próxima imagem"
            onClick={() => ir(1)}
          >
            ›
          </button>
        </>
      ) : null}
      <button
        ref={fecharBtn}
        type="button"
        className="nw-lightbox__fechar"
        aria-label="Fechar"
        onClick={aoFechar}
      >
        ×
      </button>
    </div>
  )
}
