import { readTextCappedEx } from '../gateway/body.js'

// 地址固定，禁止跟随重定向。上游只提供模型信息，申领链接和密钥投递地址由内置模板决定。
const SOURCE = 'https://raw.githubusercontent.com/RitOnchain/awesome-free-ai-apis/main/data/models.json'
const MAX_BYTES = 1024 * 1024
const MAX_ROWS = 4096
const TTL_MS = 30 * 60_000
const RETRY_MS = 60_000

type FreeModel = {
  provider: string
  id: string
  name: string
  family: string
  type: string
  vision: boolean
}
type Catalog = { models: FreeModel[]; stale: boolean }

let cached: Catalog = { models: [], stale: true }
let nextUpdate = 0
let pending: Promise<Catalog> | undefined

function parseRows(data: unknown): FreeModel[] {
  if (!Array.isArray(data) || data.length > MAX_ROWS) throw new Error('免费模型清单格式异常')
  const models: FreeModel[] = []
  const seen = new Set<string>()
  for (const row of data) {
    if (!row || typeof row !== 'object') continue
    const { provider, id, name, family, type, vision } = row
    // 仓库中有仅列出供应商、没有实际模型 ID 的占位项。
    if (
      typeof provider !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,79}$/.test(provider) ||
      typeof id !== 'string' || !/^[a-zA-Z0-9@][a-zA-Z0-9_@.+:/-]{0,255}$/.test(id) || id.includes('//') ||
      typeof name !== 'string' || !name.trim() || name.length > 160 || /[\p{Cc}\p{Cf}]/u.test(name) ||
      typeof family !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.+-]{0,127}$/.test(family) ||
      typeof type !== 'string' || !/^[a-z][a-z0-9_-]{0,39}$/.test(type) ||
      typeof vision !== 'boolean'
    ) continue
    const key = provider + '/' + id
    if (seen.has(key)) continue
    seen.add(key)
    models.push({ provider, id, name: name.trim(), family, type, vision })
  }
  if (!models.length) throw new Error('免费模型清单没有有效记录')
  return models
}

async function refresh(): Promise<Catalog> {
  try {
    const options = {
      method: 'GET',
      redirect: 'manual',
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    } as const
    const response = await fetch(SOURCE, options)
    if (response.status !== 200 || Number(response.headers.get('content-length')) > MAX_BYTES) {
      await response.body?.cancel().catch(() => undefined)
      throw new Error('免费模型清单暂时无法更新')
    }
    const { text, truncated } = await readTextCappedEx(response, MAX_BYTES)
    if (truncated) throw new Error('免费模型清单过大')
    cached = { models: parseRows(JSON.parse(text)), stale: false }
    nextUpdate = Date.now() + TTL_MS
  } catch {
    // 保留最近一次有效数据，断网时不让每次打开面板都等待超时。
    cached = { models: cached.models, stale: true }
    nextUpdate = Date.now() + RETRY_MS
  }
  return cached
}

/** 自动读取每半小时更新一次。手动刷新跳过缓存，同时打开多个面板只发一次请求。 */
export async function freeCatalogUpdates(force: boolean): Promise<Catalog> {
  if (pending) return pending
  if (!force && Date.now() < nextUpdate) return cached
  pending = refresh()
  try {
    return await pending
  } finally {
    pending = undefined
  }
}
