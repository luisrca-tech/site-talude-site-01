import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { destinoDoHash } from '../lib/naranja/hash'
import { itensUnicos } from '../lib/naranja/lightbox'
import { focoPreso } from '../lib/naranja/foco'
import { proximaRota } from '../lib/naranja/runway'

const raiz = join(import.meta.dir, '..')

describe('patterns.json', () => {
  const manifesto = JSON.parse(readFileSync(join(raiz, 'patterns.json'), 'utf8')) as {
    versao: number
    padroes: Array<{
      id: string
      componente: string
      ativacao: string
      sonda: string
      arquivo: string
    }>
  }

  test('every pattern has a unique id, an activation rule, a probe and an existing file', () => {
    const ids = manifesto.padroes.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of manifesto.padroes) {
      expect(p.id).toMatch(/^[a-z][a-z0-9-]*$/)
      expect(p.ativacao.length).toBeGreaterThan(10)
      expect(existsSync(join(raiz, p.arquivo))).toBe(true)
      expect(existsSync(join(raiz, 'e2e', p.sonda))).toBe(true)
    }
  })

  test('covers the scope §4 catalog', () => {
    expect(manifesto.padroes.map((p) => p.id).sort()).toEqual(
      [
        'drag-rail',
        'focus-visible',
        'hash-redirect',
        'lightbox',
        'mobile-menu',
        'not-found',
        'page-runway',
        'reduced-motion',
        'route-transition',
        'smooth-scroll',
      ].sort(),
    )
  })
})

describe('proximaRota', () => {
  const ordem = ['/', '/sobre', '/contato']
  test('next in order; loop or stop at the end', () => {
    expect(proximaRota({ ordem, atual: '/' })).toBe('/sobre')
    expect(proximaRota({ ordem, atual: '/contato' })).toBeNull()
    expect(proximaRota({ ordem, atual: '/contato', loop: true })).toBe('/')
  })

  test('explicit next wins; unknown route has no next', () => {
    expect(proximaRota({ ordem, atual: '/', proxima: '/x' })).toBe('/x')
    expect(proximaRota({ ordem, atual: '/nada' })).toBeNull()
  })

  test('trailing slash is ignored', () => {
    expect(proximaRota({ ordem, atual: '/sobre/' })).toBe('/contato')
  })
})

describe('destinoDoHash', () => {
  const mapa = { '#sobre': '/sobre', contato: '/contato' }
  test('maps legacy hashes with or without #', () => {
    expect(destinoDoHash(mapa, '#sobre')).toBe('/sobre')
    expect(destinoDoHash(mapa, '#contato')).toBe('/contato')
    expect(destinoDoHash(mapa, '#Sobre')).toBe('/sobre')
  })

  test('unknown, empty or external targets are ignored', () => {
    expect(destinoDoHash(mapa, '#nada')).toBeNull()
    expect(destinoDoHash(mapa, '')).toBeNull()
    expect(destinoDoHash({ '#x': 'https://mal.com' }, '#x')).toBeNull()
    expect(destinoDoHash({ '#x': '//mal.com' }, '#x')).toBeNull()
  })
})

describe('lightbox items', () => {
  const it = (src: string, alt = '') => ({ src, alt })

  test('copies of the same image (a looping carousel) are one item; the click maps to it', () => {
    const lista = [it('a'), it('b'), it('c'), it('a'), it('b'), it('c'), it('a'), it('b'), it('c')]
    expect(itensUnicos(lista, 4)).toEqual({ itens: [it('a'), it('b'), it('c')], indice: 1 })
    expect(itensUnicos(lista, 8)).toEqual({ itens: [it('a'), it('b'), it('c')], indice: 2 })
  })

  test('a group of one image repeated has a single item (no previous/next to show)', () => {
    expect(itensUnicos([it('x'), it('x'), it('x')], 2)).toEqual({ itens: [it('x')], indice: 0 })
  })

  test('the first alt text of an image is kept; a trigger without source keeps its place', () => {
    expect(itensUnicos([it('a', ''), it('a', 'Front'), it(''), it('')], 1)).toEqual({
      itens: [it('a', 'Front'), it(''), it('')],
      indice: 0,
    })
  })
})

describe('focus trap', () => {
  test('Tab past the last control goes to the first, Shift+Tab before the first to the last', () => {
    expect(focoPreso(3, 2, false)).toBe(0)
    expect(focoPreso(3, 0, true)).toBe(2)
    expect(focoPreso(3, 1, false)).toBeNull()
    expect(focoPreso(3, 1, true)).toBeNull()
  })

  test('focus outside the trapped controls comes back in; nothing to trap does nothing', () => {
    expect(focoPreso(3, -1, false)).toBe(0)
    expect(focoPreso(3, -1, true)).toBe(2)
    expect(focoPreso(0, -1, false)).toBeNull()
  })
})
