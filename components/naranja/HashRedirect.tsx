'use client'

/**
 * HashRedirect — pattern `hash-redirect`.
 * Activation: prototype pages addressed by hash (`#sobre`) that became real routes. Fill
 * lib/site/hashes.json with `"#slug": "/rota"`; old links and bookmarks land on the route
 * (router.replace, so Back does not return to the dead hash). Hashes not in the map are left
 * alone (in-page anchors keep working).
 */
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { destinoDoHash } from '@/lib/naranja/hash'

export function HashRedirect({ mapa }: { mapa: Record<string, string> }) {
  const router = useRouter()
  useEffect(() => {
    const seguir = () => {
      const destino = destinoDoHash(mapa, window.location.hash)
      if (destino) router.replace(destino)
    }
    seguir()
    window.addEventListener('hashchange', seguir)
    return () => window.removeEventListener('hashchange', seguir)
  }, [mapa, router])
  return null
}
