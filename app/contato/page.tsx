import SecaoMain from '@/components/site/contato/main'
import { metadataPara } from '@/lib/naranja/metadata'

export const metadata = metadataPara('/contato')

export default function Contato() {
  return (
    <div data-page="contato">
      <SecaoMain />
    </div>
  )
}
