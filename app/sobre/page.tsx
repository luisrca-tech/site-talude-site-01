import SecaoMain from '@/components/site/sobre/main'
import { metadataPara } from '@/lib/naranja/metadata'

export const metadata = metadataPara('/sobre')

export default function Sobre() {
  return (
    <div data-page="sobre">
      <SecaoMain />
    </div>
  )
}
