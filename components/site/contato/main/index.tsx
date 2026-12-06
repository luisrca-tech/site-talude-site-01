'use client'

import { useEffect, useRef } from 'react'
import { SiteForm } from '@/components/naranja/SiteForm'
import './main.css'

const faq = [
  { p: 'Vocês fazem projetos fora de Minas Gerais?', r: 'Sim. Já entregamos obras em Goiás, como o Pavilhão Cerrado. Para obras distantes, combinamos um calendário de visitas e contratamos um responsável local.' },
  { p: 'Quanto custa um projeto?', r: 'Depende da área e da complexidade. Depois da primeira visita ao terreno, enviamos uma proposta com escopo, prazo e valor por etapa.' },
  { p: 'Vocês acompanham a obra?', r: 'Sempre. O acompanhamento semanal faz parte de todos os contratos residenciais e institucionais.' },
  { p: 'Trabalham com reformas?', r: 'Sim, principalmente quando a reforma muda a relação da casa com o terreno: novas aberturas, terraços e jardins.' },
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
            <span className="eyebrow">Contato</span>
            <h1 className="display">
              Vamos conversar sobre o seu <span className="accent">terreno</span>.
            </h1>
          </div>
          <p className="page-intro__aside reveal">Respondemos em até dois dias úteis. Visitas ao estúdio com hora marcada, de segunda a sexta.</p>
        </div>
      </section>

      <section className="section section--dark">
        <div className="container grid-12 contact">
          <div className="contact-card" style={{ padding: '40px 32px' }}>
            <dl>
              <div><dt>E-mail</dt><dd><a href="mailto:contato@taludearquitetura.com.br">contato@taludearquitetura.com.br</a></dd></div>
              <div><dt>Telefone</dt><dd><a href="tel:+553135550142">(31) 3555-0142</a></dd></div>
              <div><dt>Endereço</dt><dd>Rua das Gameleiras, 214<br />Santa Tereza, Belo Horizonte — MG</dd></div>
              <div><dt>Horário</dt><dd>Segunda a sexta, das 9h às 18h</dd></div>
            </dl>
            <a className="text-link" href="#mapa">Como chegar ↓</a>
          </div>
          <SiteForm
            formId="contato"
            className="contact-form"
            botao="Enviar mensagem →"
            mensagemSucesso="Obrigado! Respondemos em até dois dias úteis."
          >
            <div className="field">
              <label htmlFor="nome">Nome</label>
              <input id="nome" name="nome" type="text" autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="email">E-mail</label>
              <input id="email" name="email" type="email" autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="tipo">Tipo de projeto</label>
              <select id="tipo" name="tipo">
                <option>Residencial</option>
                <option>Institucional ou público</option>
                <option>Comercial</option>
                <option>Paisagismo</option>
                <option>Outro</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="mensagem">Conte um pouco sobre o terreno</label>
              <textarea id="mensagem" name="mensagem" rows={5} />
            </div>
          </SiteForm>
        </div>
      </section>

      <section className="section section--light" id="mapa">
        <div className="container">
          <span className="eyebrow">Onde estamos</span>
          <div className="map reveal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/163136a9f2460bad.svg" alt="Mapa estilizado com a localização do estúdio em Santa Tereza" width={1600} height={900} />
          </div>
          <div className="map-caption">
            <span>Rua das Gameleiras, 214 — Santa Tereza, Belo Horizonte</span>
            <span>Estacionamento conveniado na esquina com a Rua Mármore</span>
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="container grid-12">
          <div className="faq__label">
            <span className="eyebrow">Perguntas frequentes</span>
          </div>
          <div className="faq">
            {faq.map((f, i) => (
              <details key={f.p} open={i === 0}>
                <summary>{f.p}</summary>
                <p>{f.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
