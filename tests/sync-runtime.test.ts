// 所有请求都直接交给本进程的 Worker，两个内存数据库使用不同的加密密钥。
import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import worker from '../src/index.js'
import { createNodeRuntime } from '../src/server/env.js'
import { hasReplica, pairOnce, readPeer, startReplica, syncOnce } from '../src/server/sync.js'
import { generateApiKey, hashApiKey, keyPrefix } from '../src/store/apikeys.js'
import { PEER_PATH } from '../src/sync/transport.js'
import { registerTestAdmin, issueTestSession } from './session-fixture.js'

function replica() {
  const runtime = createNodeRuntime(':memory:')
  runtime.env.CREDENTIAL_KEY = randomBytes(32).toString('base64url')
  return {
    ...runtime,
    cn: runtime.accountPoolNamespace.get('cn'),
    global: runtime.accountPoolNamespace.get('global'),
  }
}

function pair(t: TestContext) {
  const left = replica()
  const right = replica()
  t.after(() => { left.db.close(); right.db.close() })
  const peer = { origin: 'https://replica.invalid', secret: randomBytes(32).toString('base64url') }
  right.env.FLR_SYNC_SECRET = peer.secret
  async function request(req: Request) {
    const jobs: Promise<unknown>[] = []
    const ctx = { waitUntil(job: Promise<unknown>) { jobs.push(job) }, passThroughOnException() {} } as unknown as ExecutionContext
    const reply = await worker.fetch(req, right.env, ctx)
    await Promise.all(jobs)
    return reply
  }
  const send: typeof fetch = async (url, init) => request(new Request(url, init))
  const sync = (preview = false) => syncOnce(left, peer, preview, send)
  return { left, right, peer, request, send, sync }
}

type Pool = ReturnType<typeof replica>['cn']
async function account(pool: Pool, uid: string, nickname: string, realm = 'cn') {
  const provider = realm === 'cn' ? 'buddy' : 'workbuddy'
  await pool.createAccount({ uid, nickname, provider, realm }, Date.now())
  await pool.putCredential(uid, { uid, provider, accessToken: 'test-token-' + nickname }, Date.now())
}
async function key(pool: Pool, name: string) {
  const value = generateApiKey()
  return pool.addApiKey({ name, hash: await hashApiKey(value), prefix: keyPrefix(value) })
}

test('首次预览不改配置，合并以本地为准，保留两边独有的账号、模型设置和子密钥', async t => {
  const { left, right, sync } = pair(t)
  await account(left.cn, 'same', 'local')
  await account(right.cn, 'same', 'cloud')
  await account(left.cn, 'left', 'left')
  await account(right.global, 'right', 'right', 'global')
  const a = await key(left.cn, 'local')
  const b = await key(right.cn, 'cloud')
  await left.cn.setDisabledModels('buddy', ['local-model'])
  await right.cn.setDisabledModels('buddy', ['cloud-model'])
  await right.global.setDisabledModels('workbuddy', ['unique-model'])
  await right.cn.setPin('same', 'only')
  const pools = [left.cn, right.cn, left.global, right.global]
  const snapshots = () => Promise.all(pools.map(pool => pool.syncRead()))
  const original = await snapshots()
  await sync(true)
  assert.deepEqual(await snapshots(), original)
  await sync()
  for (const node of [left, right]) {
    assert.equal((await node.cn.getAccount('same'))?.nickname, 'local')
    assert.equal((await node.cn.getAccount('left'))?.nickname, 'left')
    assert.equal((await node.global.getAccount('right'))?.nickname, 'right')
    assert.deepEqual(await node.cn.getDisabledModels('buddy'), ['local-model'])
    assert.deepEqual(await node.global.getDisabledModels('workbuddy'), ['unique-model'])
    assert.deepEqual(await node.cn.getPins(), { buddy: { uid: 'same', mode: 'only' } })
    assert.equal((await node.cn.findApiKeyByHash(a.hash))?.id, a.id)
    assert.equal((await node.cn.findApiKeyByHash(b.hash))?.id, b.id)
    assert.deepEqual(await node.cn.getCredential('same'), { uid: 'same', provider: 'buddy', accessToken: 'test-token-local' })
    const stored = node.db.prepare('SELECT ciphertext FROM credentials WHERE uid = ?').get('same')
    assert.ok(stored && !String(stored.ciphertext).includes('test-token-local'))
  }
  const merged = await snapshots()
  assert.deepEqual(merged[0], merged[1])
  assert.deepEqual(merged[2], merged[3])
  await sync()
  assert.deepEqual(await snapshots(), merged)
})

test('离线修改可补同步，账号、模型路由和密钥双向增删，额度配置共享但计数分开', async t => {
  const { left, right, peer, sync } = pair(t)
  await sync()
  await account(left.cn, 'a', 'added')
  const k = await key(right.cn, 'client')
  await left.cn.setRoutingConfig({ maxRetries: 2 })
  await sync()
  await left.cn.recordApiKeyUse({ id: k.id, ip: '127.0.0.1', model: 'm', input: 11, output: 4 })
  await left.cn.updateApiKey(k.id, { limits: { ...k.limits, provider: 'buddy', models: ['m'], maxRequests: 5 } })
  await right.cn.setRoutingConfig({ maxRetries: 8 })
  await right.cn.putCredential('a', { uid: 'a', accessToken: 'rotated' }, Date.now())
  await assert.rejects(syncOnce(left, peer, false, async () => { throw new Error('offline') }))
  assert.equal((await left.cn.getRoutingConfig()).maxRetries, 2)
  assert.equal((await right.cn.findApiKeyByHash(k.hash))?.limits.maxRequests, 0)
  await sync()
  assert.equal((await left.cn.getRoutingConfig()).maxRetries, 8)
  assert.deepEqual(await left.cn.getCredential('a'), { uid: 'a', accessToken: 'rotated' })
  const remoteKey = await right.cn.findApiKeyByHash(k.hash)
  assert.equal(remoteKey?.limits.maxRequests, 5)
  assert.equal(remoteKey?.limits.provider, 'buddy')
  assert.deepEqual(remoteKey?.limits.models, ['m'])
  assert.equal(remoteKey?.lastUsedAt, 0)
  assert.equal((await right.cn.getApiKeyUsage(k.id)).requests, 0)
  await right.cn.recordApiKeyUse({ id: k.id, ip: '::1', model: 'm', input: 19, output: 1 })
  const value = generateApiKey()
  const hash = await hashApiKey(value)
  await right.cn.updateApiKey(k.id, { hash, prefix: keyPrefix(value), enabled: false })
  await left.cn.setAccountDisabled('a', true, Date.now())
  await sync()
  assert.equal((await right.cn.getAccount('a'))?.disabled, true)
  assert.equal(await left.cn.findApiKeyByHash(k.hash), undefined)
  assert.equal((await left.cn.findApiKeyByHash(hash))?.enabled, false)
  assert.equal((await left.cn.getApiKeyUsage(k.id)).inputTokens, 11)
  assert.equal((await right.cn.getApiKeyUsage(k.id)).inputTokens, 19)
  await left.cn.removeApiKey(k.id)
  await right.cn.removeCredential('a')
  await right.cn.removeAccount('a')
  await sync()
  await sync()
  for (const node of [left, right]) {
    assert.equal(await node.cn.getAccount('a'), undefined)
    assert.equal(await node.cn.getCredential('a'), undefined)
    assert.equal(await node.cn.findApiKeyByHash(hash), undefined)
    assert.equal((await node.cn.getApiKeyUsage(k.id)).requests, 0)
  }
})

test('已提交但丢失响应时，重试不会创建重复子密钥或把云端的新配置退回旧值', async t => {
  const { left, right, peer, send, sync } = pair(t)
  await sync()
  const k = await key(left.cn, 'waiting')
  await right.cn.setDisabledModels('buddy', ['new'])
  await assert.rejects(syncOnce(left, peer, false, async (url, init) => {
    const res = await send(url, init)
    assert.equal(res.status, 200)
    await res.body?.cancel()
    throw new Error('response lost')
  }), /response lost/)
  assert.equal((await right.cn.findApiKeyByHash(k.hash))?.id, k.id)
  await sync()
  assert.deepEqual(await left.cn.getDisabledModels('buddy'), ['new'])
  assert.equal((await right.cn.listApiKeys()).length, 1)
})

test('服务间通道拒绝重放、错误配对和面板令牌，未登录不能读取同步状态', async t => {
  const { left, right, peer, send, request } = pair(t)
  await account(left.cn, 'private', 'private')
  const token = await registerTestAdmin(right.env)
  const url = peer.origin + PEER_PATH
  const status = peer.origin + '/admin/sync/status'
  assert.equal((await request(new Request(status))).status, 401)
  const headers = { authorization: 'Bearer ' + token, 'content-type': 'application/json' }
  assert.equal((await request(new Request(url, { method: 'POST', body: '{}', headers }))).status, 401)
  await assert.rejects(syncOnce(left, { ...peer, secret: 'wrong'.repeat(10) }, false, send))
  assert.equal(await right.cn.getAccount('private'), undefined)
  await syncOnce(left, peer, false, async (target, init) => {
    const payload = new Request(target, init)
    assert.equal(payload.url, url)
    assert.doesNotMatch(await payload.clone().text(), /test-token-private/)
    const reply = await request(payload.clone())
    assert.equal(reply.status, 200)
    assert.equal((await request(payload)).status, 409)
    return reply
  })
  const info = await request(new Request(status, { headers }))
  assert.equal(info.status, 200)
  const text = await info.text()
  assert.doesNotMatch(text, /test-token-private|account:private/)
  assert.ok(!text.includes(peer.secret))
  assert.equal(JSON.parse(text).role, 'cloud')
})

test('模型映射、供应商排序、安全覆盖和积分锁传播后，已读取的配置缓存也应更新', async t => {
  const { left, right, sync } = pair(t)
  const providers = { order: ['buddy', 'croli'], disabled: ['croli'] }
  await account(right.cn, 'a', 'account')
  await right.cn.setAccountSafety('a', { sessionTrace: false })
  await right.cn.setProviderSettings(providers)
  await right.global.setPermanentLock('workbuddy', true)
  await left.cn.getUnifiedModelsConfig()
  await left.cn.getSafetyConfig()
  await right.cn.setSafetyConfig({ maxContextMessages: 63 })
  const unified = await right.cn.setUnifiedModelsConfig({
    enabled: true,
    rules: [{ alias: 'fast-coder', targets: { buddy: 'deepseek-v4.1-flash' } }],
  })
  await sync()
  assert.deepEqual(await left.cn.getUnifiedModelsConfig(), unified)
  assert.equal((await left.cn.getSafetyConfig()).maxContextMessages, 63)
  assert.equal((await left.cn.getAccount('a'))?.safetyOverride?.sessionTrace, false)
  assert.deepEqual(await left.cn.getProviderSettings(), providers)
  assert.deepEqual(await left.global.getPermanentLocks(), { workbuddy: true })
  await left.cn.setAccountSafety('a', { sessionTrace: null })
  await left.cn.setUnifiedModelsConfig(null)
  await left.global.setPermanentLock('workbuddy', false)
  await sync()
  assert.deepEqual(await right.cn.getUnifiedModelsConfig(), { enabled: false, rules: [] })
  assert.equal((await right.cn.getAccount('a'))?.safetyOverride?.sessionTrace, undefined)
  assert.deepEqual(await right.global.getPermanentLocks(), {})
})

test('下行响应期间发生本地删除，拒绝旧写入，重试继续保留吊销结果', async t => {
  const { left, right, peer, send, sync } = pair(t)
  const k = await key(left.cn, 'before')
  await sync()
  await right.cn.updateApiKey(k.id, { name: 'after' })
  await assert.rejects(syncOnce(left, peer, false, async (url, init) => {
    const res = await send(url, init)
    await left.cn.removeApiKey(k.id)
    return res
  }))
  assert.equal(await left.cn.findApiKeyByHash(k.hash), undefined)
  await sync()
  assert.equal(await right.cn.findApiKeyByHash(k.hash), undefined)
})

test('配对信息加密存储，摘要基线不含原始凭据，禁止将不完整导入当作删除', async t => {
  const { left, right, sync, peer } = pair(t)
  assert.equal(hasReplica(left.db), false)
  await assert.rejects(pairOnce(left, { ...peer, origin: 'http://example.invalid' }))
  await pairOnce(left, peer)
  assert.equal(hasReplica(left.db), true)
  assert.deepEqual(await readPeer(left), peer)
  await assert.rejects(pairOnce(left, { ...peer, secret: randomBytes(32).toString('base64url') }))
  await account(left.cn, 'a', 'protected')
  await sync()
  const stored = JSON.stringify(left.db.prepare('SELECT value FROM system_kv').all())
  assert.ok(!stored.includes(peer.secret))
  assert.ok(!stored.includes('test-token-protected'))
  await left.cn.removeCredential('a')
  await assert.rejects(sync())
  assert.equal((await right.cn.getAccount('a'))?.nickname, 'protected')
  await left.cn.putCredential('a', { uid: 'a', accessToken: 'fixed' }, Date.now())
  await sync()
  assert.deepEqual(await right.cn.getCredential('a'), { uid: 'a', accessToken: 'fixed' })
})

test('本地启动自动拉取，面板新增子密钥会唤醒同步，无须人工触发', async t => {
  const { left, right, peer, send } = pair(t)
  await pairOnce(left, peer)
  await account(right.cn, 'cloud', 'account')
  const token = await registerTestAdmin(left.env)
  t.mock.method(globalThis, 'fetch', send)
  let invalidations = 0
  const local = startReplica(left, () => { invalidations++ })
  left.env.LOCAL_SYNC = local
  try {
    async function waitForSync() {
      const until = Date.now() + 3_000
      while (local.state === 'pending' && Date.now() < until) {
        await new Promise(resolve => setTimeout(resolve, 10))
      }
      assert.equal(local.state, 'ok')
      assert.ok(local.lastSuccessAt > 0)
    }
    await waitForSync()
    assert.equal(invalidations, 1)
    assert.equal((await left.cn.getAccount('cloud'))?.nickname, 'account')
    const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext
    const created = await worker.fetch(new Request('http://localhost/admin/apikeys', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'wake' }),
    }), left.env, ctx)
    assert.equal(created.status, 200)
    const { key: value } = await created.json() as { key: string }
    await waitForSync()
    assert.equal((await right.cn.findApiKeyByHash(await hashApiKey(value)))?.name, 'wake')
    assert.equal(await right.cn.getPanelAuth(), undefined)
  } finally {
    local.stop()
  }
})

test('上行等待响应时的新编辑下轮继续发送，云端在收到共同基线前不报告已同步', async t => {
  const { left, right, peer, send, sync, request } = pair(t)
  const token = await registerTestAdmin(right.env)
  const status = async () => {
    const res = await request(new Request(peer.origin + '/admin/sync/status', {
      headers: { authorization: 'Bearer ' + token },
    }))
    return (await res.json() as {state:string}).state
  }
  await sync(true)
  assert.equal(await status(), 'offline')
  await sync()
  await sync()
  assert.equal(await status(), 'ok')
  await left.cn.setDisabledModels('buddy', ['first'])
  await syncOnce(left, peer, false, async (url, init) => {
    const reply = await send(url, init)
    await left.cn.setDisabledModels('buddy', ['second'])
    return reply
  })
  assert.equal(await status(), 'pending')
  await sync()
  assert.deepEqual(await right.cn.getDisabledModels('buddy'), ['second'])
  await sync()
  assert.equal(await status(), 'ok')
})

test('国际版回退开关保留旧默认值，关闭与重开都能同步至另一个节点', async t => {
  const { left, right, sync, request, peer } = pair(t)
  const token = await registerTestAdmin(right.env)
  assert.equal((await left.cn.getRoutingConfig()).intlToCnFailover, true)
  await sync()
  const res = await request(new Request(peer.origin + '/admin/config/routing', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ intlToCnFailover: false }),
  }))
  assert.equal(res.status, 200)
  await sync()
  for (const pool of [left.cn, left.global, right.cn, right.global]) {
    assert.equal((await pool.getRoutingConfig()).intlToCnFailover, false)
  }
  await left.cn.setRoutingConfig({ intlToCnFailover: true })
  await sync()
  assert.equal((await right.cn.getRoutingConfig()).intlToCnFailover, true)
})

test('ZCode 套餐与领取只接受面板会话，验证页、禁用和输入边界隔离', async t => {
  const { right, request, peer } = pair(t)
  const { token, key } = await issueTestSession(right.env)
  const claim = { uid: 'zcode:demo', planId: 'sample', captchaVerifyParam: 'test-only' }
  const call = (auth: string, body?: object) => request(new Request(
    peer.origin + '/admin/providers/zcode/' + (body ? 'claim' : 'plans?uid=zcode%3Ademo'), {
      method: body ? 'POST' : 'GET',
      headers: { 'content-type':'application/json', ...(auth ? { authorization:'Bearer ' + auth } : {}) },
      ...(body ? {body: JSON.stringify(body)} : {}),
    }))
  for (const who of ['', key]) {
    assert.equal((await call(who)).status, 401)
    assert.equal((await call(who,claim)).status, 401)
  }
  assert.equal((await call(token)).status, 404)
  for (const bad of [{realm:'other'}, {captchaRegion:'other'}, {captchaVerifyParam:'a\nb'}, {captchaVerifyParam:'x'.repeat(32769)}]) {
    assert.equal((await call(token, {...claim,...bad})).status, 400)
  }
  await right.cn.createAccount({ uid:claim.uid, realm:'cn', provider:'zcode', nickname:'test' },Date.now())
  await right.cn.setAccountDisabled(claim.uid,true,Date.now())
  assert.equal((await call(token,claim)).status,409)
  const captcha = await request(new Request(peer.origin + '/zcode-captcha'))
  assert.equal(captcha.status,200)
  assert.match(captcha.headers.get('content-security-policy') ?? '', /sandbox allow-scripts;/)
  assert.doesNotMatch(await captcha.text(), /wb_panel_token/)
})
