import { describe, expect, test } from 'bun:test'
import { itemPorSlug, paramsDosItens } from '../lib/naranja/colecao'

const raiz = { tag: 'article', props: {} }
const itens = [
  { slug: 'a', titulo: 'A', ordem: 0, rota: '/x/a', raiz, campos: {} },
  { slug: 'b', titulo: 'B', ordem: 1, rota: '/x/b', raiz, campos: {} },
]

describe('collection helpers', () => {
  test('one static param per item', () => {
    expect(paramsDosItens(itens)).toEqual([{ slug: 'a' }, { slug: 'b' }])
  })

  test('the item of a slug, or null', () => {
    expect(itemPorSlug(itens, 'b')?.titulo).toBe('B')
    expect(itemPorSlug(itens, 'z')).toBeNull()
  })
})
