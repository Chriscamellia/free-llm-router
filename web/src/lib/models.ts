import { feeBadge, rowBilling, type BillingKind, type ModelBilling } from './billing'
import type { ProviderModelCatalog } from './queries'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'
import { api } from './api'

export interface GatewayModel {
  billing?: ModelBilling
  sourceNames?: readonly string[]
  id: string
  name?: string
  owned_by: string
  available?: boolean
  catalogStale?: boolean
  /** 上游下发的倍率字符串，如 "x0.00" / "x1.5"。 */
  credits?: string
  priceFactor?: number
  isFree?: boolean
  /** 上下文窗口（OpenRouter 风格字段）。 */
  context_length?: number
  top_provider?: { context_length?: number; max_completion_tokens?: number }
  architecture?: { input_modalities?: string[] }
  /** 上游明确列出的思考档位（如 `['low','high','max']`）。 */
  reasoning_efforts?: string[]
  reasoning_default_effort?: string
}

interface BuiltinModel {
  id: string
  name: string
  provider: string
  providerName?: string
  isFree?: boolean
}

export interface ModelCatalog {
  models: GatewayModel[]
  /** true = 网关没拉到真实模型，展示的是内置清单。 */
  fallback: boolean
  disabledCount: number
  errors: { provider: string; error: string }[]
}

export const isAggregate = (id: string) => id.startsWith('aggregate/')

export function useModelCatalog(enabled = true, autoRefresh = false) {
  const qc = useQueryClient()
  const queryKey = ['models'] as const
  const load = async (force: boolean, signal: AbortSignal): Promise<ModelCatalog> => {
    const started = Date.now()
    const remote = await api<{
      data?: GatewayModel[]
      disabledCount?: number
      errors?: { provider: string; error: string }[]
      providerModels?: Record<string, ProviderModelCatalog>
    }>('/admin/models/catalog' + (force ? '?refresh=1' : ''), { signal, timeoutMs: 60_000 }).catch((error) => {
      if (signal.aborted || force || qc.getQueryData(queryKey)) throw error
      return undefined
    })
    // 这里的开关和账号来源来自同一次查询。不能从已过滤的公开模型反推停用状态。
    if (!signal.aborted && qc.isMutating({ mutationKey: ['model-settings'] }) === 0) {
      for (const [provider, result] of Object.entries(remote?.providerModels ?? {})) {
        const key = ['provider-models', provider]
        const existing = qc.getQueryState(key)
        if (existing?.fetchStatus === 'fetching' || (existing?.dataUpdatedAt ?? 0) > started) continue
        qc.setQueryData(key, result)
      }
    }
    // 只在登录面板建立供应商搜索索引，公共 API 不暴露账号来源。
    const sources = new Map((remote?.providerModels?.['openai-compatible']?.models ?? []).map((m) =>
      ['openai-compatible/' + m.id, [...new Set((m.accounts ?? []).map((a) => a.label))]] as const))
    const live = (remote?.data ?? []).map((m) => sources.has(m.id) ? { ...m, sourceNames: sources.get(m.id) } : m)
    const meta = { disabledCount: remote?.disabledCount ?? 0, errors: remote?.errors ?? [] }
    const real = live.some((m) => !isAggregate(m.id) && !['web', 'unified'].includes(m.owned_by))
    if (real || remote?.providerModels && Object.keys(remote.providerModels).length > 0) {
      return { models: live, fallback: false, ...meta }
    }
    const builtin = await api<{ data?: BuiltinModel[] }>('/admin/models/builtin', { signal }).catch(() => undefined)
    if (!builtin?.data?.length) return { models: live, fallback: false, ...meta }
    return {
      models: builtin.data.map((b) => ({ id: b.id, name: b.name, owned_by: b.provider, isFree: false, catalogStale: true })),
      fallback: true, ...meta,
    }
  }
  const query = useQuery({
    queryKey, enabled, queryFn: ({ signal }) => load(false, signal),
    staleTime: 60_000,
    refetchInterval: autoRefresh ? 60_000 : false, refetchIntervalInBackground: false,
  })
  const refresh = async () => {
    if (query.isFetching || !enabled) return
    await qc.fetchQuery({ queryKey, queryFn: ({ signal }) => load(true, signal), retry: false, staleTime: 0 }).catch(() => undefined)
  }
  return { ...query, refresh }
}

// ── 资费检测结果：存 localStorage，跨刷新保留 ──

export interface ProbeResult {
  billing?: ModelBilling
  ok: boolean
  isFree: boolean
  credit: number
  status: string
  error?: string
  officialCredits?: string
  at: number
}

/**
 * 检测结果缓存按**应用版本**隔离 + 24h 过期。
 *
 * ⚠️ 曾用固定 key `model_probe_cache` 且永不过期：服务端修复（如 MiniMax 签到
 * 入账 / 402 分类）后，面板仍会显示旧版本缓存的「不可用」，让用户误以为
 * 模型依然不支持。换版本即自动失效，旧 key 顺带清理。
 */
const PROBE_TTL_MS = 24 * 60 * 60 * 1000
const LEGACY_KEY = 'model_probe_cache'
const KEY = `model_probe_cache_billing2_${__APP_VERSION__}`
let cache: Record<string, ProbeResult> = read()
const subs = new Set<() => void>()

function read(): Record<string, ProbeResult> {
  try {
    localStorage.removeItem(LEGACY_KEY)
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, ProbeResult>
    const now = Date.now()
    const fresh: Record<string, ProbeResult> = {}
    for (const [id, v] of Object.entries(raw)) {
      if (v && typeof v.at === 'number' && now - v.at < PROBE_TTL_MS) fresh[id] = v
    }
    return fresh
  } catch {
    return {}
  }
}
function write(next: Record<string, ProbeResult>) {
  cache = next
  try {
    if (Object.keys(next).length) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    /* 隐私模式等写不进去就算了 */
  }
  for (const f of subs) f()
}

export function useProbeCache() {
  const snap = useSyncExternalStore(
    useCallback((f: () => void) => {
      subs.add(f)
      return () => subs.delete(f)
    }, []),
    () => cache,
  )
  return { cache: snap, clear: () => write({}) }
}

export async function probeModel(m: GatewayModel): Promise<ProbeResult> {
  // 批量检测直接读取同一次目录的计费证据，避免为数百个模型重复请求整张价格表。
  if (m.owned_by === 'openai-compatible') {
    const billing = rowBilling(m, m.owned_by)!
    const badge = feeBadge(billing)
    return { ok: true, isFree: billing.kind === 'free', credit: -1, billing,
      status: badge.label + ' · ' + badge.title, at: Date.now() }
  }
  let r: Omit<ProbeResult, 'at'>
  try {
    r = await api<Omit<ProbeResult, 'at'>>('/admin/models/probe', {
      json: { model: m.id, credits: m.credits ?? '' },
      timeoutMs: 90_000,
    })
  } catch (e) {
    r = {
      ok: false,
      isFree: false,
      credit: -1,
      status: '检测失败',
      error: e instanceof Error ? e.message : String(e),
    }
  }
  const res = { ...r, at: Date.now() }
  write({ ...cache, [m.id]: res })
  return res
}

export function useProbe() {
  return useMutation({ mutationFn: probeModel })
}

/** 新目录的计费证据优先于历史检测。 */
export function priceOf(m: GatewayModel, probe?: ProbeResult): { label: string; tone: 'success' | 'warning' | 'danger'; title?: string } | undefined {
  const info = rowBilling(m, m.owned_by)
  if (info) return feeBadge(info, m.priceFactor)
  if (isAggregate(m.id)) return { tone: 'warning', label: '随渠道' }
  if (probe) {
    if (!probe.ok)
      return {
        label: probe.status || '不可用',
        tone: 'danger',
        title: probe.error,
      }
    if (probe.status?.includes('待确认')) return { tone: 'warning', label: '待确认', title: probe.status }
    if (probe.isFree) return { label: '免费', tone: 'success', title: probe.status }
    return {
      label: probe.credit > 0 ? `~${probe.credit} 积分/次` : probe.officialCredits ? `${probe.officialCredits} 倍率` : '计费',
      tone: 'warning',
      title: probe.status,
    }
  }
  // 0 是合法值（免费），不能写成 priceFactor || …
  const pf = typeof m.priceFactor === 'number' ? m.priceFactor : undefined
  if (m.isFree === true || pf === 0) return { label: '免费', tone: 'success' }
  if (pf !== undefined && Number.isFinite(pf))
    return {
      label: `x${pf.toLocaleString('zh-CN')}`,
      tone: 'warning',
      title: `计费倍率 ${pf}`,
    }
  if (m.credits) {
    const free = m.credits === 'x0.00' || m.credits === 'x0' || m.credits === '0'
    return free ? { label: '免费', tone: 'success' } : { label: `${m.credits} 倍率`, tone: 'warning' }
  }
  return { tone: 'warning', label: '待确认' }
}

export function priceKind(m: GatewayModel, probe?: ProbeResult): BillingKind {
  const b = rowBilling(m, m.owned_by)
  if (b) return b.kind
  if (isAggregate(m.id)) return 'unknown'
  const badge = priceOf(m, probe)
  if (badge?.label === '免费') return 'free'
  if (probe?.ok && probe.credit > 0 || m.priceFactor && m.priceFactor > 0 || m.credits && /^x?\d+(\.\d+)?$/i.test(m.credits)) return 'credits'
  return 'unknown'
}

export const isFreeModel = (m: GatewayModel, probe?: ProbeResult) => priceOf(m, probe)?.label === '免费'

// ── 每模型 1 亿 Token 消耗预估（账本实测校准 + 倍率推算） ──

export interface ModelCostRateStat {
  windows: number
  requests: number
  totalTokens: number
  deltaCredits: number
  creditsPer100M: number
}

export interface ModelCostEstimatesResp {
  ok: boolean
  windowDays: number
  models: Record<string, ModelCostRateStat>
}

export function useModelCostEstimates(enabled = true) {
  return useQuery({
    queryKey: ['model-cost-estimates'],
    enabled,
    queryFn: () => api<ModelCostEstimatesResp>('/admin/models/cost-estimates').catch(() => undefined),
    staleTime: 120_000,
  })
}

export interface Per100MEstimateDisplay {
  label: string
  sublabel?: string
  tone: 'success' | 'neutral' | 'warning'
  source: 'free' | 'measured' | 'calibrated' | 'reference'
  credits: number
  title: string
}

const REFERENCE_UNIT_RATE_BY_PROVIDER: Record<string, { rate: number; note: string }> = {
  buddy: {
    rate: 28_000,
    note: '按冷请求参考基准推算（高缓存 Agent 场景通常低至约 1/10），跑出真实扣分样本后自动校准',
  },
  workbuddy: {
    rate: 28_000,
    note: '按冷请求参考基准推算（高缓存 Agent 场景通常低至约 1/10），跑出真实扣分样本后自动校准',
  },
  raccoon: {
    rate: 10_000,
    note: '按商汤参考基准推算，跑出真实扣分样本后自动校准',
  },
}
const GENERIC_REFERENCE_UNIT_RATE = 10_000
const MIN_MEASURED_TOKENS = 50_000

/** 从全部模型与实测样本反算每个厂商 `x1.0` 倍率下每 1 亿 Token 的实测基准。 */
export function buildProviderUnitRates(
  allModels: readonly GatewayModel[],
  costStats: Record<string, ModelCostRateStat> | undefined,
): Map<string, number> {
  const out = new Map<string, number>()
  if (!costStats) return out
  const factorByModel = new Map<string, number>()
  for (const m of allModels) {
    if (typeof m.priceFactor === 'number' && Number.isFinite(m.priceFactor) && m.priceFactor > 0) {
      const bare = m.id.includes('/') ? m.id.slice(m.id.indexOf('/') + 1) : m.id
      factorByModel.set(`${m.owned_by}|${m.id}`, m.priceFactor)
      factorByModel.set(`${m.owned_by}|${m.owned_by}/${bare}`, m.priceFactor)
      factorByModel.set(`${m.owned_by}|${bare}`, m.priceFactor)
    }
  }
  const acc = new Map<string, { weightedCredit: number; tokens: number }>()
  for (const [k, stat] of Object.entries(costStats)) {
    if (!stat || stat.totalTokens < MIN_MEASURED_TOKENS || stat.deltaCredits <= 0) continue
    const factor = factorByModel.get(k)
    if (factor === undefined || factor <= 0) continue
    const prov = k.slice(0, k.indexOf('|'))
    const cur = acc.get(prov) ?? { weightedCredit: 0, tokens: 0 }
    cur.weightedCredit += stat.deltaCredits / factor
    cur.tokens += stat.totalTokens
    acc.set(prov, cur)
  }
  for (const [prov, v] of acc.entries()) {
    if (v.tokens > 0) out.set(prov, (v.weightedCredit / v.tokens) * 100_000_000)
  }
  return out
}

export function formatCreditsCompact(credits: number): string {
  if (credits <= 0) return '0 积分'
  if (credits >= 100_000) return `~${(credits / 10_000).toFixed(1)}万 分`
  if (credits >= 10_000) return `~${(credits / 10_000).toFixed(2)}万 分`
  if (credits >= 100) return `~${Math.round(credits).toLocaleString('zh-CN')} 分`
  return `~${credits.toFixed(1)} 分`
}

/** 计算单模型消耗 1 亿 Token 的预估积分展示数据。 */
export function estimatePer100M(
  input: {
    provider: string
    modelId: string
    isFree?: boolean
    priceFactor?: number
  },
  probe: ProbeResult | undefined,
  costStats: Record<string, ModelCostRateStat> | undefined,
  providerUnitRates: Map<string, number>,
): Per100MEstimateDisplay | undefined {
  const pf = typeof input.priceFactor === 'number' && Number.isFinite(input.priceFactor) && input.priceFactor >= 0
    ? input.priceFactor
    : undefined
  if (probe?.ok && probe.isFree) {
    return {
      credits: 0,
      source: 'free',
      tone: 'success',
      label: '0 积分',
      title: '实测免费模型，消耗 1 亿 Token 预计 0 积分',
    }
  }
  if (input.isFree === true || pf === 0) {
    return {
      credits: 0,
      source: 'free',
      tone: 'success',
      label: '0 积分',
      title: '免费模型，消耗 1 亿 Token 预计 0 积分',
    }
  }

  const bareId = input.modelId.includes('/') ? input.modelId.slice(input.modelId.indexOf('/') + 1) : input.modelId
  const stat =
    costStats?.[`${input.provider}|${input.provider}/${bareId}`] ??
    costStats?.[`${input.provider}|${input.modelId}`] ??
    costStats?.[`${input.provider}|${bareId}`]
  if (
    stat &&
    stat.totalTokens >= 1_000 &&
    stat.deltaCredits > 0 &&
    Number.isFinite(stat.creditsPer100M)
  ) {
    const isSmallSample = stat.totalTokens < MIN_MEASURED_TOKENS
    return {
      credits: stat.creditsPer100M,
      source: 'measured',
      tone: stat.creditsPer100M >= 10_000 ? 'warning' : 'neutral',
      label: formatCreditsCompact(stat.creditsPer100M),
      sublabel: isSmallSample ? '小样本' : '实测',
      title: `基于近 30 天 ${stat.windows} 个单模型扣分窗口${isSmallSample ? '（样本量较小，仅供参考）' : '实测'}（${stat.requests} 次请求 / ${Math.round(stat.totalTokens).toLocaleString('zh-CN')} Token 扣 ${stat.deltaCredits} 分）`,
    }
  }

  if (pf !== undefined && pf > 0) {
    const unitRate = providerUnitRates.get(input.provider)
    if (unitRate !== undefined && unitRate > 0) {
      const credits = unitRate * pf
      return {
        credits,
        source: 'calibrated',
        tone: credits >= 10_000 ? 'warning' : 'neutral',
        label: formatCreditsCompact(credits),
        sublabel: '推算',
        title: `按同厂商实测 x1.0 基准（约 ${Math.round(unitRate).toLocaleString('zh-CN')} 分/亿）× 倍率 ${pf} 推算`,
      }
    }

    const ref = REFERENCE_UNIT_RATE_BY_PROVIDER[input.provider.trim().toLowerCase()]
    const baseRate = ref?.rate ?? GENERIC_REFERENCE_UNIT_RATE
    const credits = baseRate * pf
    const baseNote = ref?.note ?? '通用参考（各家积分单位不同，跑出扣分记录后自动校准）'
    return {
      credits,
      source: 'reference',
      tone: 'neutral',
      label: formatCreditsCompact(credits),
      sublabel: '参考',
      title: `${baseNote}（参考 x1.0=${baseRate.toLocaleString('zh-CN')} × ${pf}）`,
    }
  }

  return undefined
}
