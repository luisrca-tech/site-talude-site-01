'use client'

import { useEffect, useState } from 'react'

const CONSULTA = '(prefers-reduced-motion: reduce)'

export function prefereMenosMovimento(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(CONSULTA).matches
}

/** Live `prefers-reduced-motion` (false on the server and before hydration). */
export function useMenosMovimento(): boolean {
  const [menos, setMenos] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(CONSULTA)
    const atualizar = () => setMenos(mq.matches)
    atualizar()
    mq.addEventListener('change', atualizar)
    return () => mq.removeEventListener('change', atualizar)
  }, [])
  return menos
}
