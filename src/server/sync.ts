import type { DatabaseSync } from 'node:sqlite'
import type { NodeRuntimeContext } from './env.js'
import { encryptCredential, decryptCredential } from '../store/crypto.js'
import { accept, canonical, digests, propose } from '../sync/merge.js'
import {
  checkShards, exchange, projected, REALMS, shard, type Image, type LocalSync, type Peer, type Pair,
} from '../sync/transport.js'

// 只允许本机维护工具写入配对。没有创建配对的 HTTP 管理接口。
const PREFIX = 'flr_replica_v1'
type Baseline = Pair<Record<string, string>>
function read(db: DatabaseSync, key: string) {
  return db.prepare('SELECT value FROM system_kv WHERE prefix=? AND key=?').get(PREFIX, key)?.value as string | undefined
}

export function hasReplica(db: DatabaseSync): boolean {
  return read(db, 'peer') !== undefined
}

export async function pairOnce(runtime: NodeRuntimeContext, peer: Peer): Promise<void> {
  const url = new URL(peer.origin)
  if (url.origin !== peer.origin || url.protocol !== 'https:' || !/^[A-Za-z0-9_-]{43}$/.test(peer.secret)) {
    throw new Error('配对信息无效')
  }
  const encrypted = await encryptCredential(runtime.env.CREDENTIAL_KEY!, peer)
  runtime.db.prepare('INSERT INTO system_kv (prefix,key,value) VALUES (?,?,?)').run(PREFIX, 'peer', encrypted)
}

export async function readPeer(runtime: NodeRuntimeContext): Promise<Peer> {
  const encrypted = read(runtime.db, 'peer')
  if (!encrypted) throw new Error('尚未配对')
  return decryptCredential<Peer>(runtime.env.CREDENTIAL_KEY!, encrypted)
}

function totals(pair: Pair<Image>) {
  const ids = REALMS.flatMap(realm => Object.keys(pair[realm]))
  return {
    accounts: ids.filter(id => id.startsWith('account:')).length,
    keys: ids.filter(id => id.startsWith('key:')).length,
    settings: ids.filter(id => id.startsWith('config:')).length,
  }
}

export async function syncOnce(
  runtime: NodeRuntimeContext, peer: Peer, preview = false, send: typeof fetch = fetch,
) {
  const { db, env } = runtime
  const saved = read(db, 'baseline')
  const base: Baseline | undefined = saved === undefined ? undefined : JSON.parse(saved)
  if (saved !== undefined && (!base?.cn || !base?.global)) throw new Error('同步基线不完整')
  const pools = {cn: shard(env, 'cn'), global: shard(env, 'global')}
  const [cn, global] = await Promise.all(REALMS.map(realm => pools[realm].syncRead()))
  const images = {cn: cn!, global: global!}
  checkShards(images)
  const [a, b] = await Promise.all([propose(images.cn, base?.cn), propose(images.global, base?.global)])
  const { replies, counts } = await exchange(peer, {cn: a, global: b}, preview, send)
  const [left, right] = await Promise.all([
    accept(images.cn, a, replies.cn), accept(images.global, b, replies.global),
  ])
  const changes = {cn: left, global: right}
  const next = {cn: projected(images.cn, left), global: projected(images.global, right)}
  checkShards(next)
  const head = {cn: replies.cn.head, global: replies.global.head}
  const pulled = left.length + right.length
  if (!preview) {
    for (const realm of REALMS) {
      if (changes[realm].length && !(await pools[realm].syncApply(changes[realm]))) {
        throw new Error('本地并发修改，稍后重试')
      }
    }
    // 双方确认的版本就是本次收发的摘要。仅核实下载项，不能让正在上传时产生的
    // 新编辑被误判为双改，下一轮应当从刚刚成功上传的版本继续推送。
    const encoded = canonical(head)
    if (encoded !== saved || pulled > 0) {
      for (const realm of REALMS) {
        if (!changes[realm].length) continue
        const actual = await digests(await pools[realm].syncRead())
        if (changes[realm].some(({id}) => actual[id] !== head[realm][id])) {
          throw new Error('本地记录已变化，稍后重试')
        }
      }
      db.prepare('INSERT INTO system_kv (prefix,key,value) VALUES (?,?,?) ON CONFLICT(prefix,key) DO UPDATE SET value=excluded.value')
        .run(PREFIX, 'baseline', encoded)
    }
  }
  return {
    first: base === undefined, preview, local: totals(images), merged: totals(next),
    pulled, pushed: counts.cn + counts.global, conflicts: replies.cn.conflicts + replies.global.conflicts,
  }
}

export function startReplica(runtime: NodeRuntimeContext, invalidate: () => void): LocalSync {
  let stopped = false
  let pending = false
  let running = false
  let fails = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let peer: Peer | undefined
  const state: LocalSync = {
    state: 'pending', lastSuccessAt: 0,
    wake() {
      if (stopped) return
      pending = true
      state.state = 'pending'
      if (!running) schedule(250)
    },
    stop() {
      stopped = true
      clearTimeout(timer)
    },
  }
  function schedule(delay: number) {
    clearTimeout(timer)
    if (!stopped) timer = setTimeout(run, delay).unref()
  }
  async function run() {
    if (stopped || running) return
    running = true
    pending = false
    try {
      peer ??= await readPeer(runtime)
      const report = await syncOnce(runtime, peer)
      if (report.pulled) invalidate()
      fails = 0
      state.lastSuccessAt = Date.now()
      state.state = pending ? 'pending' : report.conflicts ? 'conflict' : 'ok'
    } catch {
      if (!stopped && fails === 0) console.warn('[同步] 本地继续独立运行，正在等待重试。')
      fails = Math.min(fails + 1, 4)
      state.state = 'offline'
    } finally {
      running = false
      schedule(pending ? 250 : fails ? Math.min(30_000, 2500 * 2 ** fails) : 5_000)
    }
  }
  schedule(0)
  return state
}
