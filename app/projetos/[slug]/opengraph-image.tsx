/** Share image of each item of `projetos` (COLECOES, ADR-033). */
import { paramsDosItens } from '@/lib/naranja/colecao'
import { ogDaRota } from '@/lib/naranja/og'
import { itens } from '@/lib/site/colecoes/projetos'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export function generateStaticParams() {
  return paramsDosItens(itens)
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return ogDaRota(`/projetos/${slug}`)()
}
