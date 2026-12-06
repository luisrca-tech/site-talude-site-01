'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { LightboxGroup } from '@/components/naranja/Lightbox'
import type { Imagem } from '@/lib/naranja/colecao'
import type { ItemProjetos } from '@/lib/site/colecoes/projetos'
import './main.css'

type Bloco = ItemProjetos['campos']['main_section'][number]

const chavesOrdenadas = (bloco: Bloco, re: RegExp) =>
  Object.keys(bloco)
    .filter((k) => re.test(k))
    .sort((a, b) => Number(a.match(/(\d+)/g)?.pop()) - Number(b.match(/(\d+)/g)?.pop()))

const rotaDoHash = (href: string) =>
  href.startsWith('#projeto-') ? `/projetos/${href.slice('#projeto-'.length)}` : href

function Figura({ img, legenda, className }: { img?: Imagem; legenda?: string; className: string }) {
  if (!img) return null
  return (
    <figure className={`${className} reveal`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img.src} alt={img.alt} style={img.estilo} />
      <figcaption>{legenda}</figcaption>
    </figure>
  )
}

export default function SecaoMain({ item }: { item: ItemProjetos }) {
  const ref = useRef<HTMLElement>(null)
  const router = useRouter()
  const c = item.campos
  const proximo = c.main_section
    .map((b) => b.container_next_project_link)
    .find((l) => l)
  const destino = proximo ? rotaDoHash(proximo.href) : null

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

    const update = () => {
      const vh = window.innerHeight
      for (const el of main.querySelectorAll<HTMLElement>('[data-parallax]')) {
        const speed = Number.parseFloat(el.getAttribute('data-parallax') ?? '') || 0.1
        const rect = (el.parentElement as HTMLElement).getBoundingClientRect()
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

    let lastY = window.scrollY
    let navegou = false
    const fim = () => {
      const descendo = window.scrollY > lastY
      lastY = window.scrollY
      if (!destino || navegou || !descendo || window.scrollY <= 200) return
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        navegou = true
        router.push(destino)
      }
    }
    window.addEventListener('scroll', fim, { passive: true })
    if (destino) router.prefetch(destino)

    return () => {
      io?.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('scroll', fim)
    }
  }, [destino, router])

  const intro = {
    eyebrow: c.main_page_intro_container_page_intro_title_eyebrow,
    titulo: c.main_page_intro_container_page_intro_title_display,
    aside: c.main_page_intro_container_page_intro_aside,
  }

  return (
    <main ref={ref}>
      <section className="page-intro section--light">
        <div className="container grid-12">
          <div className="page-intro__title reveal">
            <span className="eyebrow">{intro.eyebrow}</span>
            <h1 className="display">{intro.titulo}</h1>
          </div>
          <p className="page-intro__aside reveal">{intro.aside}</p>
          <dl className="project-meta reveal">
            {c.main_page_intro_container_project_meta.map((m) => (
              <div key={m.dt}>
                <dt>{m.dt}</dt>
                <dd>{m.dd}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="project-cover parallax-frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={c.main_project_cover_img.src}
          alt={c.main_project_cover_img.alt}
          style={c.main_project_cover_img.estilo}
          data-parallax="0.1"
        />
      </div>

      {c.main_section.map((b, i) => {
        if (b.container_project_text_body_lead !== undefined) {
          return (
            <section className="section section--light" key={i}>
              <div className="container grid-12">
                <div className="project-text__label reveal">
                  <span className="eyebrow">{b.container_project_text_label_eyebrow}</span>
                </div>
                <div className="project-text__body reveal">
                  <p className="lead">{b.container_project_text_body_lead}</p>
                  {chavesOrdenadas(b, /^container_project_text_body_p_\d+$/).map((k) => (
                    <p key={k}>{b[k as keyof Bloco] as string}</p>
                  ))}
                </div>
              </div>
            </section>
          )
        }
        if (b.container_carousel_carousel_head_div_section_title !== undefined) {
          const slides = chavesOrdenadas(b, /^container_carousel_carousel_track_carousel_slide_\d+_img$/)
          return (
            <section className="section section--dark" key={i}>
              <div className="container">
                <LightboxGroup className="carousel" rotulo={b.container_carousel_carousel_head_div_section_title}>
                  <div className="carousel__head reveal">
                    <div>
                      <span className="eyebrow">{b.container_carousel_carousel_head_div_eyebrow}</span>
                      <h2 className="section-title">{b.container_carousel_carousel_head_div_section_title}</h2>
                    </div>
                    <div className="carousel-controls">
                      <button className="carousel-btn" type="button" aria-label="Imagem anterior">
                        {b.container_carousel_carousel_head_carousel_controls_carousel_btn_1}
                      </button>
                      <span className="carousel-count">
                        {b.container_carousel_carousel_head_carousel_controls_carousel_count}
                      </span>
                      <button className="carousel-btn" type="button" aria-label="Próxima imagem">
                        {b.container_carousel_carousel_head_carousel_controls_carousel_btn_2}
                      </button>
                    </div>
                  </div>
                  <div className="carousel-track">
                    {slides.map((k) => {
                      const img = b[k as keyof Bloco] as Imagem
                      const legenda = b[k.replace(/_img$/, '_figcaption') as keyof Bloco] as string
                      return (
                        <figure className="carousel-slide" key={k}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.src} alt={img.alt} style={img.estilo} data-lightbox="" />
                          <figcaption>{legenda}</figcaption>
                        </figure>
                      )
                    })}
                  </div>
                </LightboxGroup>
              </div>
            </section>
          )
        }
        if (b.container_project_quote !== undefined) {
          const q = b.container_project_quote
          const fim = q.lastIndexOf('”') + 1
          return (
            <section className="section section--light section--tall" key={i}>
              <div className="container grid-12">
                <blockquote className="project-quote reveal">
                  {fim > 0 ? q.slice(0, fim) : q}
                  {fim > 0 && fim < q.length ? <cite>{q.slice(fim).trim()}</cite> : null}
                </blockquote>
              </div>
            </section>
          )
        }
        if (b.container_project_plan_detail_img || b.container_project_plan_drawing_img) {
          return (
            <section className="section section--paper project-plan" key={i}>
              <div className="container grid-12">
                <Figura
                  className="project-plan__detail"
                  img={b.container_project_plan_detail_img}
                  legenda={b.container_project_plan_detail_figcaption}
                />
                <Figura
                  className="project-plan__drawing"
                  img={b.container_project_plan_drawing_img}
                  legenda={b.container_project_plan_drawing_figcaption}
                />
              </div>
            </section>
          )
        }
        if (b.container_next_project_link) {
          const thumb = b.container_next_project_link_next_project_thumb
          return (
            <section className="section section--dark next-project" key={i}>
              <div className="container">
                <span className="eyebrow">{b.container_eyebrow}</span>
                <Link className="next-project__link" href={rotaDoHash(b.container_next_project_link.href)} data-next-project="">
                  <h2 className="next-project__title">{b.container_next_project_link.texto}</h2>
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="next-project__thumb" src={thumb.src} alt={thumb.alt} style={thumb.estilo} />
                  ) : null}
                </Link>
                <p className="next-project__hint">{b.container_next_project_hint}</p>
              </div>
            </section>
          )
        }
        return null
      })}
    </main>
  )
}
