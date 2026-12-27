import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test, { type TestContext } from 'node:test'
import worker, { invalidateReplicaCaches, resetCorsConfigCache } from '../src/index.js'
import { resetAuthLimiter } from '../src/gateway/inbound-limit.js'
import { createAccountState } from '../src/pool/state.js'
import { createNodeRuntime } from '../src/server/env.js'
import { issueTestSession } from './session-fixture.js'
import { parseCredentialAnywhere } from '../src/providers/index.js'
import type { ProviderCredential } from '../src/providers/types.js'
import { accept, propose, reconcile } from '../src/sync/merge.js'

const path = '/admin/accounts/edit'
const provider = 'openai-compatible'
const first = { baseUrl: 'https://example.org/v1', apiKey: 'mock-only-secret-one', label: '原名称', model: 'example-free' }
const second = { ...first, apiKey: 'mock-only-secret-two', model: 'other', label: '另一个' }

async function setup(t: TestContext, peer = false) {
  const runtime = createNodeRuntime(':memory:')
  const { env } = runtime
  env.CREDENTIAL_KEY = randomBytes(32).toString('base64url')
  const original = globalThis.fetch
  resetAuthLimiter()
  resetCorsConfigCache()
  invalidateReplicaCaches()
  const requests: Request[] = []
  const pending: Promise<unknown>[] = []
  const ctx = { waitUntil(p: Promise<unknown>) { pending.push(p) }, passThroughOnException() {}, props: {} } as unknown as ExecutionContext
  if (!peer) globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new Request(input, init))
    throw new Error('测试阻止真实网络')
  }) as typeof fetch
  t.after(() => { if (!peer) globalThis.fetch = original; runtime.db.close(); invalidateReplicaCaches(); resetAuthLimiter() })
  const { token, key } = await issueTestSession(env)
  const pool = (realm = 'cn') => runtime.accountPoolNamespace.get(realm)
  const call = async (url: string, body?: unknown, auth = token) => {
    const res = await worker.fetch(new Request('http://localhost' + url, {
      headers: { authorization: 'Bearer ' + auth, 'content-type': 'application/json' },
      method: body === undefined ? 'GET' : 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    }), env, ctx)
    const text = await res.text()
    while (pending.length) await Promise.all(pending.splice(0))
    return { status: res.status, raw: text, body: JSON.parse(text), cache: res.headers.get('cache-control') }
  }
  async function add(data: unknown = first, id = provider) {
    const c = parseCredentialAnywhere(data, id).credential
    const uid = id === 'buddy' ? c.uid : id + ':' + c.uid
    const realm = c.extras.realm ?? 'cn'
    const state = createAccountState({ uid, nickname: c.nickname, realm, provider: id })
    state.successCount = 31
    state.errTotal = 7
    state.credits = 212
    await pool(realm).upsertAccount(state, Date.now())
    await pool(realm).putCredential(uid, c, Date.now())
    return { uid, realm, c, pool: pool(realm), read: () => pool(realm).getCredential(uid) as Promise<ProviderCredential> }
  }
  const open = async (row: { uid: string; realm: string }) => {
    const result = await call(path + '?realm=' + row.realm + '&uid=' + encodeURIComponent(row.uid))
    assert.equal(result.status, 200, result.raw)
    assert.equal(result.cache, 'no-store')
    return result.body
  }
  const save = async (view: { uid: string; realm: string; revision: string }, patch: unknown) =>
    call(path, { uid: view.uid, realm: view.realm, revision: view.revision, patch })
  return { runtime, env, pool, call, add, open, save, key, requests }
}

test('编辑接口只接受面板会话，读取和报错均不回显密钥，不接受伪造分片或状态', async t => {
  const { add, open, save, call, key, requests } = await setup(t)
  const a = await add()
  const url = path + '?realm=cn&uid=' + a.uid
  for (const auth of ['', key]) {
    assert.equal((await call(url, undefined, auth)).status, 401)
    assert.equal((await call(path, { uid: a.uid, realm: 'cn', patch: { nickname: '无效' } }, auth)).status, 401)
  }
  assert.equal((await call(path + '?realm=global&uid=' + a.uid)).status, 404)
  const view = await open(a)
  assert.deepEqual(Object.keys(view).sort(), ['baseUrl', 'kind', 'model', 'models', 'nickname', 'provider', 'realm', 'revision', 'uid'])
  assert.equal(view.kind, 'compatible')
  assert.equal(view.baseUrl, first.baseUrl)
  assert.equal(view.model, first.model)
  assert.doesNotMatch(JSON.stringify(view), /mock-only|accessToken|refreshToken|apiKey/)
  for (const invalid of [{ disabled: true }, { realm: 'global' }, { uid: 'other' }, { extras: {} }, { provider: 'buddy' },
    { model: 123 }, { nickname: ' ' }, { model: 'auto' }, { model: 'openai-compatible/demo' },
    { baseUrl: 'https://user:mock-only-secret-two@host/' }, { baseUrl: 'https://test.local?key=mock-only-secret-two' },
    { baseUrl: 'javascript:bad' }, { baseUrl: 'https://different.example/v1' }, { baseUrl: '' }, { apiKey: 'Bearer mock-only-secret-two' },
    { nickname: second.apiKey, apiKey: second.apiKey }, {}, [], null]) {
    const res = await save(view, invalid)
    assert.equal(res.status, 400)
    assert.doesNotMatch(res.raw, /mock-only/)
  }
  assert.equal((await call(path, { ...view, realm: 'invalid', patch: { nickname: '测试' } })).status, 400)
  assert.deepEqual(await a.read(), a.c)
  assert.deepEqual(requests, [])
})

test('兼容端点按原编号保存，保留指定、计数、状态和安全覆盖。旧表单和并发提交不能覆盖新结果', async t => {
  const { open, save, add, requests, runtime } = await setup(t)
  const a = await add()
  await a.pool.setPin(a.uid, 'prefer')
  const view = await open(a)
  const old = (await a.pool.getAccount(a.uid))!
  old.disabled = true
  old.successCount += 4
  old.needsRelogin = true
  old.authFailStreak = 2
  old.safetyOverride = { rateJitterMs: 20 }
  await a.pool.upsertAccount(old, Date.now())
  const update = await save(view, { nickname: '工作账号', model: 'vendor/new-free', apiKey: '' })
  assert.equal(update.status, 200, update.raw)
  assert.doesNotMatch(update.raw, /mock-only/)
  assert.equal((await a.read()).accessToken, first.apiKey)
  assert.equal((await a.read()).extras.label, '工作账号')
  assert.equal((await a.read()).extras.defaultModel, 'vendor/new-free')
  assert.deepEqual(await a.pool.getAccount(a.uid), { ...await a.pool.getAccount(a.uid), nickname: '工作账号', successCount: 35, errTotal: 7,
    credits: 212, disabled: true, authFailStreak: 2, needsRelogin: true, safetyOverride: { rateJitterMs: 20 } })
  assert.equal((await save(view, { nickname: '过时' })).status, 409)
  const simultaneous = await Promise.all([save(update.body, { nickname: '甲' }), save(update.body, { nickname: '乙' })])
  assert.deepEqual(simultaneous.map(x => x.status).sort(), [200, 409])
  const fresh = await open(a)
  const rotated = await save(fresh, { baseUrl: 'https://second.example/v1/', apiKey: second.apiKey, model: '' })
  assert.equal(rotated.status, 200)
  assert.equal(rotated.body.uid, a.uid)
  assert.equal(rotated.body.baseUrl, 'https://second.example/v1')
  assert.doesNotMatch(rotated.raw, /mock-only/)
  assert.equal((await a.read()).accessToken, second.apiKey)
  assert.equal((await a.read()).uid, a.c.uid)
  assert.equal((await a.read()).extras.defaultModel, undefined)
  const now = (await a.pool.getAccount(a.uid))!
  assert.equal(now.successCount, 35)
  assert.equal(now.disabled, true)
  assert.equal(now.needsRelogin, undefined)
  assert.equal((await a.pool.getPins())[provider]?.uid, a.uid)
  assert.equal((await a.pool.listCredentialUids()).length, 1)
  const cipher = runtime.db.prepare('SELECT * FROM credentials').all()
  assert.doesNotMatch(JSON.stringify(cipher), /mock-only|second\.example/)
  assert.deepEqual(requests, [])
})

test('重复 Key 不会合并两个现有账号，更换后再次导入只命中原行，旧派生编号不覆盖新 Key', async t => {
  const { add, call, open, save } = await setup(t)
  const a = await add()
  const b = await add(second)
  const view = await open(a)
  const blocked = await save(view, { apiKey: second.apiKey, nickname: '重名' })
  assert.equal(blocked.status, 409)
  assert.doesNotMatch(blocked.raw, /mock-only/)
  assert.deepEqual(await a.read(), a.c)
  const changed = { ...first, apiKey: 'mock-only-secret-third', model: 'third' }
  assert.equal((await save(view, { apiKey: changed.apiKey })).status, 200)
  const again = await call('/admin/import', { ...changed, provider })
  assert.equal(again.status, 200, again.raw)
  assert.equal(again.body.imported[0].uid, a.uid)
  assert.equal((await a.pool.listCredentialUids()).length, 2)
  assert.equal((await a.read()).uid, a.c.uid)
  assert.equal((await a.read()).extras.defaultModel, 'third')
  assert.equal((await call('/admin/import', { ...first, provider })).status, 422)
  assert.equal((await a.read()).accessToken, changed.apiKey)
  assert.deepEqual(await b.read(), b.c)
})

test('登录账号改别名不改变授权，换凭据必须是原身份和区域，刷新途中不覆盖新令牌', async t => {
  const { add, open, save, requests } = await setup(t)
  for (const id of ['buddy', 'workbuddy']) {
    const raw = { uid: 'alice-' + id, nickname: '旧昵称', domain: id === 'buddy' ? 'www.codebuddy.cn' : 'www.workbuddy.ai',
      accessToken: 'mock-only-one', refreshToken: 'mock-only-refresh', enterpriseId: 'org' }
    const a = await add(raw, id)
    const view = await open(a)
    assert.equal(view.kind, 'login')
    assert.doesNotMatch(JSON.stringify(view), /mock-only|refreshToken|extras/)
    const alias = await save(view, { nickname: '测试别名' })
    assert.equal(alias.status, 200)
    assert.deepEqual(await a.read(), a.c)
    for (const invalid of [{ apiKey: 'abc' }, { model: 'gpt' }, { credential: JSON.stringify([raw]) },
      { credential: JSON.stringify({ ...raw, uid: 'bob' }) },
      { credential: JSON.stringify({ ...raw, realm: id === 'buddy' ? 'global' : 'cn' }) },
      { credential: '{"accessToken":"mock-only-json"}' }]) {
      const err = await save(alias.body, invalid)
      assert.equal(err.status, 400)
      assert.doesNotMatch(err.raw, /mock-only/)
    }
    const patch = { credential: JSON.stringify({ ...raw, accessToken: 'mock-only-two' }) }
    await a.pool.putCredential(a.uid, { ...a.c, accessToken: 'mock-only-renew' }, Date.now())
    assert.equal((await save(alias.body, patch)).status, 409)
    assert.equal((await a.read()).accessToken, 'mock-only-renew')
    const ok = await save(await open(a), patch)
    assert.equal(ok.status, 200)
    assert.equal(ok.body.nickname, '测试别名')
    assert.equal((await a.read()).accessToken, 'mock-only-two')
    assert.equal((await a.read()).extras.enterpriseId, 'org')
  }
  assert.deepEqual(requests, [])
})

test('原生 Key 渠道保留原账号编号及附加字段，拒绝错填其他渠道的凭据', async t => {
  const { add, open, save, requests } = await setup(t)
  for (const [id, prefix] of [['modelscope', 'ms-'], ['opencode', 'sk-'], ['gemini', 'AIzaSy']] as const) {
    const a = await add(prefix + 'A'.repeat(35), id)
    const view = await open(a)
    assert.equal((await save(view, { apiKey: 'not-a-token' })).status, 400)
    const ok = await save(view, { apiKey: prefix + 'B'.repeat(35), nickname: '新名字' })
    assert.equal(ok.status, 200, ok.raw)
    assert.equal((await a.read()).uid, a.c.uid)
    assert.equal((await a.read()).accessToken, prefix + 'B'.repeat(35))
    assert.deepEqual((await a.read()).extras, a.c.extras)
    if (id === 'modelscope') assert.equal((await save(ok.body, { region: 'intl' })).status, 400)
  }
  assert.deepEqual(requests, [])
})

test('密文落库后若账号写入失败，缓存和 SQLite 均维持原值，已删除账号不被旧表单复活', async t => {
  const { runtime, add, open, save } = await setup(t)
  const a = await add()
  const view = await open(a)
  runtime.db.exec("CREATE TRIGGER prevent_update BEFORE UPDATE ON accounts BEGIN SELECT RAISE(ABORT, 'test'); END")
  const res = await save(view, { nickname: '不能保存', apiKey: 'mock-only-failed' })
  assert.equal(res.status, 500)
  assert.doesNotMatch(res.raw, /mock-only/)
  assert.deepEqual(await open(a), view)
  assert.deepEqual(await a.read(), a.c)
  runtime.db.exec('DROP TRIGGER prevent_update')
  await a.pool.removeCredential(a.uid)
  await a.pool.removeAccount(a.uid)
  assert.equal((await save(view, { nickname: '回写' })).status, 404)
  assert.equal(await a.pool.getAccount(a.uid), undefined)
})

test('本地到云端和云端到本地的编辑保持同一记录，两端独立计数，改默认模型不清除登录异常', async t => {
  const local = await setup(t)
  const cloud = await setup(t, true)
  const a = await local.add()
  const b = await cloud.add()
  const only = async (p: typeof a.pool) => ({ ['account:' + a.uid]: (await p.syncRead())['account:' + a.uid] })
  let base = (await propose(await only(a.pool))).head
  async function exchange() {
    const before = await only(a.pool)
    const proposal = await propose(before, base)
    const { apply, reply } = await reconcile(await only(b.pool), proposal)
    assert.equal(reply.conflicts, 0)
    assert.ok(await b.pool.syncApply(apply))
    const back = await accept(before, proposal, reply)
    assert.ok(await a.pool.syncApply(back))
    base = reply.head
    assert.deepEqual(await only(a.pool), await only(b.pool))
  }
  const delayed = await cloud.open(b)
  await b.pool.upsertAccount({ ...(await b.pool.getAccount(b.uid))!, successCount: 90, needsRelogin: true, authFailStreak: 1 }, Date.now())
  assert.equal((await local.save(await local.open(a), { nickname: '本地编辑', model: 'picked', models: ['picked', 'second'] })).status, 200)
  await exchange()
  assert.equal((await cloud.open(b)).model, 'picked')
  assert.deepEqual((await cloud.open(b)).models, ['picked', 'second'])
  assert.equal((await b.pool.getAccount(b.uid))?.needsRelogin, true)
  assert.equal((await cloud.save(delayed, { model: 'stale' })).status, 409)
  assert.equal((await cloud.save(await cloud.open(b), { model: 'another', models: ['another', 'picked'], apiKey: 'mock-only-newkey' })).status, 200)
  await exchange()
  assert.equal((await local.open(a)).model, 'another')
  assert.deepEqual((await local.open(a)).models, ['another', 'picked'])
  assert.equal((await a.read()).accessToken, 'mock-only-newkey')
  assert.equal((await b.pool.getAccount(b.uid))?.successCount, 90)
  assert.equal((await a.pool.getAccount(a.uid))?.successCount, 31)
  assert.equal((await b.pool.getAccount(b.uid))?.needsRelogin, undefined)
  await exchange()
})

test('修改后的账号探测使用当前行的新 Key 和默认模型，不受同组其他指定账号影响', async t => {
  const { add, open, save, call } = await setup(t)
  const a = await add()
  const b = await add(second)
  await b.pool.setPin(b.uid, 'only')
  const result = await save(await open(a), { apiKey: 'mock-only-replaced', model: 'edited-model', baseUrl: 'https://changed.example/v1' })
  assert.equal(result.status, 200)
  const sent: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init)
    if (req.method === 'GET') return Response.json({ data: [{ id: 'edited-model' }] })
    sent.push([req.url, req.headers.get('authorization'), (await req.json() as any).model].join('|'))
    const chunks = [{ delta: { content: 'OK' } }, { delta: {}, finish_reason: 'stop' }]
      .map(part => 'data: ' + JSON.stringify({ id: 'a', model: 'edited-model', choices: [{ index: 0, ...part }] }) + '\n\n').join('')
    return new Response(chunks + 'data: [DONE]\n\n', { headers: { 'content-type': 'text/event-stream' } })
  }) as typeof fetch
  const probe = await call('/admin/accounts/probe', { realm: 'cn', uid: a.uid })
  assert.equal(probe.status, 200)
  assert.deepEqual(sent, ['https://changed.example/v1/chat/completions|Bearer mock-only-replaced|edited-model'], probe.raw)
  assert.equal((await b.pool.getPins())[provider]?.uid, b.uid)
})

test('编辑只查选中端点，换 Key 时旧目录晚到也不能污染新目录或路由', async t => {
  const { add, call, open, save } = await setup(t)
  const a = await add()
  await add({ ...second, baseUrl: 'https://unrelated.example/v1' })
  const url = '/admin/providers/models?provider=' + provider + '&realm=cn&account=' + encodeURIComponent(a.uid)
  const reads: string[] = []
  let release!: () => void
  let announce!: () => void
  const started = new Promise<void>(resolve => { announce = resolve })
  const gate = new Promise<void>(resolve => { release = resolve })
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init)
    reads.push(req.url)
    assert.equal(req.method, 'GET')
    assert.equal(req.url, first.baseUrl + '/models')
    const old = req.headers.get('authorization') === 'Bearer ' + first.apiKey
    if (old) { announce(); await gate }
    return Response.json({ data: [{ id: old ? 'previous' : 'current' }] })
  }) as typeof fetch
  const late = call(url)
  await started
  const result = await save(await open(a), { apiKey: 'mock-only-updated', model: 'current' })
  assert.equal(result.status, 200)
  const actual = await call(url)
  release()
  await late
  assert.equal(actual.status, 200, actual.raw)
  assert.deepEqual(actual.body.models.map((m: { id: string }) => m.id), ['current'])
  assert.equal(actual.body.models[0].accounts[0].assigned, true)
  assert.doesNotMatch(actual.raw, /mock-only|unrelated\.example/)
  assert.deepEqual((await call(url)).body, actual.body)
  assert.deepEqual(reads, [first.baseUrl + '/models', first.baseUrl + '/models'])
  const list = (await import('../src/providers/openai-compatible.js')).listModels
  assert.deepEqual((await list(await a.read(), AbortSignal.timeout(2000))).map(m => m.id), ['current'])
  assert.equal((await call(url.replace('realm=cn', 'realm=global'))).body.models.length, 0)
  globalThis.fetch = (async () => Response.json({ error: { message: 'mock-only-updated' } }, { status: 401 })) as typeof fetch
  const failed = await call(url + '&refresh=1')
  assert.equal(failed.status, 502)
  assert.doesNotMatch(failed.raw, /mock-only|current/)
})

test('同一端点同一 Key 导入多个模型，去重、保留停用及计数，只在编辑时移除既有选择', async t => {
  const { add, call, open, save, requests } = await setup(t)
  const a = await add()
  const old = await open(a)
  assert.deepEqual(old.models, [first.model])
  const state = (await a.pool.getAccount(a.uid))!
  await a.pool.upsertAccount({ ...state, disabled: true }, Date.now())
  const another = 'vendor/demo:free'
  const data = { ...first, provider, label: '新标签', model: another, models: ['new', ' new ', another, another] }
  const result = await call('/admin/import', data)
  assert.equal(result.status, 200, result.raw)
  assert.doesNotMatch(result.raw, /mock-only/)
  assert.equal(result.body.imported[0].uid, a.uid)
  const view = await open(a)
  assert.equal(view.nickname, first.label)
  assert.deepEqual(view.models, [first.model, 'new', another])
  assert.equal(view.model, another)
  const after = (await a.pool.getAccount(a.uid))!
  assert.equal(after.disabled, true)
  assert.equal(after.successCount, 31)
  assert.equal((await call('/admin/import', data)).status, 200)
  assert.equal((await call('/admin/import', { ...first, provider, model: '' })).status, 200)
  assert.deepEqual(await open(a), view)
  assert.equal((await save(old, { models: ['stale'], model: 'stale' })).status, 409)
  assert.equal((await save(view, { model: 'new' })).status, 200)
  const changed = await open(a)
  assert.deepEqual(changed.models, view.models)
  assert.equal(changed.model, 'new')
  const one = await save(changed, { models: ['new'] })
  assert.equal(one.status, 200)
  assert.deepEqual(one.body.models, ['new'])
  assert.equal((await a.read()).extras.preferredModels, undefined)
  const cleared = await save(one.body, { model: '', models: [] })
  assert.equal(cleared.status, 200)
  assert.deepEqual(cleared.body.models, [])
  assert.equal(cleared.body.model, '')
  assert.equal((await a.read()).accessToken, first.apiKey)
  assert.equal((await a.pool.listCredentialUids()).length, 1)
  assert.deepEqual(requests, [])
})

test('模型列表必须含默认值，拒绝自动别名、无效字段、密钥和跨类型写入', async t => {
  const { add, call, save, open } = await setup(t)
  const a = await add()
  const saved = await open(a)
  for (const models of [false, null, [], [false], ['other'], ['demo', ''], ['demo', 1], ['demo', 'x\nx'],
    ['demo', 'auto'], ['demo', 'openai-compatible/wrong'], ['demo', first.apiKey], ['demo', 'x'.repeat(513)]]) {
    const rejected = await save(saved, { model: 'demo', models })
    assert.equal(rejected.status, 400, rejected.raw)
    assert.doesNotMatch(rejected.raw, /mock-only/)
    const imported = await call('/admin/import', { ...first, provider, model: 'demo', models })
    assert.equal(imported.status, 422, imported.raw)
    assert.doesNotMatch(imported.raw, /mock-only/)
  }
  assert.deepEqual(await open(a), saved)
  assert.equal((await save(saved, { model: '', models: ['x', 'y'] })).status, 400)
  const raw = { ...second, provider, model: 'other', models: ['demo', 'other'] }
  const created = await call('/admin/import', raw)
  assert.equal(created.status, 200, created.raw)
  const actual = await open(created.body.imported[0])
  assert.equal(actual.model, 'other')
  assert.deepEqual(actual.models, ['demo', 'other'])
  const other = await add({ uid: 'buddy-auth', accessToken: 'mock-buddy-auth', refreshToken: 'mock-buddy-refresh', realm: 'cn' }, 'buddy')
  assert.equal((await save(await open(other), { models: ['another'] })).status, 400)
})

test('豆包余额查询无明细不记为 0、不抹去快照，真正零额度正常采样，面板可区分', async t => {
  const { add, call } = await setup(t)
  const row = await add('sessionid=mock-doubao-work-test', 'doubaowork')
  let remain: number | undefined
  const paths: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init)
    const url = new URL(req.url)
    assert.equal(req.redirect, 'manual')
    assert.equal(url.origin, 'https://www.doubao.com')
    paths.push(url.pathname)
    const data = url.pathname.includes('/quota/summary/') && remain !== undefined
      ? { window_limit_section: { window_limit_groups: [{ window_limits: [{ remain_amount: remain }] }] } } : {}
    return Response.json({ code: 0, data })
  }) as typeof fetch
  const refresh = async () => {
    const result = await call('/admin/accounts/balance', { realm: row.realm, uid: row.uid })
    assert.equal(result.status, 200, result.raw)
    assert.doesNotMatch(result.raw, /mock-doubao|sessionid|Invalid redirect/)
    const info = result.body.results[0]
    assert.equal(info.ok, true)
    return info
  }
  const panel = async () => (await call('/admin/accounts?realm=' + row.realm)).body.accounts[0]
  remain = 88
  assert.equal((await refresh()).credits, 88)
  const before = await row.pool.getAccount(row.uid)
  assert.equal(before?.samples.length, 1)
  remain = undefined
  const empty = await refresh()
  assert.equal(empty.credits, undefined)
  assert.match(empty.note, /没有返回/)
  assert.equal((await panel()).balanceStatus, 'unreported')
  const missing = await row.pool.getAccount(row.uid)
  assert.equal(missing?.credits, 88)
  assert.deepEqual(missing?.samples, before?.samples)
  remain = 0
  assert.equal((await refresh()).credits, 0)
  const zero = await row.pool.getAccount(row.uid)
  assert.equal(zero?.balanceUnavailableAt, undefined)
  assert.equal(zero?.credits, 0)
  assert.equal(zero?.samples.at(-1)?.credits, 0)
  assert.equal((await panel()).balanceStatus, 'known')
  assert.ok(paths.includes('/alice/commerce/sale/subscription/quota/summary/'))
  assert.equal(paths.some(p => /checkin|completion/.test(p)), false)
})

test('原生 Key 多选只在本供应商内命中，auto 取对应默认项，仍接受手动指定及未勾选的模型', async t => {
  const { add, call, save, open, key } = await setup(t)
  const sent: string[] = []
  const gets: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init)
    const token = req.headers.get('authorization') ?? ''
    if (req.method === 'GET') {
      gets.push(token)
      return Response.json({ data: [{ id: 'gemini-2.5-flash' }, { id: 'gemini-2.5-pro' }] })
    }
    const body = await req.json() as { model: string }
    sent.push(token + '|' + body.model)
    const chunks = [{ delta: { content: 'OK' } }, { delta: {}, finish_reason: 'stop' }]
      .map(part => 'data: ' + JSON.stringify({ id: 'a', model: body.model, choices: [{ index: 0, ...part }] }) + '\n\n').join('')
    return new Response(chunks + 'data: [DONE]\n\n', { headers: { 'content-type': 'text/event-stream' } })
  }) as typeof fetch
  for (const [id, prefix, firstId, extraId] of [
    ['modelscope', 'ms-', 'Qwen/Qwen3-8B', 'Qwen/Qwen3-32B'],
    ['opencode', 'sk-', 'small-a', 'small-b'],
    ['gemini', 'AIzaSy', 'gemini-2.5-flash', 'gemini-2.5-pro'],
  ] as const) {
    const one = await add(prefix + 'A'.repeat(35), id)
    const two = await add(prefix + 'B'.repeat(35), id)
    const view = await open(two)
    assert.deepEqual(view.models, [])
    assert.equal(view.model, '')
    const saved = await save(view, { models: [firstId, extraId], model: firstId })
    assert.equal(saved.status, 200, saved.raw)
    assert.deepEqual((await open(two)).models, [firstId, extraId])
    assert.equal((await two.read()).accessToken, two.c.accessToken)
    const again = await call('/admin/import', { provider: id, accounts: [two.c.accessToken] })
    assert.equal(again.status, 200, again.raw)
    assert.deepEqual((await open(two)).models, [firstId, extraId])
    if (id === 'gemini') {
      const url = '/admin/providers/models?provider=gemini&realm=' + two.realm + '&account=' + encodeURIComponent(two.uid)
      const rows = await call(url)
      assert.equal(rows.status, 200)
      assert.deepEqual(rows.body.models.map((m: { id: string }) => m.id), [firstId, extraId])
      assert.deepEqual(gets, ['Bearer ' + two.c.accessToken])
      assert.doesNotMatch(rows.raw, /AIzaSy|Bearer/)
    }
    await one.pool.setPin(one.uid, 'prefer')
    const chat = async (model: string) => call('/v1/chat/completions', {
      model: id + '/' + model, stream: false, messages: [{ role: 'user', content: 'mock' }],
    }, key)
    const target = await chat(extraId)
    assert.equal(target.status, 200, target.raw)
    assert.equal(sent.at(-1), 'Bearer ' + two.c.accessToken + '|' + extraId)
    const auto = await chat('auto')
    assert.equal(auto.status, 200, auto.raw)
    assert.equal(sent.at(-1), 'Bearer ' + two.c.accessToken + '|' + firstId)
    const unselected = await chat('other')
    assert.equal(unselected.status, 200, unselected.raw)
    assert.equal(sent.at(-1), 'Bearer ' + one.c.accessToken + '|other')
    await one.pool.setDisabledModels(id, [firstId])
    assert.equal((await chat('auto')).status, 403)
    await one.pool.setPin(one.uid, 'only')
    assert.equal((await chat(extraId)).status, 200)
    assert.equal(sent.at(-1), 'Bearer ' + one.c.accessToken + '|' + extraId)
  }
  assert.equal(sent.length, 12)
})
