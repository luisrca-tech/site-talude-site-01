'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import './main.css'

const projetos = [
  { href: '/projetos/casa-das-encostas', cls: 'card', tall: false, src: '/assets/ccc9bf63d30c6a0a.svg', alt: 'Volumes de concreto da Casa das Encostas apoiados no declive', meta: 'Residencial · Nova Lima', ano: '2023', titulo: 'Casa das Encostas' },
  { href: '/projetos/escola-da-varzea', cls: 'card', tall: true, src: '/assets/235a6896a6c6c3b7.svg', alt: 'Fachada da Escola da Várzea com brises verticais em terracota', meta: 'Educacional · Sabará', ano: '2022', titulo: 'Escola da Várzea' },
  { href: '/projetos/mercado-porto-seco', cls: 'Card-item', tall: true, src: '/assets/261da9175b36d097.svg', alt: 'Galpão ferroviário com cobertura em shed convertido em mercado', meta: 'Requalificação · Contagem', ano: '2024', titulo: 'Mercado do Porto Seco' },
  { href: '/projetos/pavilhao-cerrado', cls: 'card', tall: false, src: '/assets/010515eb1197dc06.svg', alt: 'Pavilhão de madeira com cobertura fina sobre pilares', meta: 'Cultural · Pirenópolis', ano: '2021', titulo: 'Pavilhão Cerrado' },
]

const andamento = [
  ['Residência Vila Paris', 'Belo Horizonte, MG', 'Obra — estrutura', 'Entrega 2026'],
  ['Centro de Saúde do Barreiro', 'Belo Horizonte, MG', 'Obra — vedações', 'Entrega 2027'],
  ['Casa Serra do Cipó', 'Santana do Riacho, MG', 'Fundações', 'Entrega 2027'],
  ['Biblioteca Comunitária do Taquaril', 'Belo Horizonte, MG', 'Projeto executivo', 'Obra em 2027'],
]

export default function SecaoMain() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const main = ref.current
    if (!main) return
    const els = [...main.querySelectorAll('.reveal')]
    let io: IntersectionObserver | null = null
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue
            e.target.classList.add('is-visible')
            io?.unobserve(e.target)
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
      )
      els.forEach((el) => io?.observe(el))
    } else els.forEach((el) => el.classList.add('is-visible'))
    return () => io?.disconnect()
  }, [])

  return (
    <main ref={ref}>
      <section className="page-intro section--light">
        <div className="container grid-12">
          <div className="page-intro__title reveal">
            <span className="eyebrow">Projetos</span>
            <h1 className="display">
              Obras que começam <span className="accent">pelo chão</span>.
            </h1>
          </div>
          <p className="page-intro__aside reveal">
            Uma seleção de quatro obras entregues entre 2021 e 2024, com memorial, plantas e imagens do canteiro.
          </p>
        </div>
      </section>

      <section className="section section--light">
        <div className="container">
          <div className="project-grid grid-12">
            {projetos.map((p) => (
              <Link key={p.href} className={`${p.cls} reveal`} href={p.href}>
                <div className={`card__media${p.tall ? ' card__media--tall' : ''}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt={p.alt} width={1600} height={1100} />
                </div>
                <div className="card__meta">
                  <span>{p.meta}</span>
                  <span>{p.ano}</span>
                </div>
                <h2 className="card__title">{p.titulo}</h2>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--dark">
        <div className="container">
          <span className="eyebrow">Em andamento</span>
          <h2 className="section-title">Na prancheta e no canteiro</h2>
          <ul className="ongoing">
            {andamento.map(([nome, ...metas]) => (
              <li className="reveal" key={nome}>
                <span className="ongoing__name">{nome}</span>
                {metas.map((m) => (
                  <span className="ongoing__meta" key={m}>{m}</span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--clay">
        <div className="container cta">
          <h2 className="cta__title reveal">Tem um projeto parecido em mente?</h2>
          <Link className="btn btn--light" href="/#contato">Falar com o estúdio →</Link>
        </div>
      </section>
    </main>
  )
}
