/**
 * Page swap of the RouteTransition pattern (client only). Every router navigation runs inside a
 * React View Transition (components/naranja/RouteTransition.tsx), and what animates is the root:
 * the old page leaves and the new one comes in with the HTML's own effect (`lib/site/transicao.css`,
 * written by the esteira from the Mapa do site). `prepararDestino` runs in the new page's commit,
 * before the browser takes the new snapshot: the destination is already at its scroll (the top),
 * never painted at the old page's scroll, and smooth scrolling (Lenis) is held while the swap runs,
 * as the HTML does.
 */
import config from '@/lib/site/transicao.json'

export type ConfigTransicao = {
  efeito: 'view_transition' | 'corte'
  duracaoMs: number
  scrollDepois: 'topo' | 'mantem'
}

/** The part of Lenis the swap drives. */
export type Rolagem = {
  stop(): void
  start(): void
  resize(): void
  scrollTo(y: number, opcoes?: { immediate?: boolean; force?: boolean }): void
}

export const transicao = config as ConfigTransicao

let rolagem: Rolagem | null = null
let primeiraPagina = true
let retomar: ReturnType<typeof setTimeout> | undefined

/**
 * Top again on the next two frames: a wheel step of the old page that lands on the new one must not
 * drag it down (the HTML does the same).
 */
function segurarNoTopo(): void {
  requestAnimationFrame(() => {
    window.scrollTo(0, 0)
    requestAnimationFrame(() => window.scrollTo(0, 0))
  })
}

export function registrarRolagem(r: Rolagem | null): void {
  rolagem = r
}

/** The new page committed (layout effect): put it at its scroll before it paints. */
export function prepararDestino(): void {
  // The first page of the visit opens where the browser puts it (top, or an anchor).
  if (primeiraPagina) {
    primeiraPagina = false
    return
  }
  if (transicao.scrollDepois === 'topo') {
    rolagem?.scrollTo(0, { immediate: true, force: true })
    window.scrollTo(0, 0)
    segurarNoTopo()
  }
  rolagem?.resize()
  if (!rolagem || transicao.efeito !== 'view_transition') return
  // The momentum of the old page must not drag the new one while it comes in.
  rolagem.stop()
  clearTimeout(retomar)
  retomar = setTimeout(() => rolagem?.start(), transicao.duracaoMs)
}
