import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test, { type TestContext } from 'node:test'
import worker, { invalidateReplicaCaches, resetCorsConfigCache } from '../src/index.js'
import { resetAuthLimiter } from '../src/gateway/inbound-limit.js'
import { createAccountState } from '../src/pool/state.js'
import { createNodeRuntime } from '../src/server/env.js'
import { AIHUB, BEAT_API, MODEL_SCOPE, AGNES, OPENROUTER, KILO, VERCEL, Z_AI, creditPrice, repoPrice } from '../src/providers/catalog-billing.js'
import { AIHUB_PRICES, parsePrices, resetPriceCache, publicPrices } from '../src/providers/compatible-prices.js'
import { parseCredential, listModels } from '../src/providers/openai-compatible.js'
import { combinedModel } from '../src/gateway/compatible-route.js'
import { issueTestSession } from './session-fixture.js'

const provider = 'openai-compatible'
const astra = 'gpt-6.3-astra'
const target = provider + '/' + astra
const publicData = [
  { model_id: astra, types: 'llm', pricing: { input: 8, output: 40, tiers: [{ input: 16, output: 60, tier: { type: 'context', size: 272000 } }] } },
  { model_id: 'zero', pricing: { input: 0, output: 0 } },
  { model_id: 'misleading-free', pricing: { input: 0, output: 4 } },
]

test('只把完整列明的零价归为免费，缓存、阶梯、图片或附加费用不能漏掉', () => {
  const parsed = parsePrices(AIHUB, [...publicData,
    { model_id: 'incomplete', pricing: { input: 0 } },
    { model_id: 'blank', pricing: { input: null, output: ' ' } },
    { model_id: 'tier', pricing: { input: 0, output: 0, tiers: [{ input: 0, output: 1 }] } },
    { model_id: 'cache', pricing: { input: 0, output: 0, cache_write: 1 } },
    { model_id: 'image', pricing: { input: 0, output: 0 }, pricing_lines: [{ cost_usd: 0.3 }] },
    { model_id: 'dup', pricing: { input: 0, output: 0 } },
    { model_id: 'dup', pricing: { input: 0, output: 1 } },
  ])
  assert.deepEqual([...parsed.entries()].filter(([, b]) => b.kind === 'free').map(([id]) => id), ['zero'])
  for (const id of ['tier', 'image', 'cache', 'misleading-free', astra]) assert.equal(parsed.get(id)?.kind, 'paid')
  assert.deepEqual(parsed.get(astra)?.higher, { above: 272000, input: 16, output: 60 })
  assert.equal(parsed.get('dup')?.kind, 'unknown')
  assert.equal(parsePrices(OPENROUTER, [{ id: 'x:free', pricing: { prompt: '0', completion: '0' } }]).get('x:free')?.kind, 'free')
  assert.equal(parsePrices('https://example.com', publicData).size, 0)
  assert.equal(parsePrices(KILO, [{ id: 'foo', isFree: false, pricing: { prompt: 0, completion: 0 } }]).size, 0)
  assert.equal(parsePrices(KILO, [{ id: 'foo', isFree: true, pricing: { prompt: 0, completion: 0 } }]).get('foo')?.kind, 'free')
  assert.equal(parsePrices(VERCEL, [{ id: 'a', type: 'language', pricing: { input: '0', output: '0.000005' } }]).get('a')?.kind, 'paid')
  assert.equal(parsePrices(VERCEL, [{ id: 'a', type: 'evaluation', pricing: { input: '0', output: '0' } }]).size, 0)
  assert.equal(repoPrice(Z_AI, 'glm-4.6v-flash', 'permanent').kind, 'free')
  assert.notEqual(repoPrice(Z_AI, 'glm-4.6v-flashx', 'permanent').kind, 'free')
})

test('按端点核对同名 ID，GitHub 只说明额度或试用，过时模板和旧免费标签不会当成零价', () => {
  assert.equal(repoPrice(AIHUB, astra, 'permanent').kind, 'paid')
  assert.equal(repoPrice(AIHUB, 'coding-kimi-k3-free', 'permanent').kind, 'unknown')
  assert.equal(repoPrice(BEAT_API, 'deepseek-v4.1-flash-free', 'permanent').kind, 'free')
  assert.equal(repoPrice(BEAT_API, 'deepseek-v4.1-flash', 'permanent').kind, 'paid')
  assert.equal(repoPrice('https://other.example/v1', 'deepseek-v4.1-flash-free', 'account').kind, 'unknown')
  assert.equal(repoPrice(AGNES, 'agnes-3.0-flash', 'permanent').kind, 'trial')
  assert.equal(repoPrice(AGNES, 'agnes-video-3.0-preview', 'permanent').kind, 'paid')
  assert.equal(repoPrice(MODEL_SCOPE, 'example', 'permanent').kind, 'quota')
  assert.equal(creditPrice('buddy', undefined)?.kind, 'unknown')
  assert.equal(creditPrice('workbuddy', 0.25)?.kind, 'credits')
  assert.equal(creditPrice('croli', 0)?.kind, 'quota')
  const base = { id: 'common', name: 'common', contextWindow: 0, maxOutput: 0, supportsImage: false }
  const zero = { model: { ...base, isFree: true, billing: { kind: 'free' as const, source: 'a' } }, assigned: false }
  const paid = { model: { ...base, isFree: false, billing: { kind: 'paid' as const, source: 'b' } }, assigned: false }
  assert.equal(combinedModel([zero, paid]).billing?.kind, 'paid')
  assert.equal(combinedModel([paid, { ...zero, assigned: true }]).billing?.kind, 'free')
})

function reset() {
  resetAuthLimiter()
  resetCorsConfigCache()
  invalidateReplicaCaches()
  resetPriceCache()
}
async function fixture(t: TestContext) {
  reset()
  const runtime = createNodeRuntime(':memory:')
  const { env } = runtime
  env.CREDENTIAL_KEY = randomBytes(32).toString('base64url')
  const original = globalThis.fetch
  t.after(() => { globalThis.fetch = original; reset(); runtime.db.close() })
  const posts: string[] = []
  const gets: string[] = []
  const controls = { rejected: false, priceOutage: false, dirOutage: false }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init)
    const url = new URL(req.url)
    if (req.method === 'GET') {
      gets.push(req.url)
      if (req.url === AIHUB_PRICES) {
        assert.equal(req.headers.get('authorization'), null)
        return controls.priceOutage ? new Response('', { status: 500 }) : Response.json({ data: publicData })
      }
      if (req.url === AIHUB + '/models') {
        assert.equal(req.headers.get('authorization'), null)
        return controls.dirOutage ? new Response('', { status: 502 })
          : Response.json({ data: [astra, 'zero', 'misleading-free', 'opaque-free'].map((id) => ({ id })) })
      }
      if (req.url === BEAT_API + '/models') return Response.json({ data: [{ id: 'deepseek-v4.1-flash-free' }, { id: 'only-beat' }] })
    } else if (req.method === 'POST' && url.pathname === '/v1/chat/completions') {
      posts.push(url.hostname + '|' + req.headers.get('authorization') + '|' + (await req.json() as { model: string }).model)
      if (controls.rejected) return Response.json({ error: { message: 'invalid key: leaked-portion (tid: mock)' } }, { status: 401 })
      const packet = { id: 'c', object: 'chat.completion.chunk', created: 1, model: astra }
      const stream = [
        { ...packet, choices: [{ index: 0, delta: { role: 'assistant', content: 'OK' } }] },
        { ...packet, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] },
      ].map((x) => 'data: ' + JSON.stringify(x) + '\n\n').join('') + 'data: [DONE]\n\n'
      return new Response(stream, { headers: { 'content-type': 'text/event-stream' } })
    }
    throw new Error('模拟环境阻止了其他请求')
  }) as typeof fetch
  const { token, key } = await issueTestSession(env)
  const pool = runtime.accountPoolNamespace.get('cn')
  async function add(baseUrl: string, model: string, apiKey: string) {
    const cred = parseCredential({ provider, apiKey, baseUrl, model, label: '测试来源' })
    const storageUid = provider + ':' + cred.uid
    const state = createAccountState({ uid: storageUid, provider, realm: 'cn', nickname: '测试来源' })
    state.credits = 100
    await pool.upsertAccount(state, Date.now())
    await pool.putCredential(storageUid, cred, Date.now())
    return { ...cred, storageUid }
  }
  async function call(path: string, model?: string, pin?: string) {
    const pending: Promise<unknown>[] = []
    const ctx = { waitUntil(p: Promise<unknown>) { pending.push(p) }, passThroughOnException() {}, props: {} } as unknown as ExecutionContext
    const auth = path.startsWith('/admin/') ? token : key
    const res = await worker.fetch(new Request('http://localhost' + path, {
      method: model ? 'POST' : 'GET',
      headers: { authorization: 'Bearer ' + auth, 'content-type': 'application/json', ...(pin ? { 'x-flr-account': pin } : {}) },
      ...(model ? { body: JSON.stringify({ model, stream: true, messages: [{ role: 'user', content: 'hi' }] }) } : {}),
    }), env, ctx)
    const body = await res.text()
    while (pending.length) await Promise.all(pending.splice(0))
    return { body, status: res.status }
  }
  return { gets, posts, controls, add, call, pool, chat: (model: string, pin?: string) => call('/v1/chat/completions', model, pin) }
}

test('导入时的精确模型绑定优先于旧账号偏好，明确指定账号仍有效，其他端点不接收误发提示词', async (t) => {
  const { add, pool, posts, gets, chat } = await fixture(t)
  const older = await add(AIHUB, 'legacy', 'old-mock')
  await add(BEAT_API, 'deepseek-v4.1-flash-free', 'beat-mock')
  await add(AIHUB, astra, 'new-mock')
  await pool.setPin(older.storageUid, 'prefer')
  const direct = await chat(target)
  assert.equal(direct.status, 200, direct.body)
  assert.deepEqual(posts, ['aihubmix.com|Bearer new-mock|' + astra])
  assert.deepEqual(gets, [])
  assert.equal((await chat(provider + '/only-beat')).status, 200)
  assert.equal(posts.at(-1), 'api.beatapi.io|Bearer beat-mock|only-beat')
  assert.ok((await chat(provider + '/not-listed')).status >= 400)
  assert.equal(posts.length, 2)
  assert.equal((await chat(target, older.storageUid)).status, 200)
  assert.equal(posts.at(-1), 'aihubmix.com|Bearer old-mock|' + astra)
})

test('上游明确拒绝当前 Key 时隐藏片段并标记失效，不在无关账号间轮转', async (t) => {
  const { add, pool, posts, chat, controls } = await fixture(t)
  await add(AIHUB, 'other', 'other-mock')
  const assigned = await add(AIHUB, astra, 'bad-mock')
  controls.rejected = true
  const result = await chat(target)
  assert.equal(result.status, 502)
  assert.match(result.body, /API Key/)
  assert.doesNotMatch(result.body, /leaked-portion|bad-mock/)
  assert.deepEqual(posts, ['aihubmix.com|Bearer bad-mock|' + astra])
  assert.equal((await pool.getAccount(assigned.storageUid))?.needsRelogin, true)
  assert.ok((await chat(target)).status >= 400)
  assert.equal(posts.length, 1)
})

test('面板、API 和只读探测的价格一致，账号来源仅限管理面板', async (t) => {
  const { add, posts, gets, call } = await fixture(t)
  const cred = await add(AIHUB, astra, 'secret-test')
  const pub = await call('/v1/models')
  assert.equal(pub.status, 200)
  assert.doesNotMatch(pub.body, /secret-test|测试来源|baseUrl|accounts|assigned/)
  const data = JSON.parse(pub.body).data
  const row = (id: string) => data.find((m: { id: string }) => m.id === provider + '/' + id)
  assert.equal(row(astra).billing.kind, 'paid')
  assert.match(row(astra).name, /收费/)
  assert.equal(row('zero').isFree, true)
  assert.equal(row('misleading-free').isFree, false)
  assert.equal(row('opaque-free').billing.kind, 'unknown')
  const admin = JSON.parse((await call('/admin/providers/models?provider=' + provider)).body)
  const selected = admin.models.find((m: { id: string }) => m.id === astra)
  assert.equal(selected.accounts[0].assigned, true)
  assert.equal(selected.accounts[0].uid, cred.storageUid)
  for (const id of [astra, 'zero', 'opaque-free']) {
    const probe = await call('/admin/models/probe', provider + '/' + id)
    assert.equal(JSON.parse(probe.body).billing.kind, row(id).billing.kind)
  }
  const wrapped = await call('/admin/models/probe', 'expiringonly/' + target)
  assert.equal(JSON.parse(wrapped.body).billing.kind, 'paid')
  assert.equal(gets.filter((v) => v === AIHUB_PRICES).length, 1)
  assert.deepEqual(posts, [])
})

test('价格源或目录中断时仅保留已证实的收费信息，不重用旧的零价', async (t) => {
  const { add, controls, posts, call, gets } = await fixture(t)
  const cred = await add(AIHUB, astra, 'secret-mock')
  controls.priceOutage = true
  await Promise.all([publicPrices(AIHUB), publicPrices(AIHUB)])
  assert.equal(gets.length, 1)
  const models = await listModels(cred, AbortSignal.timeout(1000))
  assert.equal(models.find((m) => m.id === 'zero')?.billing?.kind, 'unknown')
  controls.dirOutage = true
  const result = await call('/admin/providers/models?provider=' + provider + '&refresh=1')
  const fallback = JSON.parse(result.body).models[0]
  assert.equal(fallback.billing.kind, 'paid')
  assert.equal(fallback.isFree, false)
  assert.deepEqual(posts, [])
})


test('同模型匹配不能绕过停用、冷却和请求级指定账号，公开价格请求不携带凭据', async (t) => {
  const { add, pool, chat, posts } = await fixture(t)
  const old = await add(AIHUB, 'legacy-model', 'old-test')
  const assigned = await add(AIHUB, astra, 'assigned-test')
  const state = await pool.getAccount(assigned.storageUid)
  assert.ok(state)
  await pool.upsertAccount({ ...state, until: Date.now() + 600_000, coolKind: 'hard' }, Date.now())
  assert.equal((await chat(target)).status, 503)
  assert.equal(posts.length, 0)
  await pool.setPin(old.storageUid, 'only')
  assert.equal((await chat(target)).status, 200)
  assert.deepEqual(posts, ['aihubmix.com|Bearer old-test|' + astra])
})

test('多模型优先匹配同一 Key，明确指定原样发送，auto 取本账号默认，未选模型仍可按目录调用', async t => {
  const { add, pool, posts, gets, chat, call, controls } = await fixture(t)
  const old = await add(BEAT_API, 'legacy', 'old-mock')
  const fresh = await add(AIHUB, 'zero', 'multi-mock')
  const view = await pool.accountEditor(fresh.storageUid)
  assert.ok(view.ok)
  const changed = await pool.accountEditor(fresh.storageUid, {
    revision: view.settings.revision, patch: { model: 'zero', models: ['zero', astra] },
  })
  assert.ok(changed.ok)
  await pool.setPin(old.storageUid, 'prefer')
  assert.equal((await chat(target)).status, 200)
  assert.equal((await chat(provider + '/auto', fresh.storageUid)).status, 200)
  assert.deepEqual(gets, [])
  assert.equal((await chat(provider + '/opaque-free')).status, 200)
  assert.equal((await chat(provider + '/only-beat')).status, 200)
  assert.deepEqual(posts, [
    'aihubmix.com|Bearer multi-mock|' + astra, 'aihubmix.com|Bearer multi-mock|zero',
    'aihubmix.com|Bearer multi-mock|opaque-free', 'api.beatapi.io|Bearer old-mock|only-beat',
  ])
  const admin = '/admin/providers/models?provider=' + provider
  const seen = JSON.parse((await call(admin)).body).models
  const source = (id: string) => seen.find((m: { id: string }) => m.id === id).accounts[0]
  assert.equal(source('zero').assigned, true)
  assert.equal(source('zero').isDefault, true)
  assert.equal(source(astra).assigned, true)
  assert.equal(source(astra).isDefault, undefined)
  assert.equal(source('opaque-free').assigned, undefined)
  const pub = await call('/v1/models')
  assert.doesNotMatch(pub.body, /multi-mock|assigned|isDefault|preferredModels|baseUrl|accounts/)
  controls.dirOutage = true
  const fallback = JSON.parse((await call(admin + '&refresh=1')).body).models
  for (const id of [astra, 'zero']) {
    assert.equal(fallback.find((m: { id: string }) => m.id === id).accounts[0].assigned, true)
  }
  await pool.setDisabledModels(provider, ['ZERO'])
  const rejected = await chat(provider + '/auto', fresh.storageUid)
  assert.equal(rejected.status, 403, rejected.body)
  assert.match(rejected.body, /model_disabled/)
  assert.equal(posts.length, 4)
})
