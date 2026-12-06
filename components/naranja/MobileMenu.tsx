'use client'

/**
 * MobileMenu — pattern `mobile-menu`.
 * Activation: navigation links the HTML hides on mobile with no control to reach them (gap
 * `navegacao_mobile_oculta`). Put <MobileMenu links={...} /> in the header, next to the desktop
 * navigation, with every destination of that navigation. Below `ate` px a menu button shows
 * (aria-expanded, aria-controls) and opens a sheet with the links: Esc, a click outside and
 * following a link close it; focus is trapped inside and returns to the button. Colors come from
 * the site tokens (`--nw-menu-fundo`/`--nw-menu-texto`, else `--nw-fundo`/`--nw-texto`).
 */
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type KeyboardEvent, useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { focoPreso } from '@/lib/naranja/foco'

export type LinkMenu = { href: string; rotulo: string }

export function MobileMenu({
  links,
  rotulo = 'Menu',
  ate = 1040,
  rotuloAbrir = 'Abrir menu',
  rotuloFechar = 'Fechar menu',
  className,
}: {
  links: LinkMenu[]
  /** Accessible name of the sheet. */
  rotulo?: string
  /** Largest viewport width (px) where the button shows: the width where the HTML hides its nav. */
  ate?: number
  rotuloAbrir?: string
  rotuloFechar?: string
  className?: string
}) {
  const id = `nw-menu-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [aberto, setAberto] = useState(false)
  const [montado, setMontado] = useState(false)
  const botao = useRef<HTMLButtonElement>(null)
  const painel = useRef<HTMLElement>(null)
  const caminho = usePathname()

  useEffect(() => setMontado(true), [])

  const fechar = useCallback((devolverFoco: boolean) => {
    setAberto(false)
    if (devolverFoco) botao.current?.focus({ preventScroll: true })
  }, [])

  // Following a link (route change) closes the sheet.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on every route change
  useEffect(() => {
    setAberto(false)
  }, [caminho])

  useEffect(() => {
    if (!aberto) return
    const primeiro =
      painel.current?.querySelector<HTMLElement>('a[href]') ??
      painel.current?.querySelector<HTMLElement>('button')
    primeiro?.focus({ preventScroll: true })
    const html = document.documentElement
    const antes = html.style.overflow
    html.style.overflow = 'hidden'
    const aoTeclar = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        fechar(true)
      }
    }
    document.addEventListener('keydown', aoTeclar)
    return () => {
      html.style.overflow = antes
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [aberto, fechar])

  const prender = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const focaveis = [
      ...(painel.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []),
    ]
    const destino = focoPreso(
      focaveis.length,
      focaveis.indexOf(document.activeElement as HTMLElement),
      e.shiftKey,
    )
    if (destino === null) return
    e.preventDefault()
    focaveis[destino]?.focus()
  }

  const folha = (
    <div className="nw-menu-mobile" data-aberto={aberto ? '' : undefined} hidden={!aberto}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a click outside the sheet closes it; Esc covers keyboard */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Esc closes the sheet */}
      <div className="nw-menu-mobile__fundo" onClick={() => fechar(false)} />
      <nav
        ref={painel}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label={rotulo}
        className="nw-menu-mobile__painel"
        onKeyDown={prender}
      >
        <button
          type="button"
          className="nw-menu-mobile__fechar"
          aria-label={rotuloFechar}
          onClick={() => fechar(true)}
        >
          ×
        </button>
        <ul>
          {links.map((l) => (
            <li key={`${l.href}|${l.rotulo}`}>
              <Link href={l.href} onClick={() => fechar(false)}>
                {l.rotulo}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )

  return (
    <>
      <style>{`[data-nw-menu="${id}"]{display:none}@media (max-width:${ate}px){[data-nw-menu="${id}"]{display:inline-flex}}`}</style>
      <button
        ref={botao}
        type="button"
        data-nw-menu={id}
        // Added where the reference may have nothing: the ruler never counts its pixels.
        data-nw-acrescimo=""
        className={['nw-menu-mobile__botao', className].filter(Boolean).join(' ')}
        aria-expanded={aberto}
        aria-controls={id}
        aria-label={aberto ? rotuloFechar : rotuloAbrir}
        onClick={() => (aberto ? fechar(true) : setAberto(true))}
      >
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>
      {montado ? createPortal(folha, document.body) : null}
    </>
  )
}
