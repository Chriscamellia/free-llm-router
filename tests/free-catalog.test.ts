import assert from 'node:assert/strict'
import test from 'node:test'
import { freeCatalogUpdates } from '../src/providers/free-catalog.js'

const row = {
  provider: 'cloudflare-workers-ai', id: '@cf/openai/gpt-oss-20b',
  name: 'GPT OSS 20B', family: 'gpt-oss-20b', type: 'chat', vision: false,
}

test('免费清单仅读取固定公开地址；校验字段、缓存合并和离线回退', async (t) => {
  let now = 1_800_000_000_000
  t.mock.method(Date, 'now', () => now)
  const calls: Array<[string, RequestInit | undefined]> = []
  let reply = (): Response => { throw new Error('离线') }
  t.mock.method(globalThis, 'fetch', async (url: string, init?: RequestInit) => {
    calls.push([url, init])
    return reply()
  })

  assert.deepEqual(await freeCatalogUpdates(false), { models: [], stale: true })
  now += 59_999
  assert.equal((await freeCatalogUpdates(false)).stale, true)
  assert.equal(calls.length, 1)
  now += 1

  reply = () => Response.json([
    { ...row, base_url: 'https://example.invalid', key_url: 'https://example.invalid' },
    row, { ...row, id: '' }, null, { ...row, name: '非法\n名称', id: 'abc' },
    { ...row, id: 'https://example.invalid' }, { ...row, id: 'bad', vision: 'false' },
  ])
  const results = await Promise.all([freeCatalogUpdates(false), freeCatalogUpdates(true), freeCatalogUpdates(false)])
  assert.equal(calls.length, 2)
  for (const result of results) assert.deepEqual(result, { models: [row], stale: false })
  const [url, opts] = calls[1]!
  assert.equal(url, 'https://raw.githubusercontent.com/RitOnchain/awesome-free-ai-apis/main/data/models.json')
  assert.equal(opts?.method, 'GET')
  assert.equal(opts?.redirect, 'manual')
  assert.equal(opts?.credentials, 'omit')
  assert.equal(opts?.body, undefined)
  assert.equal(opts?.headers, undefined)
  assert.ok(opts?.signal instanceof AbortSignal)

  now += 30 * 60_000 - 1
  assert.equal((await freeCatalogUpdates(false)).stale, false)
  assert.equal(calls.length, 2)
  now += 1
  reply = () => new Response(null, { status: 302, headers: { location: 'https://example.invalid' } })
  const stale = { models: [row], stale: true }
  assert.deepEqual(await freeCatalogUpdates(false), stale)
  assert.equal(calls.length, 3)

  for (const bad of [
    () => Response.json([row], { headers: { 'content-length': '1048577' } }),
    () => new Response(JSON.stringify([row]) + ' '.repeat(1024 * 1024)),
    () => Response.json(Array(4097).fill(row)),
    () => Response.json([{ ...row, id: '' }]),
    () => Response.json({ data: [row] }),
    () => new Response('无效 JSON'),
  ]) {
    reply = bad
    assert.deepEqual(await freeCatalogUpdates(true), stale)
  }
  const updated = { ...row, id: 'demo/model:free' }
  reply = () => Response.json([updated])
  assert.deepEqual(await freeCatalogUpdates(true), { models: [updated], stale: false })
  assert.equal(calls.length, 10)
})
