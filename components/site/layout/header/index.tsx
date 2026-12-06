'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { MobileMenu } from '@/components/naranja/MobileMenu'
import './header.css'

const links = [
  { href: '/', rotulo: 'Início' },
  { href: '/sobre', rotulo: 'Sobre' },
  { href: '/#projetos', rotulo: 'Projetos' },
  { href: '/#contato', rotulo: 'Contato' },
]

export default function Header() {
  const caminho = usePathname()
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    let pendente = false
    const atualizar = () => ref.current?.classList.toggle('is-scrolled', window.scrollY > 40)
    const aoRolar = () => {
      if (pendente) return
      pendente = true
      window.requestAnimationFrame(() => {
        atualizar()
        pendente = false
      })
    }
    atualizar()
    window.addEventListener('scroll', aoRolar, { passive: true })
    window.addEventListener('resize', aoRolar)
    return () => {
      window.removeEventListener('scroll', aoRolar)
      window.removeEventListener('resize', aoRolar)
    }
  }, [caminho])
  return (
    <header ref={ref} className="site-header" id="topo-inicio">
      <div className="site-header__inner">
        <Link className="logo" href="/" aria-label="Talude Arquitetura — início">
          <svg className="logo__mark" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 27H29V6Z" fill="#B4532F" />
            <path d="M3 27L29 6" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span className="logo__word">Talude</span>
        </Link>
        <nav className="main-nav" aria-label="Principal">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={l.href === '/' && caminho === '/' ? 'page' : undefined}>
                  {l.rotulo}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link className="header-cta" href="/#contato">
          Iniciar um projeto
        </Link>
        <MobileMenu links={links} ate={720} rotulo="Principal" />
      </div>
    </header>
  )
}
