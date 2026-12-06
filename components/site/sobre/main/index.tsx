'use client'

import { useEffect, useRef } from 'react'
import './main.css'

const historia = [
  'O primeiro trabalho do estúdio foi uma casa num barranco em Nova Lima que três escritórios tinham recusado. O cliente queria terraplanar tudo; propusemos o contrário: assentar a casa em patamares e deixar a encosta respirar.',
  'A obra saiu mais barata do que o orçamento de movimentação de terra. Desde então, o terreno é o primeiro cliente de cada projeto: estudamos insolação, drenagem e vegetação existente antes de desenhar qualquer planta.',
  'Hoje trabalhamos com encomendas privadas e com concursos públicos, sempre em equipes pequenas. Cada projeto tem um sócio responsável do estudo preliminar até a entrega das chaves.',
  'Acompanhamos todas as obras. A Lia, nossa engenheira, visita o canteiro toda semana, e as decisões de última hora são tomadas no local, com o mestre de obras.',
]

const equipe = [
  { src: '/assets/343bb7657b6f47d3.svg', nome: 'Helena Ruas', funcao: 'Sócia-fundadora, arquiteta' },
  { src: '/assets/a3d482851cba0c3d.svg', nome: 'Tomás Ivo', funcao: 'Sócio, arquiteto e paisagista' },
  { src: '/assets/e086cdb4a357dfc8.svg', nome: 'Lia Moraga', funcao: 'Engenheira, coordenação de obras' },
  { src: '/assets/f738fb38f18736c0.svg', nome: 'Caetano Brum', funcao: 'Arquiteto, projetos executivos' },
]

const metodo = [
  { titulo: 'Leitura do terreno', texto: 'Levantamento topográfico, estudo de sombras e conversa com quem vai usar o espaço. Dura de duas a quatro semanas.' },
  { titulo: 'Estudo preliminar', texto: 'Maquetes físicas e duas ou três alternativas de implantação, discutidas em reuniões no próprio terreno.' },
  { titulo: 'Projeto executivo', texto: 'Detalhamento completo e compatibilização com estrutura e instalações, com orçamento revisado a cada etapa.' },
  { titulo: 'Obra e pós-ocupação', texto: 'Visitas semanais ao canteiro e uma revisão completa um ano depois da entrega, para ajustar o que for preciso.' },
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

    const imgs = [...main.querySelectorAll<HTMLElement>('[data-parallax]')]
    const update = () => {
      const vh = window.innerHeight
      for (const el of imgs) {
        const speed = parseFloat(el.getAttribute('data-parallax') ?? '') || 0.1
        const rect = el.parentElement!.getBoundingClientRect()
        if (rect.bottom < -vh || rect.top > vh * 2) continue
        const offset = (rect.top + rect.height / 2 - vh / 2) * -speed
        el.style.transform = `translate3d(0,${offset.toFixed(1)}px,0)`
      }
    }
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        update()
        ticking = false
      })
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      io?.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <main ref={ref}>
      <section className="page-intro section--light">
        <div className="container grid-12">
          <div className="page-intro__title reveal">
            <span className="eyebrow">Sobre o estúdio</span>
            <h1 className="display">
              Um estúdio pequeno, <span className="accent">de obra em obra</span>.
            </h1>
          </div>
          <p className="page-intro__aside reveal">
            Fundado em 2012 por Helena Ruas e Tomás Ivo, o Talude reúne nove pessoas entre arquitetos, paisagistas e uma engenheira de obras.
          </p>
        </div>
      </section>

      <section className="section section--dark">
        <div className="container">
          <div className="wide-media parallax-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/589cb06a5bc4561f.svg" alt="Mesa de maquetes no estúdio, em Santa Tereza" width={1800} height={1000} data-parallax="0.1" />
          </div>
          <div className="wide-media__caption">
            <span>O estúdio ocupa um antigo armazém de café em Santa Tereza.</span>
            <span>Acervo Talude</span>
          </div>
        </div>
      </section>

      <section className="section section--light">
        <div className="container grid-12">
          <div className="story__label reveal">
            <span className="eyebrow">História</span>
          </div>
          <div className="story__body reveal">
            {historia.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--dark" id="equipe">
        <div className="container">
          <span className="eyebrow">Equipe</span>
          <h2 className="section-title" style={{ marginBottom: 48 }}>
            Quem desenha e quem acompanha a obra
          </h2>
          <div className="team">
            {equipe.map((m) => (
              <div className="team__member reveal" key={m.nome}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.src} width={800} height={1000} alt="" />
                <h3 className="team__name">{m.nome}</h3>
                <p className="team__role">{m.funcao}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--light">
        <div className="container">
          <span className="eyebrow">Método</span>
          <h2 className="section-title">Como um projeto anda</h2>
          <ol className="method">
            {metodo.map((m) => (
              <li className="reveal" key={m.titulo}>
                <h3>{m.titulo}</h3>
                <p>{m.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  )
}
