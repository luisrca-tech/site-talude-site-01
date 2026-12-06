import Footer from '@/components/site/layout/footer'
import { metadataPara } from '@/lib/naranja/metadata'
import { site } from '@/lib/site/config'

export const metadata = metadataPara('/')

/** Placeholder home: the PORT step replaces it with the ported page. */
export default function Home() {
  return (
    <div data-page="inicio">
      <main className="nw-base">
        <h1>{site.marca}</h1>
        <p>{site.descricao}</p>
      </main>
      <Footer />
    </div>
  )
}
