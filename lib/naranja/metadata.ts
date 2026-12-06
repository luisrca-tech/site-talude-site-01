import type { Metadata } from 'next'
import { site } from '@/lib/site/config'
import { lerAmbiente } from './ambiente'
import { envPublico } from './env'
import { metadataDaPagina } from './seo'

export const ambiente = lerAmbiente(envPublico())

/** Page metadata for `generateMetadata`/`metadata` exports: `export const metadata = metadataPara('/sobre')`. */
export function metadataPara(rota: string): Metadata {
  return metadataDaPagina(ambiente, site, rota)
}
