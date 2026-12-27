import test from 'node:test'
import assert from 'node:assert/strict'
import type { Env } from '../src/env.js'
import { authenticate } from '../src/gateway/authz.js'
import {
  defaultApiKeyLimits,
  emptyApiKeyUsage,
  generateApiKey,
  hashApiKey,
  type ApiKeyRecord,
} from '../src/store/apikeys.js'

/** 只使用内存中的测试记录，验证数据面鉴权与部署环境相互独立。 */
async function fixture() {
  const key = generateApiKey()
  const legacyKey = generateApiKey()
  const record: ApiKeyRecord = {
    id: 'test-id', name: 'demo', hash: await hashApiKey(key), prefix: key.slice(0, 9),
    createdAt: Date.now(), lastUsedAt: 0, enabled: true, limits: defaultApiKeyLimits(),
  }
  const usage = { ...emptyApiKeyUsage(), windowStart: Date.now() }
  const pool = {
    findApiKeyByHash: async (hash: string) => hash === record.hash ? record : undefined,
    getApiKeyUsage: async () => usage,
  }
  const env = {
    API_KEY: legacyKey,
    ACCOUNT_POOL: { idFromName: (id: string) => id, get: () => pool },
  } as unknown as Env
  return { env, key, legacyKey, record, usage, pool }
}

const queryAllowed = { allowQueryKey: true }
const balance = 'https://test.invalid/v1/balance-summary'
const bearer = (key: string) => ({ authorization: 'Bearer ' + key })

test('只有面板签发的密钥可用，旧环境变量不能获得数据面权限', async () => {
  const { env, key, legacyKey } = await fixture()
  for (const candidate of [legacyKey, key]) {
    const expected = candidate === key ? 'subkey' : 'none'
    for (const headers of [bearer(candidate), { 'x-api-key': candidate }]) {
      const request = new Request('https://test.invalid/v1/models', { headers })
      assert.equal((await authenticate(request, env, '')).kind, expected)
    }
    const request = new Request(balance + '?key=' + candidate)
    assert.equal((await authenticate(request, env, '')).kind, 'none')
    assert.equal((await authenticate(request, env, '', queryAllowed)).kind, expected)
  }
})

test('只读余额入口校验请求头与查询参数一致性，未授权时不回退到另一个头', async () => {
  const { env, key, legacyKey } = await fixture()
  const url = balance + '?key=' + key
  const same = new Request(url, { headers: bearer(key) })
  const mixed = new Request(url, { headers: bearer(legacyKey) })
  const twoHeaders = new Request(balance, { headers: { ...bearer(legacyKey), 'x-api-key': key } })
  assert.equal((await authenticate(same, env, '', queryAllowed)).kind, 'subkey')
  assert.equal((await authenticate(mixed, env, '', queryAllowed)).kind, 'none')
  assert.equal((await authenticate(twoHeaders, env, '', queryAllowed)).kind, 'none')
})

test('停用、过期、IP、模型、配额和记录读取失败均不能放行', async () => {
  const { env, key, record, usage, pool } = await fixture()
  const request = new Request('https://test.invalid/v1/chat/completions', { headers: bearer(key) })
  const denied = async (status: number) => {
    const result = await authenticate(request, env, 'example')
    assert.equal(result.kind, 'subkey-denied')
    if (result.kind === 'subkey-denied') assert.equal(result.status, status)
  }
  record.enabled = false
  await denied(403)
  record.enabled = true
  for (const limits of [{ expiresAt: 1 }, { allowedIps: ['192.0.2.1'] }, { models: ['other'] }]) {
    record.limits = { ...defaultApiKeyLimits(), ...limits }
    await denied(403)
  }
  usage.requests = 1
  usage.inputTokens = 10
  for (const limits of [{ maxRequests: 1 }, { maxTokens: 10 }]) {
    record.limits = { ...defaultApiKeyLimits(), ...limits }
    await denied(429)
  }
  record.limits = defaultApiKeyLimits()
  pool.findApiKeyByHash = async () => { throw new Error('storage unavailable') }
  assert.equal((await authenticate(request, env, 'example')).kind, 'none')
})
