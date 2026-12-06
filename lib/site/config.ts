/**
 * Site data the pipeline fills (PORT/CONTENT/SITE_SETUP): brand, pages, collections, colors and
 * consent texts. Routes here feed metadata, Open Graph images and the production sitemap, so every
 * page and collection item of the Mapa do site must be listed.
 */
import type { TextosConsentimento } from '@/components/naranja/Tracking'
import type { RotasSite } from '@/lib/naranja/seo'

export type ConfigSite = RotasSite & {
  idioma: string
  /** Logo path under public/ (PNG or SVG) for icons and OG images; null → monogram. */
  logo: string | null
  /** Share image under public/ (1200×630 cut chosen by the pipeline); null → brand colors. */
  og: string | null
  cores: { fundo: string; texto: string; destaque: string }
  consentimento: TextosConsentimento
}

export const site: ConfigSite = {
  marca: 'Naranja Site Base',
  descricao: 'Site gerado pela esteira de sites da Naranja.',
  idioma: 'pt-BR',
  logo: null,
  og: null,
  cores: { fundo: '#151311', texto: '#f6f1ea', destaque: '#ff6a13' },
  paginas: [
    { rota: '/', titulo: 'Início', descricao: 'Site gerado pela esteira de sites da Naranja.' },
    { rota: '/sobre', titulo: 'Sobre o estúdio', descricao: 'Fundado em 2012 por Helena Ruas e Tomás Ivo, o Talude reúne nove pessoas entre arquitetos, paisagistas e uma engenheira de obras.' },
    { rota: '/projetos', titulo: 'Projetos', descricao: 'Uma seleção de quatro obras entregues entre 2021 e 2024, com memorial, plantas e imagens do canteiro.' },
    { rota: '/contato', titulo: 'Contato', descricao: 'Respondemos em até dois dias úteis. Visitas ao estúdio com hora marcada, de segunda a sexta.' },
  ],
  colecoes: [],
  consentimento: {
    texto:
      'Usamos cookies para entender como o site é usado e melhorar nossas campanhas. Você pode aceitar ou recusar os cookies não essenciais quando quiser.',
    aceitar: 'Aceitar',
    recusar: 'Recusar',
  },
}
