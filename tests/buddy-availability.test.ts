import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test, { type TestContext } from 'node:test'
import { createAccountState } from '../src/pool/state.js'
import { createNodeRuntime } from '../src/server/env.js'

const now = 1_800_000_000_000
const models = [
  { id: 'ordinary', isFree: false },
  { id: 'dynamic-zero', isFree: true },
]
const both = models.map(({ id }) => id)

function fixture(t: TestContext, realm = 'cn') {
  const runtime = createNodeRuntime(':memory:')
  t.after(() => runtime.db.close())
  runtime.env.CREDENTIAL_KEY = randomBytes(32).toString('base64url')
  const pool = runtime.accountPoolNamespace.get(realm)
  const add = async (uid: string, provider = 'buddy') => {
    const state = createAccountState({ uid, realm, provider, nickname: uid })
    await pool.putCredential(uid, { uid, provider, accessToken: 'mock' }, now)
    await pool.upsertAccount(state, now)
    return state
  }
  const changes = () => runtime.db.prepare('SELECT total_changes() AS n').get()?.n
  const available = (at = now) => pool.availableBuddyModels('buddy', models, at)
  return { pool, add, changes, available }
}

test('Buddy 只读批量可用性区分余额未知、确认零余额、硬锁和永久积分锁', async (t) => {
  const { pool, add, changes, available } = fixture(t)
  const state = await add('a')
  await pool.setDisabledModels('buddy', ['ordinary'])
  const before = changes()
  assert.deepEqual(await pool.availableBuddyModels('buddy', [...models, ...models], now), both)
  assert.equal(changes(), before)
  await pool.updateBalance('a', now, { credits: 0, expiring: 0, earliestExpiry: 0 })
  assert.deepEqual(await available(), ['dynamic-zero'])
  state.credits = 10
  state.coolKind = 'hard'
  state.until = now + 100
  await pool.upsertAccount(state, now)
  assert.deepEqual(await available(), ['dynamic-zero'])
  assert.deepEqual(await available(now + 100), both)
  await pool.setPermanentLock('buddy', true)
  assert.deepEqual(await available(now + 100), ['dynamic-zero'])
  await pool.updateBalance('a', now + 100, { credits: 10, expiring: 5, earliestExpiry: now + 200 })
  assert.deepEqual(await available(now + 100), both)
})

test('零倍率仍受账号健康、软限流、模型冷却及账号级安全覆盖约束', async (t) => {
  const { pool, add, available } = fixture(t)
  const state = await add('a')
  for (const block of [
    { disabled: true }, { needsRelogin: true }, { restrictedUntil: now + 10 },
    { breakerUntil: now + 10 }, { degradeUntil: now + 10 },
    { coolKind: 'soft' as const, until: now + 10 },
  ]) {
    await pool.upsertAccount({ ...state, ...block }, now)
    assert.deepEqual(await available(), [], JSON.stringify(block))
  }
  const cooldown = { until: now + 10, reason: 'test', hits: 1, resetAt: 0, auditOnly: false }
  state.modelCooldowns['dynamic-zero'] = cooldown
  state.modelCooldowns.ordinary = { ...cooldown, auditOnly: true }
  await pool.upsertAccount(state, now)
  assert.deepEqual(await available(), ['ordinary'])
  assert.deepEqual(await available(now + 10), both)
  await pool.setAccountSafety('a', { modelCooldownEnabled: false })
  assert.deepEqual(await available(), both)
})

test('供应商、登录、指定账号与独享模型按分片判断', async (t) => {
  const { pool, add, available } = fixture(t)
  const account = createAccountState({ uid: 'a', realm: 'cn', provider: 'buddy', nickname: 'a' })
  await pool.upsertAccount(account, now)
  await add('other', 'workbuddy')
  assert.deepEqual(await available(), [])
  await add('a')
  await pool.setExclusiveModels(['ordinary'])
  await pool.setAccountPaid('a', false, now)
  assert.deepEqual(await available(), ['dynamic-zero'])
  await add('unknown')
  assert.deepEqual(await available(), both)
  await pool.setPin('a', 'only')
  assert.deepEqual(await available(), ['dynamic-zero'])
  await pool.setAccountDisabled('a', true, now)
  assert.deepEqual(await available(), [])
  await pool.setPin('a', 'prefer')
  assert.deepEqual(await available(), both)
  await pool.setProviderSettings({ order: [], disabled: ['buddy'] })
  assert.deepEqual(await available(), [])
  const global = fixture(t, 'global')
  await global.add('world', 'workbuddy')
  assert.deepEqual(await global.pool.availableBuddyModels('workbuddy', models, now), both)
  assert.deepEqual(await global.available(), [])
})

test('WAF 与区域限制在暂停期拦截全部模型，过期查询不写回', async (t) => {
  const { pool, add, available, changes } = fixture(t)
  await add('a')
  await pool.noteRestriction('x', now)
  await pool.noteRestriction('y', now)
  const before = changes()
  assert.deepEqual(await available(), [])
  const later = now + 3_600_000
  assert.deepEqual(await available(later), both)
  assert.equal(changes(), before)
  await pool.noteWaf('x', later)
  await pool.noteWaf('y', later)
  assert.deepEqual(await available(later), [])
})
