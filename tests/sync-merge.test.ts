import assert from 'node:assert/strict'
import { test } from 'node:test'

import { accept, canonical, digests, propose, reconcile, type Patch } from '../src/sync/merge.ts'

type Image = Record<string, unknown>
const a = 'account:a'
const k = 'key:k'
const m = 'config:model'
const account = { uid: 'a', disabled: false, credential: { token: 'example' } }
const key = { id: 'k', hash: 'old', prefix: 'old...', enabled: true, name: 'demo', limits: { daily: 10 } }
const rotated = { ...key, hash: 'reset', prefix: 'reset...' }
const invalid = /格式或摘要校验失败/

function apply(image: Image, patches: Patch[]): Image {
  const result = { ...image }
  for (const patch of patches) {
    assert.deepEqual(patch.before, result[patch.id] ?? null)
    if (patch.after === null) delete result[patch.id]
    else result[patch.id] = patch.after
  }
  return result
}

// 模拟两端各自执行补丁，验证结果收敛、基线包含完整摘要，下一轮无写入。
async function sync(local: Image, cloud: Image, expected: Image, previous?: Image) {
  const input = await propose(local, previous && await digests(previous))
  const { apply: updates, reply } = await reconcile(cloud, input)
  const merged = apply(local, await accept(local, input, reply))
  assert.deepEqual(merged, expected)
  assert.deepEqual(apply(cloud, updates), expected)
  assert.deepEqual(reply.head, await digests(expected))
  const next = await propose(merged, reply.head)
  assert.deepEqual(next.changes, {})
  assert.deepEqual(await reconcile(expected, next), {
    apply: [], reply: { head: reply.head, changes: {}, conflicts: 0 },
  })
  return reply.conflicts
}

test('首次合并保留各自独有的账号、子 Key，冲突优先本地', async () => {
  const local = { [a]: account, [k]: key, [m]: 'local', 'account:b': { uid: 'b' }, 'key:b': { ...key, id: 'b', hash: 'b' } }
  const unique = { 'account:c': { uid: 'c' }, 'key:c': { ...key, id: 'c', hash: 'c' } }
  const cloud = { [a]: { ...account, disabled: true }, [k]: rotated, [m]: 'cloud', ...unique }
  assert.equal(await sync(local, cloud, { ...local, ...unique }), 3)
})

test('空基线也标记已配对，同项双改按后续冲突策略处理', async () => {
  assert.equal(await sync({ [m]: 'local' }, { [m]: 'cloud' }, { [m]: 'cloud' }, {}), 1)
})

test('断线期间两边各有增删改，清空配置与 false、0、空串均可区分', async () => {
  const base = { [a]: account, [k]: key, [m]: 'old', 'config:enabled': true }
  const local = { [k]: key, [m]: 'old', 'config:enabled': false, 'config:limit': 0 }
  const cloud = { [a]: account, 'config:enabled': true, 'config:alias': '' }
  await sync(local, cloud, { 'config:enabled': false, 'config:limit': 0, 'config:alias': '' }, base)
})

test('撤销优先于并发修改，包括另一端正在重置子 Key', async () => {
  const base = { [a]: account, [k]: key }
  const modified = { [a]: { ...account, disabled: true }, [k]: rotated }
  assert.equal(await sync(modified, {}, {}, base), 2)
  assert.equal(await sync({}, modified, {}, base), 2)
})

test('一边禁用一边更新凭据，双向保留禁用状态和新凭据', async () => {
  const base = { [a]: account, [k]: key }
  const disabled = { [a]: { ...account, disabled: true }, [k]: { ...key, enabled: false } }
  const updated = { [a]: { ...account, credential: { token: 'new' } }, [k]: rotated }
  const expected = { [a]: { ...updated[a], disabled: true }, [k]: { ...rotated, enabled: false } }
  await sync(disabled, updated, expected, base)
  await sync(updated, disabled, expected, base)
})

test('重置与限额修改可叠加，本地同时改名或禁用也不能让旧 hash 复活', async () => {
  const base = { [k]: key }
  const limited = { ...key, limits: { daily: 5 } }
  const expected = { [k]: { ...rotated, limits: limited.limits } }
  await sync({ [k]: rotated }, { [k]: limited }, expected, base)
  await sync({ [k]: limited }, { [k]: rotated }, expected, base)
  await sync({ [k]: { ...rotated, name: 'local', enabled: false } }, { [k]: limited },
    { [k]: { ...expected[k], enabled: false } }, base)
})

test('两端同时重置时采用云端新凭据，不能采用基线密钥', async () => {
  const cloud = { [k]: { ...rotated, hash: 'cloud', prefix: 'cloud...' } }
  await sync({ [k]: rotated }, cloud, cloud, { [k]: key })
})

test('响应丢失后重试已提交的请求不会重复写入', async () => {
  const input = await propose({ [k]: rotated, [m]: 'local' }, await digests({ [k]: key }))
  const cloud = { [k]: { ...key, enabled: false }, [a]: account }
  const first = await reconcile(cloud, input)
  const committed = apply(cloud, first.apply)
  const retry = await reconcile(committed, input)
  assert.deepEqual(retry.apply, [])
  assert.deepEqual(retry.reply.head, first.reply.head)
  assert.deepEqual(retry.reply.changes, first.reply.changes)
})

test('缺项、额外项、值与摘要不符、非法摘要、伪删除均中止合并', async () => {
  const input = await propose({ [k]: rotated }, await digests({ [k]: key, [a]: account }))
  for (const changes of [{ [k]: rotated }, { ...input.changes, [m]: false },
    { ...input.changes, [k]: key }, { ...input.changes, [a]: false }]) {
    await assert.rejects(reconcile({}, { ...input, changes }), invalid)
  }
  await assert.rejects(reconcile({}, { ...input, head: { [k]: 'invalid' } }), invalid)
  await assert.rejects(propose({}, { [a]: 'bad' }), invalid)
  const blank = await propose({})
  const { reply } = await reconcile({ [k]: key }, blank)
  await assert.rejects(accept({}, blank, { ...reply, changes: { [k]: rotated } }), invalid)
  await assert.rejects(accept({}, blank, { ...reply, conflicts: -1 }), invalid)
})

test('即使摘要有效，也拒绝首次覆盖本地或还原刚删除的记录', async () => {
  const local = { [k]: key }
  const changes = { [k]: rotated }
  const reply = { changes, head: await digests(changes), conflicts: 0 }
  await assert.rejects(accept(local, await propose(local), reply), invalid)
  await assert.rejects(accept({}, await propose({}, await digests(local)), reply), invalid)
})

test('即使回传值和摘要一致，仍拒绝把本地刚重置的子 Key 替换成旧密钥', async () => {
  const local = { [k]: { ...rotated, name: 'local' } }
  const input = await propose(local, await digests({ [k]: key }))
  const changes = { [k]: { ...key, name: 'remote' } }
  await assert.rejects(accept(local, input, { changes, head: await digests(changes), conflicts: 1 }), invalid)
})

test('两端都可以主动重新启用之前的禁用项', async () => {
  const base = { [a]: { ...account, disabled: true }, [k]: { ...key, enabled: false } }
  const enabled = { [a]: account, [k]: key }
  await sync(base, enabled, enabled, base)
  await sync(enabled, base, enabled, base)
})

test('CAS 拒绝网络往返期间本地增删改，包括未出现在补丁中的记录', async () => {
  const local = { [a]: account, [k]: key }
  const input = await propose(local, await digests(local))
  const { reply } = await reconcile({ ...local, [m]: 'cloud' }, input)
  for (const changed of [{ ...local, [m]: 'local' }, { [a]: account }, { ...local, [k]: rotated }]) {
    await assert.rejects(accept(changed, input, reply), /本地记录已变化/)
  }
})

test('拒绝危险记录名、嵌套原型污染、非 JSON 对象、访问器与循环引用', async () => {
  for (const id of ['__proto__', 'config:__proto__', 'key:constructor', 'account:x:prototype', 'other:x', 'key:']) {
    await assert.rejects(propose({ [id]: {} }), invalid)
  }
  const cycle: Image = {}
  cycle.ref = cycle
  const getter = Object.defineProperty({}, 'read', { enumerable: true, get() { throw Error('不能执行') } })
  for (const value of [JSON.parse('{"nested":[{"__proto__":{"bad":true}}]}'), { constructor: {} },
    { prototype: {} }, Object.create({ inherited: true }), getter, cycle, Number.NaN]) {
    await assert.rejects(propose({ [a]: value }), invalid)
  }
})

test('摘要不受对象字段顺序、JSON 省略 undefined 或稀疏数组的影响', async () => {
  const value = { z: [1, , undefined], a: { b: false }, skip: undefined }
  assert.equal(canonical(value), '{"a":{"b":false},"z":[1,null,null]}')
  assert.deepEqual(await digests({ [a]: value }), await digests({ [a]: JSON.parse(JSON.stringify(value)) }))
})
