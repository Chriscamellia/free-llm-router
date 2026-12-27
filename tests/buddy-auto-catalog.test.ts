import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test, { type TestContext } from 'node:test'
import { resetAuthLimiter } from '../src/gateway/inbound-limit.js'
import worker, { invalidateReplicaCaches, resetCorsConfigCache } from '../src/index.js'
import { createAccountState } from '../src/pool/state.js'
import { resetCatalogSnapshot, type BuddyVariant } from '../src/providers/buddy.js'
import { createNodeRuntime } from '../src/server/env.js'
import { issueTestSession } from './session-fixture.js'

const providers = ['buddy', 'workbuddy'] as const
const freeId = 'new-catalog-zero'
const paidId = 'new-catalog-paid'
const repricedId = 'hy4flash-free'
const hiddenId = 'hidden-catalog-zero'
const regionalId = 'different-price'
type Row = { id: string; available: boolean; disabled?: boolean }

function clearCaches() {
  resetAuthLimiter()
  resetCorsConfigCache()
  invalidateReplicaCaches()
  resetCatalogSnapshot()
}

async function fixture(t: TestContext) {
  clearCaches()
  const runtime = createNodeRuntime(':memory:')
  const { env } = runtime
  env.CREDENTIAL_KEY = randomBytes(32).toString('base64url')
  env.UPSTREAM_CHAT_BASE = 'https://www.workbuddy.cn'
  const events: string[] = []
  const originalFetch = globalThis.fetch
  t.after(() => {
    globalThis.fetch = originalFetch
    clearCaches()
    runtime.db.close()
  })
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const { hostname, pathname } = new URL(request.url)
    const provider = hostname === 'www.workbuddy.ai' ? 'workbuddy'
      : hostname === 'www.workbuddy.cn' ? 'buddy' : 'unknown'
    if (pathname === '/v3/config' && request.method === 'GET') {
      events.push(provider + '/config')
      return Response.json({ data: { models: [
        { id: freeId, credits: 'x0.00' },
        { id: paidId, credits: 'x1.00' },
        { id: repricedId, credits: 'x1.00' },
        { id: hiddenId, credits: 'x0.00' },
        { id: regionalId, credits: provider === 'buddy' ? 'x0.00' : 'x1.00' },
      ] } })
    }
    if (pathname === '/v2/chat/completions' && request.method === 'POST') {
      const { model } = await request.json() as { model: string }
      events.push(provider + '/chat/' + model)
      const chunk = { id: 'c', object: 'chat.completion.chunk', created: 1, model }
      const stream = [
        { ...chunk, choices: [{ index: 0, delta: { role: 'assistant', content: 'OK' } }] },
        { ...chunk, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] },
      ].map((data) => 'data: ' + JSON.stringify(data) + '\n\n').join('') + 'data: [DONE]\n\n'
      return new Response(stream, { headers: { 'content-type': 'text/event-stream' } })
    }
    events.push('unexpected ' + pathname)
    throw new Error('未预期的上游请求 ' + pathname)
  }) as typeof fetch

  const { token, key } = await issueTestSession(env)
  const cn = runtime.accountPoolNamespace.get('cn')
  await cn.setRoutingConfig({ intlToCnFailover: false })
  async function add(provider: BuddyVariant, hard: boolean) {
    const realm = provider === 'buddy' ? 'cn' : 'global'
    const domain = provider === 'buddy' ? 'www.codebuddy.cn' : 'www.workbuddy.ai'
    const uid = provider === 'buddy' ? 'user-cn' : 'workbuddy:user-global'
    const now = Date.now()
    const pool = runtime.accountPoolNamespace.get(realm)
    const state = createAccountState({ uid, realm, nickname: provider, provider })
    if (hard) {
      state.until = now + 3_600_000
      state.coolKind = 'hard'
    } else {
      state.credits = 50 // 永久积分，无临期余额
    }
    await pool.upsertAccount(state, now)
    await pool.putCredential(uid, {
      provider, uid: 'user-' + realm, nickname: provider,
      accessToken: 'mock-' + provider, refreshToken: 'mock-refresh',
      expiresAt: now + 3_600_000, extras: { realm, domain },
    }, now)
    return pool
  }

  async function call(path: string, model?: string) {
    const pending: Promise<unknown>[] = []
    const ctx = {
      waitUntil(p: Promise<unknown>) { pending.push(p) },
      passThroughOnException() {}, props: {},
    } as unknown as ExecutionContext
    const auth = path.startsWith('/admin/') ? token : key
    const response = await worker.fetch(new Request('http://localhost' + path, {
      method: model ? 'POST' : 'GET',
      headers: { authorization: 'Bearer ' + auth, 'content-type': 'application/json' },
      body: model ? JSON.stringify({ model, stream: true, messages: [{ role: 'user', content: 'hi' }] }) : undefined,
    }), env, ctx)
    const body = await response.text()
    while (pending.length) await Promise.all(pending.splice(0))
    return { status: response.status, body }
  }

  async function catalog(provider?: BuddyVariant): Promise<Row[]> {
    const result = await call(provider ? '/admin/providers/models?provider=' + provider : '/v1/models')
    assert.equal(result.status, 200)
    const json = JSON.parse(result.body)
    return provider ? json.models : json.data
  }
  return { events, add, catalog, call, chat: (model: string) => call('/v1/chat/completions', model) }
}

for (const provider of providers) {
  for (const hard of [true, false]) {
    test(provider + (hard ? ' 余额硬锁' : ' 严格临期') + '，子 Key 首次请求自动确认零倍率，无需访问目录', async (t) => {
      const { events, add, chat } = await fixture(t)
      await add(provider, hard)
      const prefix = (hard ? '' : 'expiringonly/') + provider + '/'
      assert.deepEqual(events, [])
      const free = await chat(prefix + freeId)
      assert.equal(free.status, 200, free.body)
      assert.match(free.body, /OK/)
      const expected = [provider + '/config', provider + '/chat/' + freeId]
      assert.deepEqual(events, expected)
      for (const paid of [paidId, repricedId]) {
        const blocked = await chat(prefix + paid)
        assert.ok(blocked.status >= 400, '收费模型应被拦截 ' + paid)
        assert.deepEqual(events, expected, '不得重复拉目录或试发收费请求')
      }
    })
  }
}

test('两个渠道目录按各自倍率和账号状态计算可用性，停用开关独立，读取目录不试聊', async (t) => {
  const { events, add, catalog } = await fixture(t)
  for (const provider of providers) {
    const pool = await add(provider, true)
    await pool.setDisabledModels(provider, [hiddenId])
  }
  const api = await catalog()
  for (const provider of providers) {
    const admin = await catalog(provider)
    for (const id of [freeId, paidId, repricedId, regionalId, hiddenId]) {
      const available = id === freeId || id === hiddenId || (id === regionalId && provider === 'buddy')
      const panelRow = admin.find((row) => row.id === id)
      const apiRow = api.find((row) => row.id === provider + '/' + id)
      assert.equal(panelRow?.available, available, '面板 ' + provider + '/' + id)
      assert.equal(panelRow?.disabled, id === hiddenId)
      if (id === hiddenId) assert.equal(apiRow, undefined)
      else assert.equal(apiRow?.available, available, 'API ' + provider + '/' + id)
    }
  }
  assert.deepEqual(events.sort(), ['buddy/config', 'workbuddy/config'])
})

test('管理端一次读取共享开关数据，子 Key 目录不带管理端字段或停用模型', async (t) => {
  const { events, add, call } = await fixture(t)
  const pool = await add('workbuddy', true)
  await pool.setDisabledModels('workbuddy', [hiddenId])
  const panel = JSON.parse((await call('/admin/models/catalog')).body)
  assert.equal(panel.providerModels.workbuddy.models.find((m: Row) => m.id === hiddenId)?.disabled, true)
  const item = panel.providerModels.workbuddy.models.find((m: Row) => m.id === freeId)
  assert.equal(item.available, true)
  const api = JSON.parse((await call('/v1/models')).body)
  assert.equal('providerModels' in api, false)
  assert.equal(api.data.some((m: Row) => m.id === 'workbuddy/' + hiddenId), false)
  assert.deepEqual(events, ['workbuddy/config'])
  const refreshed = JSON.parse((await call('/admin/providers/models?provider=workbuddy&refresh=1')).body)
  assert.equal(refreshed.models.find((m: Row) => m.id === freeId)?.available, true)
  assert.deepEqual(events, ['workbuddy/config', 'workbuddy/config'])
})
