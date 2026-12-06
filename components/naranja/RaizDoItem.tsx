/**
 * RaizDoItem — the root element of a collection item (ADR-033): the reference's tag with the
 * item's own `id`/`data-*` and the visible item's classes, so the ruler finds each item with the
 * reference's selectors. Rendered by the generated collection route; never by hand.
 */
import { createElement, type ReactNode } from 'react'
import type { RaizItem } from '@/lib/naranja/colecao'

export function RaizDoItem({ raiz, children }: { raiz: RaizItem; children: ReactNode }) {
  return createElement(raiz.tag, raiz.props, children)
}
