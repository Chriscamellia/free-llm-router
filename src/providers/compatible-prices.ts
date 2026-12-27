import { readTextCappedEx } from '../gateway/body.js'
import { AIHUB, OPENROUTER, KILO, VERCEL, documentedPrice, priceEndpoint, unknownPrice, type ModelBilling } from './catalog-billing.js'

export const AIHUB_PRICES = 'https://aihubmix.com/api/v1/models'
const sources = new Map([[AIHUB, AIHUB_PRICES], [OPENROUTER, OPENROUTER + '/models'],
  [KILO, KILO + '/models'], [VERCEL, VERCEL + '/models']])
export type Prices = ReadonlyMap<string, ModelBilling>
type PriceRecord = Record<string, unknown>
function object(value: unknown): PriceRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as PriceRecord : {}
}
function price(v: unknown): number | undefined {
  if (typeof v === 'string' && /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim())) v = Number(v)
  return typeof v === 'number' && v >= 0 && Number.isFinite(v) ? v : undefined
}

/** 不把缺项、空值、负数、工具费、图片单价、缓存或高阶用量费用误当成零价。 */
export function parsePrices(base: string, data: unknown): Prices {
  const out = new Map<string, ModelBilling>()
  if (!Array.isArray(data) || !sources.has(base)) return out
  const hub = base === AIHUB
  const tokenKeys = hub || base === VERCEL
  const source = hub ? 'AIHubMix 官方价格' : base === KILO ? 'Kilo 官方价格'
    : base === VERCEL ? 'Vercel 官方价格' : 'OpenRouter 官方价格'
  for (const row of data) {
    const m = object(row)
    const id = hub ? m.model_id : m.id
    if (typeof id !== 'string' || !id || id.length > 256) continue
    const p = object(m.pricing)
    const input = price(tokenKeys ? p.input : p.prompt)
    const output = price(tokenKeys ? p.output : p.completion)
    const extra = Object.entries(p).filter(([k]) => k !== 'tiers').map(([, v]) => price(v))
    if (m.pricing_lines != null) {
      if (!Array.isArray(m.pricing_lines)) extra.push(undefined)
      else for (const line of m.pricing_lines) extra.push(price(object(line).cost_usd))
    }
    const tiers = Array.isArray(p.tiers) ? p.tiers.map(object) : []
    if (p.tiers != null && !Array.isArray(p.tiers)) extra.push(undefined)
    for (const t of tiers) {
      extra.push(price(t.input), price(t.output))
      for (const [k, v] of Object.entries(t)) if (k !== 'tier') extra.push(price(v))
    }
    const paid = extra.some((v) => v !== undefined && v > 0)
    const zero = input === 0 && output === 0 && extra.every((v) => v === 0)
    if (!paid && (!zero || (base === KILO && m.isFree !== true) || (base === VERCEL && m.type !== 'language'))) continue
    const b: ModelBilling = { kind: paid ? 'paid' : 'free', source }
    if (!paid) b.note = hub ? '输入输出零价，新号共试用 10 次，单次充值至少 $1 后有每日共享额度'
      : base === KILO && m.mayTrainOnYourPrompts === true ? '输入输出零价，供应商可能将提示词用于训练'
      : '输入输出零价，可能有账户、额度或速率限制'
    if (paid && hub && m.types === 'llm' && input !== undefined && output !== undefined && (input || output)) {
      b.input = input
      b.output = output
      const first = tiers[0]
      if (first && tiers.length === 1 && object(first.tier).type === 'context') {
        const above = price(object(first.tier).size)
        const i = price(first.input)
        const o = price(first.output)
        if (above && i !== undefined && o !== undefined) b.higher = { above, input: i, output: o }
      }
      if (tiers.length && !b.higher) b.note = '基础档价格，阶梯单价另计'
    }
    if (paid && b.input === undefined) b.note = base === VERCEL || base === KILO
      ? '有按量标价，实际扣款取决于赠送额度及套餐' : '有收费项，具体计价单位见供应商'
    if (out.has(id)) out.set(id, unknownPrice('价格目录中存在重复的模型 ID'))
    else out.set(id, b)
  }
  return out
}

const cache = new Map<string, { expires: number; prices: Prices }>()
const pending = new Map<string, Promise<Prices>>()
export function resetPriceCache() { cache.clear() }

export async function publicPrices(base: string, force = false): Promise<Prices> {
  const key = priceEndpoint(base)
  const url = sources.get(key)
  if (!url) return new Map()
  const prev = cache.get(key)
  if (!force && prev && prev.expires > Date.now()) return prev.prices
  const busy = pending.get(key)
  if (busy) return busy
  const task = (async () => {
    // 仅请求固定官方公开地址，既不转发账号凭据，也不跟随跳转。
    const response = await fetch(url, {
      headers: { accept: 'application/json' }, redirect: 'manual', signal: AbortSignal.timeout(8_000),
    })
    if (!response.ok) { await response.body?.cancel(); return new Map<string, ModelBilling>() }
    const body = await readTextCappedEx(response, 6 * 1024 * 1024)
    return body.truncated ? new Map<string, ModelBilling>() : parsePrices(key, object(JSON.parse(body.text)).data)
  })().catch((): Prices => new Map()).then((prices) => {
    cache.set(key, { prices, expires: Date.now() + (prices.size ? 5 * 60_000 : 30_000) })
    return prices
  }).finally(() => pending.delete(key))
  pending.set(key, task)
  return task
}

export function modelBilling(base: string, id: string, prices: Prices): ModelBilling {
  return prices.get(id) ?? documentedPrice(base, id) ?? unknownPrice()
}

// AIHubMix 的定价接口还包括图像和历史条目。导入页只补当前兼容目录可见的 ID。
let hubList: { expires: number; ids: Set<string> } | undefined
let hubPending: Promise<Set<string>> | undefined
async function publicHubIds(force: boolean): Promise<Set<string>> {
  if (!force && hubList && hubList.expires > Date.now()) return hubList.ids
  if (hubPending) return hubPending
  hubPending = (async () => {
    const res = await fetch(AIHUB + '/models', {
      headers: { accept: 'application/json' }, redirect: 'manual', signal: AbortSignal.timeout(8_000),
    })
    if (!res.ok) { await res.body?.cancel(); return new Set<string>() }
    const body = await readTextCappedEx(res, 2 * 1024 * 1024)
    const data = body.truncated ? undefined : object(JSON.parse(body.text)).data
    const ids = new Set<string>()
    if (Array.isArray(data)) for (const row of data) {
      const id = object(row).id
      if (typeof id === 'string' && id.length <= 256) ids.add(id)
    }
    return ids
  })().catch(() => new Set<string>()).then((ids) => {
    hubList = { ids, expires: Date.now() + 60_000 }
    return ids
  }).finally(() => { hubPending = undefined })
  return hubPending
}

/** 只返回公开模型和标价，决不暴露账号、用户自定义地址或 Key。 */
export async function importPrices(force: boolean) {
  const [hub, router, kilo, vercel, live] = await Promise.all([
    publicPrices(AIHUB, force), publicPrices(OPENROUTER, force),
    publicPrices(KILO, force), publicPrices(VERCEL, force), publicHubIds(force),
  ])
  return {
    aihubmix: [...live].map((id) => [id, modelBilling(AIHUB, id, hub)] as const),
    openrouter: [...router].filter(([id, b]) => id.endsWith(':free') && b.kind === 'free'),
    'kilo-ai-gateway': [...kilo], 'vercel-ai-gateway': [...vercel],
  }
}
