import Link from 'next/link'
import { itens as projetos } from '@/lib/site/colecoes/projetos'
import './footer.css'

const paginas = [
  { href: '/', rotulo: 'Início' },
  { href: '/sobre', rotulo: 'Sobre' },
  { href: '/projetos', rotulo: 'Projetos' },
  { href: '/contato', rotulo: 'Contato' },
]

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <p className="site-footer__word">Talude</p>
            <p className="site-footer__tagline">Arquitetura e paisagem desde 2012. Projetos em Minas Gerais e Goiás.</p>
          </div>
          <div>
            <h3 className="site-footer__heading">Páginas</h3>
            <ul>
              {paginas.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.rotulo}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="site-footer__heading">Obras</h3>
            <ul>
              {projetos.map((p) => (
                <li key={p.rota}>
                  <Link href={p.rota}>{p.titulo}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="site-footer__heading">Estúdio</h3>
            <address>
              Rua das Gameleiras, 214
              <br />
              Santa Tereza, Belo Horizonte — MG
            </address>
            <ul>
              <li>
                <a href="mailto:contato@taludearquitetura.com.br">contato@taludearquitetura.com.br</a>
              </li>
              <li>
                <a href="tel:+553135550142">(31) 3555-0142</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="site-footer__bottom">
          <span>© 2026 Talude Arquitetura Ltda. — CAU PJ 48.215-0</span>
          <a href="#topo-inicio">Voltar ao topo ↑</a>
        </div>
      </div>
    </footer>
  )
}
