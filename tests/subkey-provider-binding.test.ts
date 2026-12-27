/**
 * 子密钥「固定走某一家」（`limits.provider`，2026-12-12）。
 *
 * ## 缺陷（用户反馈）
 * 「导出 API Key 后 opus 5.5 无法使用，总是选择错误的账号」：客户端填裸模型名
 * `claude-opus-5.5`，裸名按既有规则回落到**默认供应商**（国内版），而模型只在 Croli 上
 * ⇒ 国内版没有、再容灾到国际版 ⇒ 11102。
 *
 * ## 本测试验证
 * 1. 纯函数：`normalizeApiKeyLimits` / `modelAllowed` / `splitBoundModelName`
 * 2. 真实 HTTP：
 *    - 管理接口：未知供应商 id 不能设为固定供应商（创建 / 更新都拦），且**不留下**无限制的密钥
 *    - 绑定后：裸名请求被送到绑定的那一家（而不是默认供应商 / 国际版）
 *    - 绑定后：写别家前缀、写 `aggregate/` ⇒ 403
 *    - 绑定后：非对话接口 ⇒ 403；`/v1/models` 只列该家
 *    - 未绑定的 Key 行为不变，旧环境变量不再提供调用权限
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'

import { defaultApiKeyLimits, modelAllowed, normalizeApiKeyLimits } from '../src/store/apikeys.js'
import { splitBoundModelName } from '../src/providers/types.js'
import { providerIds } from '../src/providers/index.js'
import { startServer } from '../src/server/index.js'

// ───────────────────────── 1. 纯函数 ─────────────────────────

test('固定供应商：normalizeApiKeyLimits 只收非空字符串并转小写，其余按「不限制」', () => {
  assert.equal(defaultApiKeyLimits().provider, '', '默认不绑定')
  assert.equal(normalizeApiKeyLimits({}).provider, '', '缺字段 = 不绑定')
  assert.equal(normalizeApiKeyLimits({ provider: ' Croli ' }).provider, 'croli', '去空格、转小写（供应商 id 全小写）')
  assert.equal(normalizeApiKeyLimits({ provider: '   ' }).provider, '', '纯空白 = 不绑定')
  assert.equal(normalizeApiKeyLimits({ provider: 123 }).provider, '', '非字符串按不绑定处理')
  assert.equal(normalizeApiKeyLimits(null).provider, '', '非对象按默认值')
})

test('固定供应商：modelAllowed 认得「<绑定的家>/<模型>」这种写法', () => {
  const rules = ['croli/claude-opus-5.5']
  assert.equal(modelAllowed('claude-opus-5.5', rules, 'croli'), true, '绑定后客户端可以发裸名，白名单写带前缀的完整 id 也要放行')
  assert.equal(modelAllowed('croli/claude-opus-5.5', rules, 'croli'), true, '完整 id 本来就匹配')
  assert.equal(modelAllowed('claude-sonnet-5', rules, 'croli'), false, '别的模型仍然拒绝')
  assert.equal(modelAllowed('claude-opus-5.5', rules), false, '未绑定时保持原规则：裸名不匹配带别家前缀的条目')
})

test('固定供应商：splitBoundModelName 的四类结果', () => {
  const ids = providerIds()
  assert.deepEqual(splitBoundModelName('claude-opus-5.5', 'croli', ids), { provider: 'croli', model: 'claude-opus-5.5' }, '裸名归到绑定的那一家')
  assert.deepEqual(splitBoundModelName('Croli/claude-opus-5.5', 'croli', ids), { provider: 'croli', model: 'claude-opus-5.5' }, '本家前缀大小写不敏感，剥掉前缀')
  assert.deepEqual(splitBoundModelName('buddy/glm-5.3-flash', 'croli', ids), { provider: 'buddy', model: 'glm-5.3-flash', conflict: 'buddy' }, '别家前缀 ⇒ conflict')
  assert.deepEqual(splitBoundModelName('deepseek/v3', 'croli', ids), { provider: 'croli', model: 'deepseek/v3' }, '非供应商前缀的斜杠名整串当模型名（与 splitModelName 同口径）')
})

// ───────────────────────── 2. 真实 HTTP ─────────────────────────

test('🔴 子密钥「固定走某一家」必须真的生效（且未绑定时行为不变）', async () => {
  const tmp = path.join(os.tmpdir(), `subkey-binding-${Date.now()}.db`)
  const originalApiKey = process.env.API_KEY
  const masterKey = `master-${randomBytes(12).toString('base64url')}`
  process.env.API_KEY = masterKey
  const originalLog = console.log
  console.log = () => {}
  const { server, runtime } = startServer({ port: 0, host: '127.0.0.1', databasePath: tmp, autoCron: false })
  await new Promise<void>((resolve) => {
    if (server.listening) resolve()
    else server.once('listening', () => resolve())
  })
  const addr = server.address()
  assert.ok(addr && typeof addr === 'object')
  const base = `http://127.0.0.1:${addr.port}`
  const jsonHeaders = { 'content-type': 'application/json' }

  /** 发请求并取回 { status, body }（body 尽量解析成 JSON）。 */
  const call = async (p: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) => {
    const res = await fetch(`${base}${p}`, { ...init, signal: AbortSignal.timeout(20_000) })
    const text = await res.text()
    let body: unknown = text
    try {
      body = JSON.parse(text)
    } catch {
      /* 非 JSON */
    }
    return { status: res.status, body }
  }
  const errorMessage = (body: unknown): string =>
    body !== null && typeof body === 'object' && 'error' in body
      ? String(((body as { error?: { message?: unknown } }).error ?? {}).message ?? '')
      : ''
  const chat = (key: string, p: string, model: string) =>
    call(p, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, ...jsonHeaders },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: 'hi' }], max_tokens: 8 }),
    })

  try {
    // 面板会话（管理面只认它，见 index.ts 的鉴权说明）
    const reg = await call('/admin/auth/register', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ username: 'binding-admin', password: randomBytes(12).toString('base64url') }),
    })
    const token = (reg.body as { token?: unknown } | null)?.token
    assert.equal(typeof token, 'string', `应能注册管理员并拿到会话：HTTP ${reg.status}`)
    const admin = { ...jsonHeaders, authorization: `Bearer ${String(token)}` }

    // ── 管理接口：未知供应商不能设为固定供应商 ──
    const bad = await call('/admin/apikeys', {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({ name: 'bad', limits: { provider: 'no-such-provider' } }),
    })
    assert.equal(bad.status, 400, '创建：未知的供应商 id 必须 400')
    assert.match(errorMessage(bad.body), /未知的供应商/)

    // 创建被拒后**不能**留下任何密钥（否则是一把明文从未发出、却真实可用的无限制密钥）
    const afterBad = await call('/admin/apikeys', { headers: admin })
    assert.equal(((afterBad.body as { keys?: unknown[] })?.keys ?? []).length, 0, '创建被拒后账号里不应残留密钥')

    // ── 创建三把 Key：绑定 Croli、未绑定 ──
    const create = async (name: string, limits: Record<string, unknown>): Promise<string> => {
      const r = await call('/admin/apikeys', { method: 'POST', headers: admin, body: JSON.stringify({ name, limits }) })
      const key = (r.body as { key?: unknown } | null)?.key
      assert.equal(typeof key, 'string', `${name}：应创建成功（HTTP ${r.status}）`)
      return String(key)
    }
    const bound = await create('opus-croli', { provider: 'croli' })
    const plain = await create('plain', {})

    // 面板视图要能看到绑定，用户才知道这把 Key 固定走哪一家
    const listed = await call('/admin/apikeys', { headers: admin })
    const views = (listed.body as { keys?: Array<{ name: string; limits: { provider: string } }> }).keys ?? []
    assert.equal(views.find((k) => k.name === 'opus-croli')?.limits.provider, 'croli', '列表回显绑定')
    assert.equal(views.find((k) => k.name === 'plain')?.limits.provider, '', '未绑定的 Key 回显空串')

    // ── 更新：未知供应商同样拒绝，且**不改动**原有绑定 ──
    const boundId = (listed.body as { keys?: Array<{ name: string; id: string }> }).keys?.find((k) => k.name === 'opus-croli')?.id ?? ''
    const badUpdate = await call('/admin/apikeys/update', {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({ id: boundId, limits: { provider: 'nope' } }),
    })
    assert.equal(badUpdate.status, 400, '更新：未知的供应商 id 必须 400')
    const stillBound = await chat(bound, '/v1/chat/completions', 'buddy/glm-5.3-flash')
    assert.equal(stillBound.status, 403, '被拒的更新不能生效：Key 仍固定走 Croli（别家前缀仍 403）')

    // ── 绑定后：裸名请求去绑定的那一家 ──
    // 本实例**没有任何账号**，所以每家都会如实报「没有可用账号」—— 报的是哪一家，
    // 就说明请求被路由到了哪一家。改动前裸名会落到默认供应商（国内版），再容灾到国际版。
    const bare = await chat(bound, '/v1/chat/completions', 'claude-opus-5.5')
    assert.equal(bare.status, 503, '没有 Croli 账号 ⇒ 503（不是 403，说明没有被拦截）')
    assert.match(errorMessage(bare.body), /croli/i, '裸名 claude-opus-5.5 必须被路由到绑定的 Croli')
    assert.doesNotMatch(errorMessage(bare.body), /国际版|国内版|CodeBuddy|WorkBuddy/, '不得再落到默认供应商或国际版')

    const ownPrefix = await chat(bound, '/v1/chat/completions', 'Croli/claude-opus-5.5')
    assert.equal(ownPrefix.status, 503, '显式写本家前缀（大小写不敏感）同样放行到 Croli')

    // ── 绑定后：别家前缀 / 聚合路由 ⇒ 403，并说明怎么改 ──
    const other = await chat(bound, '/v1/chat/completions', 'buddy/glm-5.3-flash')
    assert.equal(other.status, 403, '别家前缀必须 403（不能悄悄改道）')
    assert.match(errorMessage(other.body), /固定走.*Croli/, '错误里要点明这把 Key 固定走哪一家')
    assert.match(errorMessage(other.body), /croli\//, '错误里要给出可直接照抄的写法')

    const aggregate = await chat(bound, '/v1/chat/completions', 'aggregate/auto')
    assert.equal(aggregate.status, 403, '聚合路由会跨多家挑渠道，与「固定」矛盾 ⇒ 403')

    const webTool = await chat(bound, '/v1/chat/completions', 'wb-search')
    assert.equal(webTool.status, 403, '网页工具伪模型不经过任何供应商 ⇒ 403')

    // 临期前缀先剥掉再判供应商：不能因为多了个前缀就被当成「别的模型名」放过去
    const viaExpiring = await chat(bound, '/v1/chat/completions', 'expiring/buddy/glm-5.3-flash')
    assert.equal(viaExpiring.status, 403, '带 expiring/ 前缀时仍按剥掉前缀后的供应商判断')

    // ── 绑定 + 模型白名单同时设置（最常见的组合）──
    // 白名单里照抄目录里的完整 id `croli/claude-opus-5.5`，而客户端发的是裸名 —— 必须放行。
    const allowlisted = await create('opus-allowlist', { provider: 'croli', models: ['croli/claude-opus-5.5'] })
    const allowed = await chat(allowlisted, '/v1/chat/completions', 'claude-opus-5.5')
    assert.equal(allowed.status, 503, '裸名 + 白名单写完整 id：放行到 Croli（503 只是因为本实例没有账号）')
    assert.match(errorMessage(allowed.body), /croli/i)
    const notAllowed = await chat(allowlisted, '/v1/chat/completions', 'claude-sonnet-5')
    assert.equal(notAllowed.status, 403, '白名单之外的模型仍然被拒')
    assert.match(errorMessage(notAllowed.body), /不被允许使用模型/)

    // ── 三套协议都要生效 ──
    const responses = await call('/v1/responses', {
      method: 'POST',
      headers: { authorization: `Bearer ${bound}`, ...jsonHeaders },
      body: JSON.stringify({ model: 'claude-opus-5.5', input: 'hi' }),
    })
    assert.equal(responses.status, 503, 'Responses API：裸名同样路由到 Croli')
    assert.match(errorMessage(responses.body), /croli/i)

    const anthropicOther = await call('/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': bound, ...jsonHeaders },
      body: JSON.stringify({ model: 'buddy/glm-5.3-flash', max_tokens: 8, messages: [{ role: 'user', content: 'hi' }] }),
    })
    assert.equal(anthropicOther.status, 403, 'Messages API：别家前缀同样 403')
    assert.equal(
      (anthropicOther.body as { type?: unknown } | null)?.type,
      'error',
      'Messages API 的错误要保持 Anthropic 格式（Claude Code 只认这种）',
    )

    // ── 绑定后：非对话接口 ⇒ 403；/v1/models 只列该家 ──
    const image = await call('/v1/images/generations', {
      method: 'POST',
      headers: { authorization: `Bearer ${bound}`, ...jsonHeaders },
      body: JSON.stringify({ model: 'hy-image-3.5', prompt: 'cat' }),
    })
    assert.equal(image.status, 403, '图片接口不走供应商路由，无法「固定」⇒ 403')
    assert.equal(((image.body as { error?: { code?: unknown } })?.error ?? {}).code, 'provider_bound')

    const search = await call('/v1/search', {
      method: 'POST',
      headers: { authorization: `Bearer ${bound}`, ...jsonHeaders },
      body: JSON.stringify({ q: 'x' }),
    })
    assert.equal(search.status, 403, '联网检索同理 ⇒ 403')

    const boundModels = await call('/v1/models', { headers: { authorization: `Bearer ${bound}` } })
    assert.equal(boundModels.status, 200, '模型目录对绑定的 Key 仍可访问')
    const boundIds = ((boundModels.body as { data?: Array<{ id: string }> }).data ?? []).map((m) => m.id)
    assert.equal(
      boundIds.every((id) => id.toLowerCase().startsWith('croli/')),
      true,
      `绑定后目录只能有 Croli 的模型（实际：${JSON.stringify(boundIds)}）`,
    )

    // ── 回归保护：未绑定的 Key 行为不变，旧环境变量失效 ──
    const plainModels = await call('/v1/models', { headers: { authorization: `Bearer ${plain}` } })
    const plainIds = ((plainModels.body as { data?: Array<{ id: string }> }).data ?? []).map((m) => m.id)
    assert.equal(plainIds.some((id) => id === 'wb-search'), true, '未绑定的 Key 仍能看到网页工具伪模型')
    assert.equal(plainIds.some((id) => id === 'hunyuan-tts-2.5'), true, '未绑定的 Key 仍能看到语音模型')

    const plainImage = await call('/v1/images/generations', {
      method: 'POST',
      headers: { authorization: `Bearer ${plain}`, ...jsonHeaders },
      body: JSON.stringify({ model: 'hy-image-3.5', prompt: 'cat' }),
    })
    assert.notEqual(plainImage.status, 403, '未绑定的 Key 调图片接口不应被 403')

    const plainBare = await chat(plain, '/v1/chat/completions', 'claude-opus-5.5')
    assert.equal(plainBare.status, 503)
    assert.doesNotMatch(errorMessage(plainBare.body), /croli/i, '未绑定时裸名仍按原规则回落默认供应商（不会去 Croli）')

    const masterOther = await chat(masterKey, '/v1/chat/completions', 'buddy/glm-5.3-flash')
    assert.equal(masterOther.status, 401, '旧环境变量不能获得 API 调用权限')

    // ── 解除绑定后立即恢复 ──
    const unbind = await call('/admin/apikeys/update', {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({ id: boundId, limits: { provider: '' } }),
    })
    assert.equal(unbind.status, 200, '可以把绑定改回「不限制」')
    const afterUnbind = await call('/v1/images/generations', {
      method: 'POST',
      headers: { authorization: `Bearer ${bound}`, ...jsonHeaders },
      body: JSON.stringify({ model: 'hy-image-3.5', prompt: 'cat' }),
    })
    assert.notEqual(afterUnbind.status, 403, '解除绑定后图片接口不再被拦')
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
    runtime.db.close()
    console.log = originalLog
    if (originalApiKey === undefined) delete process.env.API_KEY
    else process.env.API_KEY = originalApiKey
    for (const f of [tmp, `${tmp}-wal`, `${tmp}-shm`]) fs.rmSync(f, { force: true })
  }
})
