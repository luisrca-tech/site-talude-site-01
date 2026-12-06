import Link from 'next/link'
import { site } from '@/lib/site/config'

/** NotFound — pattern `not-found`: every unknown route answers 404 with the brand and a way home. */
export default function NotFound() {
  return (
    <main className="nw-base" data-not-found="">
      <p className="nw-base__sobre">404</p>
      <h1>Página não encontrada</h1>
      <p>O endereço pode ter mudado ou não existe mais.</p>
      <Link href="/">Voltar para o início de {site.marca}</Link>
    </main>
  )
}
