/**
 * 通用 OpenAI Chat Completions 兼容供应商。
 *
 * 用途：接入 `awesome-free-ai-apis` 清单里那些**本面板未单独适配**的免费服务。
 * 仓库文档（guides/quickstart.md）明确：接任意一家只需要三样东西：
 *   base URL、API key、model ID。
 * 因此这里不猜端点、不做厂商特判，用户显式提供 base URL + Key 即可。
 *
 * ⚠️ 纪律：
 * - `bareStringPattern` 刻意不声明 —— 裸 `sk-` 不能自动识别（会被 opencode/meoo 抢走），
 *   必须显式声明 `provider: 'openai-compatible'` 并带 base URL。
 * - 请求体走 `preparedBodyKind:'passthrough'`，由 DO 代算序列化，避免 Workers CPU 超限。
 */

import {
  ProviderError,
  type ChatRequest,
  type Provider,
  type ProviderCredential,
  type ProviderModel,
} from './types.js'

import { AIHUB, cleanProviderName } from './catalog-billing.js'
import { validateSelection, writeSelection } from './compatible-models.js'
import { modelBilling, publicPrices } from './compatible-prices.js'

export const OPENAI_COMPATIBLE_ID = 'openai-compatible'
export const OPENAI_COMPATIBLE_NAME = 'OpenAI 兼容（自定义端点）'

const utf8 = new TextEncoder()
const CHAT_TIMEOUT_MS = 120_000

/** extras 键：base URL 与可选标签 / 默认模型。 */
export const BASE_URL_EXTRA = 'baseUrl'
export const LABEL_EXTRA = 'label'
export const DEFAULT_MODEL_EXTRA = 'defaultModel'

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function pick(record: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const v = text(record[key])
    if (v !== '') return v
  }
  return ''
}

/** 简单的确定性摘要（同步，parseCredential 不能 await）。 */
function shortHash(input: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

/** 去掉尾部斜杠，避免 `${base}/chat/completions` 出现双斜杠。 */
function normalizeBase(raw: string): string {
  const base = raw.replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(base)) {
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      message: `base URL 必须以 http:// 或 https:// 开头：${raw}`,
    })
  }
  return base
}

function asRecord(input: unknown): Record<string, unknown> | undefined {
  if (input !== null && typeof input === 'object' && !Array.isArray(input)) return input as Record<string, unknown>
  if (typeof input === 'string') {
    const trimmed = input.trim()
    if (trimmed.startsWith('{')) {
      try {
        const parsed: unknown = JSON.parse(trimmed)
        if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>
      } catch {
        // 下面统一报错
      }
    }
  }
  return undefined
}

/** 是不是「看起来像自定义端点凭据」——只认独有的 base URL 字段。 */
export function matchesOpenAICompatibleShape(input: Record<string, unknown>): boolean {
  return pick(input, ['baseUrl', 'base_url', 'endpoint', 'apiBase']) !== ''
    && pick(input, ['apiKey', 'api_key', 'key', 'token']) !== ''
}

export function parseCredential(input: unknown): ProviderCredential {
  const record = asRecord(input)
  if (record === undefined) {
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      httpStatus: 400,
      message:
        '通用 OpenAI 兼容凭据必须是 JSON 对象，例如 {"provider":"openai-compatible",'
        + '"baseUrl":"https://api.groq.com/openai/v1","apiKey":"...","label":"Groq"}。'
        + '裸 API Key 无法知道该往哪个端点发，请同时提供 base URL。',
    })
  }
  const baseUrl = normalizeBase(pick(record, ['baseUrl', 'base_url', 'endpoint', 'apiBase']))
  const apiKey = pick(record, ['apiKey', 'api_key', 'key', 'token'])
  if (apiKey === '') {
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      httpStatus: 400,
      message: `缺少 API Key（字段 apiKey）；base URL = ${baseUrl}。`,
    })
  }
  const label = cleanProviderName(pick(record, ['label', 'name', 'providerName']))
  const defaultModel = pick(record, ['defaultModel', 'model', 'modelId'])
  const models = record.models === undefined ? (defaultModel ? [defaultModel] : []) : record.models
  const extras: Record<string, string> = { [BASE_URL_EXTRA]: baseUrl, [LABEL_EXTRA]: label }
  try {
    const only = Array.isArray(models) && models.length === 1 && typeof models[0] === 'string' ? models[0].trim() : ''
    writeSelection(extras, validateSelection(defaultModel || only, models, [apiKey]))
  } catch (e) {
    throw new ProviderError({ provider: OPENAI_COMPATIBLE_ID, httpStatus: 400, message: e instanceof Error ? e.message : '无效的模型设置。' })
  }
  const uid = `oa_${shortHash(baseUrl + '|' + apiKey)}`
  const nickname = label !== '' ? label : new URL(baseUrl).host
  return {
    provider: OPENAI_COMPATIBLE_ID,
    uid,
    accessToken: apiKey,
    refreshToken: '',
    expiresAt: 0,
    nickname,
    extras,
  }
}

function baseUrlOf(credential: ProviderCredential): string {
  const base = text(credential.extras[BASE_URL_EXTRA])
  if (base === '') {
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      httpStatus: 400,
      message: '该账号缺少 base URL，请重新导入（需带 baseUrl 字段）。',
    })
  }
  return normalizeBase(base)
}

/**
 * 模型目录缓存（2026-12-16）。
 *
 * 🔴 为什么必须有：面板「模型」页签打开的瞬间会对**每个免费 Key** 打一次
 * 上游 `/models`，而这类端点常常不存在、403 或直接挂起 20s；4 个账号串行下来
 * 用户要等几十秒才看到列表（实测反馈「模型出来很慢」）。
 * 与网关和供应商页的 60 秒缓存一致，避免页面已刷新而底层仍返回旧目录。
 * 同一分钟内重复开页签复用成功或失败的结果，手动刷新主动清除。
 *
 * 缓存放在模块作用域：Worker 隔离实例内复用，本地 Node 长驻进程同样生效。
 */
const MODEL_DIR_TTL_MS = 60_000
type DirEntry = { at: number; models?: ProviderModel[]; error?: ProviderError }
const modelDirCache = new Map<string, DirEntry>()
// 换 Key 或手动刷新后，旧请求即使最后完成，也不能写回已经清掉的模型目录。
const directoryReads = new Map<string, symbol>()

/** 账号删除 / 重新导入时可主动清掉它的目录缓存（按 uid 前缀）。 */
export function clearModelDirCache(uid?: string): void {
  for (const cache of [modelDirCache, directoryReads]) {
    if (uid === undefined) cache.clear()
    else for (const key of cache.keys()) if (key.startsWith(`${uid}|`)) cache.delete(key)
  }
}

/** 真正打上游；与缓存逻辑分开，便于把成功和失败都记进缓存。 */
async function fetchModels(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderModel[]> {
  const base = baseUrlOf(credential)
  const url = base + '/models'
  const priceRequest = publicPrices(base)
  let response: Response
  try {
    response = await fetch(url, {
      // AIHubMix 的模型清单公开可读，读取它无需发送旧凭据。
      headers: base === AIHUB ? { accept: 'application/json' }
        : { authorization: 'Bearer ' + credential.accessToken, accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
    })
  } catch (error) {
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      httpStatus: 502,
      message: `请求上游模型目录失败：${url}；${error instanceof Error ? error.message : String(error)}`,
    })
  }
  if (!response.ok) {
    const raw = await response.text().catch(() => '')
    const detail = response.status === 401 || /invalid[ _-]*(?:api[ _-]*)?key/i.test(raw)
      ? '上游拒绝了 API Key，请核对密钥和权限' : raw.replaceAll(credential.accessToken, '[已隐藏]').slice(0, 300)
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      httpStatus: response.status,
      message: `上游模型目录返回 ${response.status}：${detail}`,
    })
  }
  const payload: unknown = await response.json().catch(() => undefined)
  const rows = payload !== null && typeof payload === 'object' && Array.isArray((payload as { data?: unknown }).data)
    ? (payload as { data: unknown[] }).data
    : undefined
  if (rows === undefined) {
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      message: `上游模型目录格式不符合 OpenAI 规范（缺少 data 数组）：${url}`,
    })
  }
  const prices = await priceRequest
  const models: ProviderModel[] = []
  for (const row of rows) {
    const id = row !== null && typeof row === 'object' ? text((row as { id?: unknown }).id) : ''
    if (id === '') continue
    const billing = modelBilling(base, id, prices)
    models.push({ id, name: id, contextWindow: 0, maxOutput: 0, supportsImage: false, isFree: billing.kind === 'free', billing })
  }
  if (models.length === 0) {
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      message: `上游模型目录为空：${url}`,
    })
  }
  return models
}

/** 带缓存的目录拉取：成功和失败都缓存 60 秒（都按 account uid + base URL 区分）。 */
export async function listModels(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderModel[]> {
  const base = baseUrlOf(credential)
  const key = `${credential.uid}|${base}`
  const cached = modelDirCache.get(key)
  if (cached !== undefined) {
    if (Date.now() - cached.at < MODEL_DIR_TTL_MS) {
      if (cached.models !== undefined) return cached.models
      throw cached.error ?? new ProviderError({ provider: OPENAI_COMPATIBLE_ID, message: '模型目录暂不可用' })
    }
    modelDirCache.delete(key)
  }
  const read = Symbol()
  directoryReads.set(key, read)
  try {
    const models = await fetchModels(credential, signal)
    if (directoryReads.get(key) === read) modelDirCache.set(key, { at: Date.now(), models })
    return models
  } catch (error) {
    const failure = error instanceof ProviderError
      ? error
      : new ProviderError({
          provider: OPENAI_COMPATIBLE_ID,
          message: error instanceof Error ? error.message : String(error),
        })
    if (directoryReads.get(key) === read) modelDirCache.set(key, { at: Date.now(), error: failure })
    throw failure
  } finally {
    if (directoryReads.get(key) === read) directoryReads.delete(key)
  }
}

/** 原样透传 OpenAI Chat Completions 请求，仅替换 model / stream。 */
export async function chat(credential: ProviderCredential, request: ChatRequest): Promise<Response> {
  const requested = request.model.trim()
  const fallback = text(credential.extras[DEFAULT_MODEL_EXTRA])
  // BeatAPI 等客户端默认发 `model: "auto"`；上游没有叫 auto 的模型，
  // 必须换成导入时预填的真实 model ID，否则报「This token has no access to model auto」。
  const needsResolve = requested === '' || requested.toLowerCase() === 'auto'
  const model = needsResolve ? fallback : requested
  if (model === '') {
    throw new ProviderError({
      provider: OPENAI_COMPATIBLE_ID,
      httpStatus: 400,
      message: '缺少模型 ID：调用时用 `openai-compatible/<模型 ID>`，或在导入时提供 defaultModel（auto 也靠它解析）。',
    })
  }
  const url = `${baseUrlOf(credential)}/chat/completions`
  // ⚠️ DO 代算的 preparedBody 里写死的是客户端原始 model（这里是 auto），
  // 只在需要解析 auto 时本地重建；正常路径仍用代算字节，保住大请求的 CPU 预算。
  const body = needsResolve
    ? utf8.encode(JSON.stringify({ ...request.body, model, stream: true }))
    : (request.preparedBody ?? utf8.encode(JSON.stringify({ ...request.body, model, stream: true })))
  return fetch(url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${credential.accessToken}`,
      'content-type': 'application/json',
      accept: 'text/event-stream',
    },
    body,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(CHAT_TIMEOUT_MS)]),
  })
}

export const openAICompatibleProvider: Provider = {
  id: OPENAI_COMPATIBLE_ID,
  name: OPENAI_COMPATIBLE_NAME,
  capabilities: {
    login: false,
    loginBlockedReason:
      '兼容端点没有统一的登录协议：请到供应商官网申请 API Key 凭据，'
      + '在面板「添加免费 API Key」里选对应端点、粘贴 Key 与模型 ID 导入。',
    listModels: true,
    chat: true,
    balance: false,
    checkin: false,
    checkinBlockedReason:
      '计费和额度由上游按账号决定，没有可调用的签到端点；'
      + '请到供应商官网查看额度规则。',
  },
  matchesShape: matchesOpenAICompatibleShape,
  parseCredential,
  listModels,
  chat,
  preparedBodyKind: 'passthrough',
}
