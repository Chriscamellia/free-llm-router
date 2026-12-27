/** 计费只按实际端点及完整模型 ID 对照。目录可见、账号有余额和模型零价是三件事。 */
export type BillingKind = 'free' | 'paid' | 'credits' | 'quota' | 'trial' | 'unknown'
export interface ModelBilling {
  kind: BillingKind
  source: string
  note?: string
  /** 仅在确认为文本 token 单价时使用，单位 USD / 1M tokens。 */
  input?: number
  output?: number
  higher?: { above: number; input: number; output: number }
}
export const billingNames: Record<BillingKind, string> = {
  free: '免费', paid: '收费', credits: '耗积分', quota: '按额度', trial: '试用', unknown: '待确认',
}
export const AIHUB = 'https://aihubmix.com/v1'
export const OPENROUTER = 'https://openrouter.ai/api/v1'
export const KILO = 'https://ai-gateway.kilo.ai/api/v1'
export const VERCEL = 'https://ai-gateway.vercel.sh/v1'
export const Z_AI = 'https://api.z.ai/api/paas/v4'
export const MODEL_SCOPE = 'https://api-inference.modelscope.cn/v1'
export const BEAT_API = 'https://api.beatapi.io/v1'
export const AGNES = 'https://apihub.agnes-ai.com/v1'
export const priceEndpoint = (base: string) => base.trim().replace(/\/+$/, '')
export const cleanProviderName = (name: string) =>
  /^AIHubMix\s*\(free models\)$/i.test(name.trim()) ? 'AIHubMix' : name

export function unknownPrice(note = '没有可核实的价格，调用可能扣费'): ModelBilling {
  return { kind: 'unknown', source: '价格未确认', note }
}

const agnesPaid = new Set(['agnes-2.5-pro', 'agnes-2.5-pro-beta', 'agnes-2.5-pro-theta',
  'agnes-3.0-pro', 'agnes-video-2.5', 'agnes-video-3.0-preview', 'agnes-sys1-1.0'])
const agnesPromo = new Set(['agnes-3.0-flash', 'agnes-image-2.0-flash',
  'agnes-image-2.1-flash', 'agnes-image-2.5-flash', 'agnes-video-2.5-flash'])
const beatFree = new Set(['glm-5.3-flash-free', 'deepseek-v4.1-flash-free', 'hy4.1-flash-free', 'kimi-k3.2-flash-free'])

export function documentedPrice(base: string, id: string): ModelBilling | undefined {
  switch (priceEndpoint(base)) {
    case AIHUB:
      // 即使价格接口超时，也不能把 Astra 归进免费或试用清单。
      return id === 'gpt-6.3-astra'
        ? { kind: 'paid', source: 'AIHubMix 官方定价', note: '实时价格暂不可用，调用会产生费用' }
        : undefined
    case Z_AI:
      if (['glm-4.7-flash', 'glm-4.5-flash', 'glm-4.6v-flash'].includes(id)) {
        return { kind: 'free', source: 'Z.AI 国际站定价', note: '该 ID 文本输入输出标为零价，受账号速率限制' }
      }
      return undefined
    case MODEL_SCOPE:
      return { kind: 'quota', source: '魔搭 API 推理', note: '按账号魔粒额度和套餐结算，超额规则见控制台' }
    case BEAT_API:
      if (beatFree.has(id)) return { kind: 'free', source: 'BeatAPI 官方免费清单', note: '指定 ID 输入输出零价，受速率和额度限制' }
      if (beatFree.has(id + '-free')) return { kind: 'paid', source: 'BeatAPI 官方定价', note: '此 ID 为付费版本' }
      return undefined
    case AGNES:
      if (agnesPaid.has(id)) return { kind: 'paid', source: 'Agnes AI 官方定价', note: id === 'agnes-video-3.0-preview' ? '1080P 刊例价 $0.08 / 秒' : '按用量计费' }
      if (agnesPromo.has(id)) {
        return { kind: 'trial', source: 'Agnes AI 官方定价',
          note: '普通 API 当前限时零价' + (id === 'agnes-video-2.5-flash' ? '（720P）' : '') + '，Agent Plan 和 Token Plan 按套餐结算' }
      }
      return undefined
    default: return undefined
  }
}

export function repoPrice(base: string, id: string, tier: string): ModelBilling {
  const doc = documentedPrice(base, id)
  if (doc) return doc
  if ([AIHUB, OPENROUTER, AGNES, BEAT_API, KILO, VERCEL].includes(priceEndpoint(base))) {
    return unknownPrice('当前官方定价中未核实此 ID，可能已下架或改名')
  }
  if (tier === 'trial') return { kind: 'trial', source: 'GitHub 额度清单', note: '仅标明试用，额度用完后可能收费' }
  if (tier === 'permanent' || tier === 'renewable') {
    return { kind: 'quota', source: 'GitHub 额度清单',
      note: (tier === 'permanent' ? '列有常设额度' : '列有周期额度') + '，具体套餐和超额收费请在上游核对' }
  }
  return unknownPrice()
}

export function creditPrice(provider: string, factor?: number): ModelBilling | undefined {
  if (provider === 'croli' || provider === 'zcode') {
    return { kind: 'quota', source: '账号额度', note: '按账号积分或套餐使用，未确认单次零价' }
  }
  if (provider !== 'buddy' && provider !== 'workbuddy') return undefined
  if (factor === 0) return { kind: 'free', source: '上游倍率', note: '当前对话倍率为 0，受限时及额度限制，附加工具可能扣积分' }
  if (typeof factor === 'number' && Number.isFinite(factor) && factor > 0) {
    return { kind: 'credits', source: '上游倍率', note: '×' + factor + '，消耗账号积分' }
  }
  return unknownPrice('目录没有提供可核实的积分倍率')
}

export function priceDetails(b: ModelBilling): string {
  const p = b.input !== undefined && b.output !== undefined
    ? '每百万 tokens 输入 $' + b.input + '，输出 $' + b.output : ''
  const t = b.higher
  const higher = t ? '输入超过 ' + t.above.toLocaleString('en-US') + ' 时为 $' + t.input + ' / $' + t.output : ''
  return [b.source, p, higher, b.note].filter(Boolean).join(' · ')
}
