import type { ReactNode } from 'react'
import { RouteTransition } from '@/components/naranja/RouteTransition'

/** Remounts on every navigation: the RouteTransition pattern swaps pages with the HTML's effect. */
export default function Template({ children }: { children: ReactNode }) {
  return <RouteTransition>{children}</RouteTransition>
}
