import SecaoMain from '@/components/site/projetos/main'
import { metadataPara } from '@/lib/naranja/metadata'

export const metadata = metadataPara('/projetos')

export default function Projetos() {
  return (
    <div data-page="projetos">
      <SecaoMain />
    </div>
  )
}
