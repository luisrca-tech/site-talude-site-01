import { describe, expect, test } from 'bun:test'
import { lerCorpoLimitado } from '../lib/naranja/corpo'

const MAX = 1024

/** A body sent in chunks, without content-length (chunked transfer). */
function emPartes(partes: string[], tipo: string) {
  const enc = new TextEncoder()
  const corpo = new ReadableStream<Uint8Array>({
    start(c) {
      for (const p of partes) c.enqueue(enc.encode(p))
      c.close()
    },
  })
  return new Request('http://localhost/api/forms/contato', {
    method: 'POST',
    headers: { 'content-type': tipo },
    body: corpo,
    duplex: 'half',
  } as RequestInit)
}

describe('lerCorpoLimitado', () => {
  test('a chunked body over the limit is refused without content-length', async () => {
    const r = await lerCorpoLimitado(emPartes(['{"a":"', 'x'.repeat(2000), '"}'], 'application/json'), MAX)
    expect(r).toEqual({ excedeu: true })
  })

  test('a declared content-length over the limit is refused before reading', async () => {
    const req = new Request('http://localhost/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '999999' },
      body: '{}',
    })
    expect(await lerCorpoLimitado(req, MAX)).toEqual({ excedeu: true })
  })

  test('JSON and url-encoded forms under the limit are parsed; anything else is null', async () => {
    expect(await lerCorpoLimitado(emPartes(['{"nome":', '"Ana"}'], 'application/json'), MAX)).toEqual({
      excedeu: false,
      corpo: { nome: 'Ana' },
    })
    expect(
      await lerCorpoLimitado(
        emPartes(['nome=Ana&email=a%40b.c'], 'application/x-www-form-urlencoded'),
        MAX,
      ),
    ).toEqual({ excedeu: false, corpo: { nome: 'Ana', email: 'a@b.c' } })
    expect(await lerCorpoLimitado(emPartes(['{ruim'], 'application/json'), MAX)).toEqual({
      excedeu: false,
      corpo: null,
    })
    expect(await lerCorpoLimitado(emPartes(['x'], 'text/plain'), MAX)).toEqual({
      excedeu: false,
      corpo: null,
    })
  })
})
