/**
 * 「账号 → 任务计划」的路由规则、供应商通用每日计划的裁剪，以及两个供应商通用动作。
 *
 * ## 为什么需要这组用例（2026-12-11）
 *
 * 接入 Croli 后暴露出两个缺口，而且都是**静默**的：
 * 1. 定时调度把 Croli 账号派去跑国内版 WorkBuddy 协议的 `daily` 计划 —— 三步全部
 *    鉴权失败，面板上只有一串红色，看不出是「计划派错了」；
 * 2. 任务中心的「执行每日任务」只遍历 Buddy 账号 —— Croli 被直接漏掉，连一行说明都没有。
 *
 * 这里把路由规则钉成纯函数断言，再用假的账号池 + 假上游验证动作本身。
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { Env } from '../src/env.js'
import { executeAction, registeredActions } from '../src/taskrunner/actions.ts'
import { planByName, planProviderDaily } from '../src/taskrunner/plans.ts'
import { effectivePlan, isIntlWorkbuddy, isWorkbuddyFamily } from '../src/taskrunner/routing.ts'
import { PROVIDERS } from '../src/providers/index.js'
import type { ProviderCredential } from '../src/providers/types.js'

const HOME_URL = 'https://ds.croli.net/credits/v1/ops/home'
const CHECKIN_URL = 'https://ds.croli.net/credits/v1/ops/checkin'
const BALANCE_URL = 'https://ds.croli.net/credits/v1/account/balance'

const HOME_READY = {
  data: {
    enabled: true,
    programs: [{ id: 'p1', status: 'active', tasks: [{ id: 't1', key: 'daily-checkin', status: 'available' }] }],
  },
}
const HOME_CLAIMED = {
  data: { programs: [{ status: 'active', tasks: [{ id: 't1', key: 'daily-checkin', status: 'claimed' }] }] },
}

interface Call {
  url: string
  method: string
}

function mockFetch(handler: (call: Call) => Response | undefined): { calls: Call[]; restore: () => void } {
  const original = globalThis.fetch
  const calls: Call[] = []
  globalThis.fetch = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const call = { url: String(input), method: init.method ?? 'GET' }
    calls.push(call)
    const response = handler(call)
    if (response === undefined) return new Response('', { status: 500 })
    return response
  }) as typeof fetch
  return { calls, restore: () => { globalThis.fetch = original } }
}

function croliCredential(): ProviderCredential {
  return {
    provider: 'croli',
    uid: 'user_route',
    accessToken: 'croli-access-token',
    refreshToken: 'rt-route',
    expiresAt: Date.now() + 3_600_000,
    nickname: 'route',
    extras: {},
  }
}

/** 假的账号池：只记录被调用的方法与参数。 */
function fakeEnv(options: { credential?: ProviderCredential } = {}) {
  const noted: Array<{ method: string; args: unknown[] }> = []
  const pool = {
    async getCredential() {
      return options.credential
    },
    async putCredential(uid: string, fresh: ProviderCredential) {
      options.credential = fresh
      noted.push({ method: 'putCredential', args: [uid] })
    },
    async noteManualCheckinNotified(...args: unknown[]) {
      noted.push({ method: 'noteManualCheckinNotified', args })
    },
    async noteCheckinDone(...args: unknown[]) {
      noted.push({ method: 'noteCheckinDone', args })
    },
    async noteSuccess(...args: unknown[]) {
      noted.push({ method: 'noteSuccess', args })
    },
    async updateBalance(...args: unknown[]) {
      noted.push({ method: 'updateBalance', args })
      return true
    },
    async clearHardIfRecovered(...args: unknown[]) {
      noted.push({ method: 'clearHardIfRecovered', args })
      return false
    },
  }
  const env = {
    ACCOUNT_POOL: {
      idFromName: (name: string) => name,
      get: () => pool,
    },
  } as unknown as Env
  return { env, noted }
}

const CTX = { uid: 'user_route', nickname: 'route', realm: 'cn', accessToken: '', now: 1_700_000_000_000 }

// ─────────────────── 路由规则 ───────────────────

test('effectivePlan：国际版 → intlDaily；其它供应商 → providerDaily；国内版 WorkBuddy 原样', () => {
  // 国际版（global 分片里的 workbuddy）：请求什么计划都只跑网页端活跃打卡
  assert.equal(effectivePlan({ provider: 'workbuddy', realm: 'global' }, 'daily'), 'intlDaily')
  assert.equal(effectivePlan({ provider: 'workbuddy', realm: 'global' }, 'growth'), 'intlDaily')

  // 其它供应商：Croli / Qoder / Cline 等，请求什么计划都跑供应商通用计划
  for (const id of ['croli', 'qoder', 'cline', 'gemini']) {
    assert.equal(isWorkbuddyFamily({ provider: id, realm: 'cn' }), false, `${id} 不属于 WorkBuddy 家族`)
    assert.equal(effectivePlan({ provider: id, realm: 'cn' }, 'daily'), 'providerDaily', `${id} 请求 daily`)
    assert.equal(effectivePlan({ provider: id, realm: 'cn' }, 'growth'), 'providerDaily', `${id} 请求 growth`)
  }

  // 国内版 WorkBuddy：行为与改动前完全一致（含升级前存成 workbuddy 的 cn 老账号）
  assert.equal(effectivePlan({ provider: 'buddy', realm: 'cn' }, 'growth'), 'growth')
  assert.equal(effectivePlan({ realm: 'cn' }, 'daily'), 'daily', '缺省 provider 即 buddy')
  assert.equal(effectivePlan({ provider: 'workbuddy', realm: 'cn' }, 'daily'), 'daily', 'cn 分片里的 workbuddy 是国内版老账号')
  assert.equal(isIntlWorkbuddy({ provider: 'workbuddy', realm: 'cn' }), false)
  assert.equal(isWorkbuddyFamily({ provider: 'workbuddy', realm: 'cn' }), true)
})

test('🔴 每一家已注册的供应商都有可执行的 providerDaily 步骤，且步骤与能力声明一致、动作全部已注册', () => {
  const registered = new Set(registeredActions())
  assert.ok(registered.has('providerCheckin'), '缺少动作 providerCheckin')
  assert.ok(registered.has('providerBalance'), '缺少动作 providerBalance')

  for (const provider of PROVIDERS) {
    const caps = provider.capabilities
    const steps = planByName('providerDaily', { capabilities: caps })
    const actions = steps.map((s) => s.action)
    assert.equal(actions.includes('providerCheckin'), caps.checkin, `${provider.id}：声明了签到才入队签到步骤`)
    assert.equal(actions.includes('providerBalance'), caps.balance, `${provider.id}：声明了余额才入队余额步骤`)
    // 步骤数与能力声明严格对应：两项都没有（opencode）时为 0 步，由入口拒绝入队（见下一条用例）。
    assert.equal(steps.length, Number(caps.checkin) + Number(caps.balance), `${provider.id}：步骤数应等于支持的能力数`)
    for (const step of steps) {
      assert.ok(registered.has(step.action), `${provider.id} 引用了未注册的动作：${step.action}`)
      assert.equal(step.action === 'providerCheckin' ? step.delayMs > 0 : step.delayMs === 0, true, `${provider.id}：签到后留反风控间隔，收尾步不再等待`)
    }
  }
})

test('planProviderDaily：未给能力声明时按「签到 + 余额」排；只声明其中一种时只排那一步', () => {
  assert.deepEqual(
    planProviderDaily().map((s) => s.action),
    ['providerCheckin', 'providerBalance'],
  )
  const onlyBalance = planProviderDaily({ login: false, listModels: false, chat: false, balance: true, checkin: false })
  assert.deepEqual(onlyBalance.map((s) => s.action), ['providerBalance'])
  const onlyCheckin = planProviderDaily({ login: false, listModels: false, chat: false, balance: false, checkin: true })
  assert.deepEqual(onlyCheckin.map((s) => s.action), ['providerCheckin'])
  // 既有三个计划不受影响
  assert.deepEqual(planByName('intlDaily').map((s) => s.action), ['webDailyChat'])
  assert.equal(planByName('daily').length, 3)
})

test('providerDaily：既不支持签到也不支持余额的供应商（如 opencode）是 0 步 —— 入口必须据此拒绝入队', () => {
  const none = PROVIDERS.filter((p) => !p.capabilities.checkin && !p.capabilities.balance).map((p) => p.id)
  assert.ok(none.includes('opencode'), `用例前提：opencode 两项能力都没有，实际：${none.join(', ') || '无'}`)
  for (const id of none) {
    assert.equal(planByName('providerDaily', { capabilities: PROVIDERS.find((p) => p.id === id)?.capabilities }).length, 0, `${id} 应为 0 步`)
  }
  // `startRun` 对 0 步不得入队：否则 TaskRunnerDO 不排 alarm，运行状态永远停在「进行中 · 0/0 步」。
  const src = readFileSync('src/index.ts', 'utf8')
  const guard = src.indexOf('if (steps.length === 0) {')
  assert.ok(guard > 0, 'startRun 必须有「0 步不入队」的保护')
  assert.match(src.slice(guard, guard + 400), /ok: false, queued: 0/, '0 步应返回 ok:false 而不是入队')
})

// ─────────────────── 供应商通用动作 ───────────────────

test('providerCheckin：走供应商适配器签到，成功后记签到日与一次成功', async () => {
  const { env, noted } = fakeEnv({ credential: croliCredential() })
  const mock = mockFetch((call) => {
    if (call.url === HOME_URL) return new Response(JSON.stringify(HOME_READY), { status: 200 })
    if (call.url === CHECKIN_URL) return new Response(JSON.stringify({ data: { creditsAwarded: 15 } }), { status: 200 })
    return undefined
  })
  try {
    const r = await executeAction(
      { code: 'checkin', action: 'providerCheckin', delayMs: 0 },
      CTX,
      env,
    )
    assert.equal(r.ok, true, r.detail)
    assert.match(r.detail, /Croli/)
    assert.match(r.detail, /\+15/)
    // 发的是 Croli 的签到接口（而不是国内版 WorkBuddy 的 billing 域）
    assert.deepEqual(mock.calls.map((c) => c.method), ['GET', 'POST'])
    assert.ok(mock.calls.every((c) => c.url.startsWith('https://ds.croli.net/')))
    assert.ok(noted.some((n) => n.method === 'noteCheckinDone' && n.args[0] === 'user_route' && n.args[1] === CTX.now), '应记签到日')
    assert.ok(noted.some((n) => n.method === 'noteSuccess'), '应清熔断/降权')
  } finally {
    mock.restore()
  }
})

test('providerCheckin：今天已签到（幂等命中）仍是成功，且不会重复提交签到', async () => {
  const { env, noted } = fakeEnv({ credential: croliCredential() })
  const mock = mockFetch((call) => {
    if (call.url === HOME_URL) return new Response(JSON.stringify(HOME_CLAIMED), { status: 200 })
    return undefined
  })
  try {
    const r = await executeAction({ code: 'checkin', action: 'providerCheckin', delayMs: 0 }, CTX, env)
    assert.equal(r.ok, true, r.detail)
    assert.match(r.detail, /今日已签到/)
    assert.equal(mock.calls.some((c) => c.method === 'POST'), false, '已签到不应再提交')
    assert.ok(noted.some((n) => n.method === 'noteCheckinDone'))
  } finally {
    mock.restore()
  }
})

test('providerCheckin：账号缺少凭据 / 上游 401 时如实失败，原因里带 HTTP 状态，且不记签到日', async () => {
  // ① 账号池里没有凭据
  const missing = fakeEnv()
  const r1 = await executeAction({ code: 'checkin', action: 'providerCheckin', delayMs: 0 }, CTX, missing.env)
  assert.equal(r1.ok, false)
  assert.match(r1.detail, /缺少凭据/)
  assert.equal(missing.noted.length, 0)

  // ② 登录态失效且没有可用的续期令牌
  const { env, noted } = fakeEnv({ credential: { ...croliCredential(), refreshToken: '' } })
  const mock = mockFetch(() => new Response('{"message":"unauthorized"}', { status: 401 }))
  try {
    const r2 = await executeAction({ code: 'checkin', action: 'providerCheckin', delayMs: 0 }, CTX, env)
    assert.equal(r2.ok, false)
    assert.match(r2.detail, /签到失败/)
    assert.match(r2.detail, /HTTP 401/)
    assert.equal(noted.length, 0, '失败不应记签到日')
  } finally {
    mock.restore()
  }
})

test('providerCheckin：需要人工处理时只记提示，不记签到成功', async () => {
  const { env, noted } = fakeEnv({ credential: croliCredential() })
  const mock = mockFetch(() => Response.json({ data: { programs: [] } }))
  try {
    const result = await executeAction({ code: 'checkin', action: 'providerCheckin', delayMs: 0 }, CTX, env)
    assert.equal(result.ok, false)
    assert.match(result.detail, /没有每日签到活动/)
    assert.deepEqual(noted.map((n) => n.method), ['noteManualCheckinNotified'])
    assert.deepEqual(mock.calls.map((c) => c.method), ['GET'])
  } finally {
    mock.restore()
  }
})

test('providerCheckin：登录过期先回写轮换凭据，再重试，不能重复记账', async () => {
  const holder = { credential: { ...croliCredential(), expiresAt: Date.now() - 1 } }
  const { env, noted } = fakeEnv(holder)
  let calls = 0
  const mock = mockFetch((call) => {
    if (call.url === HOME_URL) {
      if (++calls === 1) return Response.json({ message: 'unauthorized' }, { status: 401 })
      assert.equal(holder.credential.refreshToken, 'test-rotated')
      return Response.json(HOME_CLAIMED)
    }
    if (call.url === 'https://clerk.croli.net/oauth/token') {
      return Response.json({ access_token: 'test-access', refresh_token: 'test-rotated', expires_in: 86400 })
    }
    if (call.url.endsWith('/device/challenge')) return Response.json({ challenge: 'test-challenge' })
    if (call.url.endsWith('/device/register')) return Response.json({ success: true })
    return undefined
  })
  try {
    const result = await executeAction({ code: 'checkin', action: 'providerCheckin', delayMs: 0 }, CTX, env)
    assert.equal(result.ok, true, result.detail)
    assert.equal(calls, 2)
    assert.deepEqual(noted.map((n) => n.method), ['putCredential', 'noteCheckinDone', 'noteSuccess'])
  } finally {
    mock.restore()
  }
})

test('providerBalance：查到余额后回写账号池，并尝试解冻 402（hard）', async () => {
  const { env, noted } = fakeEnv({ credential: croliCredential() })
  const mock = mockFetch((call) => {
    if (call.url === BALANCE_URL) {
      return new Response(
        JSON.stringify({ balance: 100, trial: { active: true, remainingCredits: 5, nextResetAt: CTX.now + 60_000 } }),
        { status: 200 },
      )
    }
    return undefined
  })
  try {
    const r = await executeAction({ code: '_probe', action: 'providerBalance', delayMs: 0 }, CTX, env)
    assert.equal(r.ok, true, r.detail)
    assert.match(r.detail, /余额 105/)
    const write = noted.find((n) => n.method === 'updateBalance')
    assert.ok(write !== undefined, '应回写余额')
    assert.equal(write.args[0], 'user_route')
    assert.deepEqual(write.args[2], { credits: 105, expiring: 5, earliestExpiry: CTX.now + 60_000 })
    const clear = noted.find((n) => n.method === 'clearHardIfRecovered')
    assert.ok(clear !== undefined, '余额落盘后应尝试解冻 hard')
    assert.deepEqual(clear.args, ['user_route', 105, CTX.now])
  } finally {
    mock.restore()
  }
})
