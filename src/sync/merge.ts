/**
 * 每个 realm 独立同步。基线只保存双方上次确认一致的摘要。
 * 缺少基线表示首次合并，空基线表示曾经确认过一个空池。
 */
type Image = Record<string, unknown>
type Head = Record<string, string>
export type Patch = { id: string; before: unknown; after: unknown }
export type Proposal = { head: Head; base?: Head; changes: Image }
export type Reply = { head: Head; changes: Image; conflicts: number }

function invalid(): never {
  // 不能把包含账号、凭据、密钥哈希的值或记录名回显给调用方。
  throw new Error('同步数据格式或摘要校验失败')
}

const reserved = new Set(['__proto__', 'prototype', 'constructor'])

function object(value: unknown): Image {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  const proto = Object.getPrototypeOf(value)
  if (proto !== null && proto !== Object.prototype) invalid()
  for (const key of Object.keys(value)) {
    if (reserved.has(key) || !Object.hasOwn(Object.getOwnPropertyDescriptor(value, key)!, 'value')) invalid()
  }
  return value as Image
}

function ids(map: Image): string[] {
  const keys = Object.keys(object(map))
  for (const id of keys) {
    if (!/^(account|key|config):[^\u0000-\u001f\u007f]+$/.test(id)
      || id.split(':').some((part) => reserved.has(part))) invalid()
  }
  return keys
}

/** JSON 对象字段按 UTF-16 码元排序。省略 undefined 字段，数组中的空位按 JSON 规则写为 null。 */
export function canonical(value: unknown): string {
  const stack = new Set<object>()
  function encode(v: unknown): string {
    if (v === null || v === undefined) return 'null'
    if (typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) {
      return JSON.stringify(v)
    }
    if (typeof v !== 'object' || stack.size >= 96 || stack.has(v)) invalid()
    stack.add(v)
    const fields: string[] = []
    let result: string
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) {
        const prop = Object.getOwnPropertyDescriptor(v, i)
        if (prop && !Object.hasOwn(prop, 'value')) invalid()
        fields.push(encode(prop?.value))
      }
      result = '[' + fields.join(',') + ']'
    } else {
      const obj = object(v)
      for (const key of Object.keys(obj).sort()) {
        if (obj[key] !== undefined) fields.push(JSON.stringify(key) + ':' + encode(obj[key]))
      }
      result = '{' + fields.join(',') + '}'
    }
    stack.delete(v)
    return result
  }
  return encode(value)
}

const encoder = new TextEncoder()
async function digest(value: unknown): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(canonical(value))))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

// 子 Key 另存密钥材料的摘要。即便重置和改名、禁用发生在同一轮，也能识别哪端仍是旧密钥。
async function recordDigest(id: string, value: unknown): Promise<string> {
  if (!id.startsWith('key:')) return digest(value)
  const record = object(value)
  if (typeof record.hash !== 'string' || !record.hash) invalid()
  return (await Promise.all([digest(record), digest(record.hash)])).join('')
}

export async function digests(image: Image): Promise<Head> {
  const keys = ids(image).filter((id) => image[id] != null).sort()
  const entries = await Promise.all(keys.map(async (id) => [id, await recordDigest(id, image[id])] as const))
  return Object.fromEntries(entries)
}

function checkHead(head: Head): void {
  for (const id of ids(head)) {
    const hash = head[id]
    const format = id.startsWith('key:') ? /^[a-f0-9]{128}$/ : /^[a-f0-9]{64}$/
    if (typeof hash !== 'string' || !format.test(hash)) invalid()
  }
}

function changed(before: Head, after: Head): string[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((id) => before[id] !== after[id])
    .sort()
}

/** 每处变化都必须给出完整新值或显式删除。拒绝缺项、额外项和摘要不符的值。 */
async function checkDelta(before: Head, after: Head, changes: Image): Promise<void> {
  checkHead(before)
  checkHead(after)
  const delta = changed(before, after)
  if (delta.length !== ids(changes).length) invalid()
  await Promise.all(delta.map(async (id) => {
    if (!Object.hasOwn(changes, id)) invalid()
    const value = changes[id]
    if (after[id] === undefined) {
      if (value !== null) invalid()
    } else if (value == null || await recordDigest(id, value) !== after[id]) invalid()
  }))
}

async function checkProposal(input: Proposal): Promise<void> {
  object(input)
  if (input.base !== undefined) checkHead(input.base)
  await checkDelta(input.base ?? {}, input.head, input.changes)
}

export async function propose(local: Image, base?: Head): Promise<Proposal> {
  if (base !== undefined) checkHead(base)
  const head = await digests(local)
  const changes: Image = {}
  for (const id of changed(base ?? {}, head)) changes[id] = local[id] ?? null
  return base === undefined ? { head, changes } : { head, changes, base: { ...base } }
}

/** 同一记录双改时，删除优先。禁用可与另一端的凭据更新同时保留。 */
async function resolveConflict(id: string, base: string | undefined, local: unknown, cloud: unknown): Promise<unknown> {
  if (local === null || cloud === null) return null
  if (id.startsWith('config:')) return cloud
  const left = object(local)
  const right = object(cloud)
  if (id.startsWith('account:')) {
    if (right.disabled === true && await digest({ ...right, disabled: false }) === base) {
      return { ...left, disabled: true }
    }
    return left.disabled === true && right.disabled !== true ? { ...right, disabled: true } : right
  }

  let key = right
  if (base !== undefined && left.hash !== right.hash) {
    // 仅本地重置时保留本地材料。仅云端重置且未动限额等设置时，保留本地设置。
    // 两边都重置时采用云端新材料。
    if (await digest(right.hash) === base.slice(64)) {
      key = { ...right, hash: left.hash, prefix: left.prefix }
    } else if (await digest({ ...right, hash: left.hash, prefix: left.prefix }) === base.slice(0, 64)) {
      key = { ...left, hash: right.hash, prefix: right.prefix }
    }
  }
  return left.enabled === false || right.enabled === false ? { ...key, enabled: false } : key
}

export async function reconcile(cloud: Image, input: Proposal): Promise<{ apply: Patch[]; reply: Reply }> {
  await checkProposal(input)
  const head = await digests(cloud)
  const apply: Patch[] = []
  const changes: Image = {}
  let conflicts = 0
  // 摘要已相同的记录永不重写，重试已提交但响应丢失的请求也遵循此规则。
  for (const id of changed(head, input.head)) {
    const before = cloud[id] ?? null
    const base = input.base?.[id]
    const push = input.head[id] !== base
    const pull = head[id] !== base
    let after: unknown = before
    let hash = head[id]
    if (push) {
      if (pull) conflicts++
      if (!pull || input.base === undefined) {
        after = input.changes[id]
        hash = input.head[id]
      } else {
        after = await resolveConflict(id, base, input.changes[id], before)
        hash = after === null ? undefined : await recordDigest(id, after)
      }
    }
    if (hash !== head[id]) {
      apply.push({ id, before, after })
      if (hash === undefined) delete head[id]
      else head[id] = hash
    }
    if (hash !== input.head[id]) changes[id] = after
  }
  return { apply, reply: { head, changes, conflicts } }
}

export async function accept(local: Image, input: Proposal, reply: Reply): Promise<Patch[]> {
  await checkProposal(input)
  object(reply)
  if (!Number.isSafeInteger(reply.conflicts) || reply.conflicts < 0
    || reply.conflicts > Object.keys(input.changes).length) invalid()
  await checkDelta(input.head, reply.head, reply.changes)
  const current = await digests(local)
  if (changed(current, input.head).length) throw new Error('同步期间本地记录已变化，请重试')
  return changed(input.head, reply.head).map((id) => {
    // 首轮不得覆盖本地已有内容，后续不得还原本轮本地明确删除的记录。
    if (input.base === undefined ? input.head[id] !== undefined : input.changes[id] === null) invalid()
    const baseline = input.base?.[id]
    if (id.startsWith('key:') && baseline && input.head[id]?.slice(64) !== baseline.slice(64)
      && reply.head[id]?.slice(64) === baseline.slice(64)) invalid()
    return { id, before: local[id] ?? null, after: reply.changes[id] }
  })
}
