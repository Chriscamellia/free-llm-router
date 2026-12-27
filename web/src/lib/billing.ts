import { billingNames, creditPrice, priceDetails, unknownPrice, type ModelBilling, type BillingKind } from '../../../src/providers/catalog-billing'
export { billingNames, cleanProviderName, priceDetails, repoPrice, unknownPrice, type BillingKind, type ModelBilling } from '../../../src/providers/catalog-billing'

type PricedRow = {
  billing?: ModelBilling
  catalogStale?: boolean
  priceFactor?: number
  credits?: string
  isFree?: boolean
}

export function rowBilling(m: PricedRow, provider: string): ModelBilling | undefined {
  if (m.catalogStale) return unknownPrice('目录待更新，旧价不作为零价凭据')
  if (m.billing) return m.billing
  // 兼容旧版后端与收藏缓存。旧版兼容端点把所有模型记为了免费。
  if (provider === 'openai-compatible') return unknownPrice()
  const factor = m.priceFactor ?? (/^[×x]?\d+(?:\.\d+)?$/i.test(m.credits ?? '') ? Number(m.credits!.replace(/^[×x]/i, '')) : undefined)
  return creditPrice(provider, factor)
}

export function feeBadge(b: ModelBilling, factor?: number) {
  const suffix = b.kind === 'credits' && factor !== undefined ? ' ×' + factor : ''
  const tone: 'success' | 'warning' | 'danger' = b.kind === 'free' ? 'success' : b.kind === 'paid' ? 'danger' : 'warning'
  return { label: billingNames[b.kind] + suffix, tone, title: priceDetails(b) }
}

export const billingKinds = Object.keys(billingNames) as BillingKind[]
export function priceTotals(items: BillingKind[]) {
  const counts: Partial<Record<BillingKind, number>> = {}
  for (const kind of items) counts[kind] = (counts[kind] ?? 0) + 1
  return billingKinds.filter((kind) => counts[kind]).map((kind) => ({
    value: kind, label: billingNames[kind] + ' ' + counts[kind],
  }))
}
