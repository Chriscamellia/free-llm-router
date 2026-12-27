/**
 * 仅供成对部署的服务交换配置。HTTPS 之上独立加密，浏览器会话和调用密钥均不能配对。
 * 请求与响应绑定方向、时间和一次性随机数。失败时绝不把凭据、响应或请求原文写入日志。
 */
import type { Env } from '../env.js'
import { encryptCredential, decryptCredential } from '../store/crypto.js'
import { readJsonCapped } from '../gateway/body.js'
import { canonical, digests, reconcile, type Proposal, type Reply, type Patch } from './merge.js'

export const PEER_PATH = '/_flr/replica/v1'
export const REALMS = ['cn', 'global'] as const
export type Realm = (typeof REALMS)[number]
export type Pair<T> = Record<Realm, T>
export type Image = Record<string, unknown>
export type Peer = { origin: string; secret: string }
export interface PeerRequest {
  direction: 'local-v1'
  nonce: string
  at: number
  preview: boolean
  proposals: Pair<Proposal>
}
export interface PeerResponse {
  direction: 'cloud-v1'
  nonce: string
  at: number
  preview: boolean
  replies: Pair<Reply>
  counts: Pair<number>
}
export interface LocalSync {
  state: 'ok' | 'pending' | 'offline' | 'conflict'
  lastSuccessAt: number
  wake(): void
  stop(): void
}

export function shard(env: Env, realm: Realm) {
  // RPC 类型将包含 unknown 的普通 JSON 对象推导成 never，实际仅传输可序列化的配置。
  return env.ACCOUNT_POOL.get(env.ACCOUNT_POOL.idFromName(realm)) as unknown as Pick<
    import('../pool/AccountPoolDO.js').AccountPoolDO, 'syncSnapshot' | 'syncRead' | 'syncApply'
  >
}
const ENVELOPE_SIZE = 4 * 1024 * 1024
const noStore = { 'cache-control': 'private, no-store', 'content-type': 'application/json', 'x-robots-tag': 'noindex' }
function deny(status: number): Response {
  return new Response('{}', { status, headers: noStore })
}

export function checkShards(images: Pair<Image>): void {
  const hashes = new Set<string>()
  for (const [id, value] of Object.entries(images.cn)) {
    if (!id.startsWith('key:')) continue
    const hash = (value as {hash: string}).hash
    if (!hash || hashes.has(hash)) throw new Error('key collision')
    hashes.add(hash)
  }
  // 本地 credentials 表以 uid 为主键。发现相同 uid 跨分片时必须停下。
  for (const id of Object.keys(images.cn)) {
    if (id.startsWith('account:') && Object.hasOwn(images.global, id)) throw new Error('realm collision')
  }
}

export function projected(image: Image, changes: Patch[]): Image {
  const out = { ...image }
  for (const { id, after } of changes) {
    if (after === null) delete out[id]
    else out[id] = after
  }
  return out
}

// 浏览器只得到版本和联机状态。凭据只参与版本变化检测，从不返回原始值。
async function revision(value: unknown): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(value)))
  return Array.from(new Uint8Array(bytes).slice(0, 16), x => x.toString(16).padStart(2, '0')).join('')
}
export async function panelSyncStatus(env: Env) {
  const local = env.LOCAL_SYNC
  if (!local && !env.FLR_SYNC_SECRET) return { enabled: false, role: 'standalone', state: 'disabled', revision: { accounts: '', models: '', keys: '' } }
  const [cn, global] = await Promise.all([shard(env, 'cn').syncSnapshot(), shard(env, 'global').syncSnapshot()])
  if (!cn || !global) throw new Error('同步状态暂不可用')
  const groups: Record<'accounts' | 'keys' | 'models', Image> = {accounts:{},keys:{},models:{}}
  for (const [name, snap] of [['cn', cn], ['global', global]] as const) {
    for (const [id, data] of Object.entries(snap.image)) {
      const which = id.startsWith('account:') ? 'accounts' : id.startsWith('key:') ? 'keys' : 'models'
      groups[which][name + '/' + id] = data
    }
  }
  const [accounts, models, keys] = await Promise.all([revision(groups.accounts), revision(groups.models), revision(groups.keys)])
  const lastSuccessAt = local?.lastSuccessAt ?? cn.lastSeen
  let state = local?.state ?? 'offline'
  if (!local && Date.now() - lastSuccessAt < 25_000) {
    const head = {cn: await digests(cn.image), global: await digests(global.image)}
    state = await revision(head) === cn.confirmed ? 'ok' : 'pending'
  }
  return {
    enabled: true, role: local ? 'local' : 'cloud', lastSuccessAt,
    state,
    revision: { accounts, models, keys },
  }
}

export async function peerHandler(request: Request, env: Env, invalidate: () => void): Promise<Response> {
  const secret = env.FLR_SYNC_SECRET
  if (!secret || secret.length < 40 || env.LOCAL_SYNC || !request.url.startsWith('https://')) return deny(404)
  if (request.method !== 'POST' || request.headers.get('content-type') !== 'application/json' ||
      request.headers.has('origin') || request.headers.has('authorization') || request.headers.has('x-api-key')) return deny(401)
  let msg: PeerRequest
  try {
    const raw = await readJsonCapped(request, ENVELOPE_SIZE)
    msg = await decryptCredential<PeerRequest>(secret, JSON.stringify(raw))
    if (msg.direction !== 'local-v1' || typeof msg.preview !== 'boolean' ||
        !Number.isSafeInteger(msg.at) || Math.abs(msg.at - Date.now()) > 45_000 ||
        typeof msg.nonce !== 'string' || !/^[0-9a-f-]{36}$/.test(msg.nonce)) return deny(401)
  } catch { return deny(401) }
  try {
    const confirmed = !msg.preview && msg.proposals.cn.base && msg.proposals.global.base
      ? await revision({cn: msg.proposals.cn.base, global: msg.proposals.global.base}) : undefined
    const [cn, global] = await Promise.all([
      shard(env, 'cn').syncSnapshot(msg.nonce, confirmed), shard(env, 'global').syncSnapshot(),
    ])
    if (!cn || !global) return deny(409)
    const [a, b] = await Promise.all([
      reconcile(cn.image, msg.proposals.cn), reconcile(global.image, msg.proposals.global),
    ])
    checkShards({ cn: projected(cn.image, a.apply), global: projected(global.image, b.apply) })
    const reply: PeerResponse = {
      direction: 'cloud-v1', nonce: msg.nonce, at: Date.now(), preview: msg.preview,
      replies: { cn: a.reply, global: b.reply }, counts: { cn: a.apply.length, global: b.apply.length },
    }
    const body = await encryptCredential(secret, reply)
    if (body.length > ENVELOPE_SIZE) return deny(413)
    if (!msg.preview) {
      for (const [realm, op] of [['cn', a], ['global', b]] as const) {
        if (op.apply.length === 0) continue
        if (!(await shard(env, realm).syncApply(op.apply))) return deny(409)
        invalidate()
      }
    }
    return new Response(body, { headers: noStore })
  } catch { return deny(503) }
}

export async function exchange(
  peer: Peer, proposals: Pair<Proposal>, preview: boolean, send: typeof fetch = fetch,
): Promise<PeerResponse> {
  const origin = new URL(peer.origin)
  if (origin.protocol !== 'https:' || origin.origin !== peer.origin || peer.secret.length < 40) throw new Error('invalid peer')
  const msg: PeerRequest = { direction: 'local-v1', nonce: crypto.randomUUID(), at: Date.now(), proposals, preview }
  const body = await encryptCredential(peer.secret, msg)
  if (body.length > ENVELOPE_SIZE) throw new Error('sync request too large')
  const res = await send(origin.origin + PEER_PATH, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(18_000),
    headers: { 'content-type': 'application/json', 'user-agent': 'free-llm-router-peer/1.0' }, body,
  })
  if (res.status !== 200 || !res.headers.get('content-type')?.includes('application/json')) {
    await res.body?.cancel().catch(() => {})
    throw new Error('peer HTTP ' + res.status)
  }
  const raw = await readJsonCapped(res as unknown as Request, ENVELOPE_SIZE)
  const result = await decryptCredential<PeerResponse>(peer.secret, JSON.stringify(raw))
  if (result.direction !== 'cloud-v1' || result.nonce !== msg.nonce || result.preview !== preview ||
      !Number.isSafeInteger(result.at) || Math.abs(result.at - Date.now()) > 45_000) throw new Error('bad sync response')
  return result
}
