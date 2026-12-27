import { cleanProviderName, repoPrice, rowBilling, unknownPrice, type ModelBilling } from './billing'
import { FREE_API_MODELS, type FreeApiModelOption } from '@/data/free-api-models'
import { FREE_API_TEMPLATES } from '@/data/free-api-templates'
import type { ProviderModelRow } from './queries'

type Host = Pick<FreeApiModelOption, 'provider' | 'name' | 'baseUrl' | 'keyUrl'>
export type ImportPrices = Partial<Record<'aihubmix' | 'openrouter' | 'kilo-ai-gateway' | 'vercel-ai-gateway', [string, ModelBilling][]>>
export type ImportOption = Omit<FreeApiModelOption, 'tier'> & { billing?: ModelBilling; tier: FreeApiModelOption['tier'] | 'account' | 'repository' }
export type ImportModel = { family: string; name: string; options: ImportOption[] }

const endpoint = (url: string) => url.replace(/\/+$/, '')
const trusted = new Map<string, Host>()
const byId = new Map<string, string | undefined>()
const optionKey = (provider: string, id: string) => JSON.stringify([provider, id])
const builtins = new Set<string>()
for (const { name, baseUrl, keyUrl } of FREE_API_TEMPLATES) {
  if (!baseUrl.startsWith('https://') || !keyUrl.startsWith('https://')) continue
  trusted.set(endpoint(baseUrl), { name, baseUrl, keyUrl, provider: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') })
}
for (const m of FREE_API_MODELS) {
  for (const { provider, name, baseUrl, keyUrl, modelId } of m.options) {
    trusted.set(endpoint(baseUrl), { provider, name, baseUrl, keyUrl })
    builtins.add(optionKey(provider, modelId))
    // 某些供应商用同一个简写 ID 表示不同家族。只在归属唯一时自动并入旧家族。
    byId.set(modelId, byId.has(modelId) && byId.get(modelId) !== m.family ? undefined : m.family)
  }
}

/** 只用账号端点查本地模板，不把接口返回的地址、账号 ID 或申领链接写入导入表单。 */
export function trustedFreeHost(baseUrl: string): Host | undefined {
  const url = endpoint(baseUrl)
  const template = url.replace(/^(https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\/)[a-fA-F0-9]{32}(\/ai\/v1)$/, '$1{account_id}$2')
  return trusted.get(template)
}

export const freeHostsByProvider = new Map([...trusted.values()].map((host) => [host.provider, host]))

export function importCatalog(rows: readonly ProviderModelRow[] = [], additions: readonly ImportModel[] = [], prices: ImportPrices = {}): ImportModel[] {
  const verified = new Map<string, ModelBilling>()
  for (const [provider, entries] of Object.entries(prices)) {
    for (const [id, info] of entries ?? []) verified.set(optionKey(provider, id), info)
  }
  const latest = new Map<string, ModelBilling>()
  for (const row of rows) {
    for (const account of row.accounts ?? []) {
      const host = trustedFreeHost(account.baseUrl)
      if (!host) continue
      const info = row.catalogStale ? unknownPrice('目录待更新')
        : account.billing ?? (row.billing ? rowBilling(row, 'openai-compatible') : undefined)
      if (info) latest.set(optionKey(host.provider, row.id.trim()), info)
    }
  }
  const groups = new Map<string, ImportModel>()
  for (const m of FREE_API_MODELS) groups.set(m.family, { family: m.family, name: m.name, options: [...m.options] })
  const families = new Map(byId)
  const seen = new Set(builtins)
  const disabled = new Set(rows.filter((r) => r.disabled).map((r) => r.id))
  for (const m of additions) {
    for (const o of m.options) {
      const host = trustedFreeHost(o.baseUrl)
      const id = o.modelId.trim()
      if (!host || !id || host.provider !== o.provider) continue
      const key = optionKey(host.provider, id)
      if (seen.has(key)) continue
      seen.add(key)
      const family = families.get(id) ?? m.family
      const group = groups.get(family) ?? { family, name: m.name, options: [] }
      group.options.push({ ...host, tier: o.tier, modelId: id, modelName: o.modelName, type: o.type })
      if (!families.has(id)) families.set(id, family)
      groups.set(family, group)
    }
  }
  for (const row of rows) {
    const id = row.id.trim()
    if (!id || row.disabled) continue
    const family = families.get(id) ?? 'account:' + id
    const name = row.name?.trim() || id
    for (const account of row.accounts ?? []) {
      const host = trustedFreeHost(account.baseUrl)
      if (!host) continue
      const group = groups.get(family) ?? { family, name, options: [] }
      const key = optionKey(host.provider, id)
      if (seen.has(key)) continue
      seen.add(key)
      group.options.push({ ...host, tier: 'account', modelId: id, modelName: name, type: 'unknown' })
      groups.set(family, group)
    }
  }
  // 登录凭据失效时仍可在添加页按公开目录找到原 ID，可用性另由账号池判断。
  // 只从固定的内置主机接收数据，保护手填 URL 和用户密钥。
  for (const provider of ['aihubmix', 'openrouter', 'kilo-ai-gateway', 'vercel-ai-gateway'] as const) {
    const host = freeHostsByProvider.get(provider)
    if (!host) continue
    for (const [id, info] of prices[provider] ?? []) {
      const key = optionKey(provider, id)
      if (seen.has(key) || !id.trim() || id.length > 256 || /[\u0000-\u001f]/.test(id)) continue
      if (provider !== 'aihubmix' && info.kind !== 'free') continue
      if (provider === 'openrouter' && !id.endsWith(':free')) continue
      if (disabled.has(id)) continue
      const family = families.get(id) ?? 'account:' + id
      const group = groups.get(family) ?? { family, name: id, options: [] }
      group.options.push({ ...host, tier: 'repository', modelId: id, modelName: id, type: provider === 'aihubmix' ? 'unknown' : 'chat' })
      groups.set(family, group)
      seen.add(key)
    }
  }
  return [...groups.values()].map((group) => ({
    ...group, options: group.options.map((o) => {
      const key = optionKey(o.provider, o.modelId)
      const billing = latest.get(key) ?? verified.get(key) ?? repoPrice(o.baseUrl, o.modelId, o.tier)
      return { ...o, name: cleanProviderName(o.name), billing }
    }),
  }))
}

export function searchImportCatalog(catalog: ImportModel[], filter: string): ImportModel[] {
  const needle = filter.trim().replace(/^openai-compatible\//i, '').toLowerCase()
  if (!needle) return catalog
  const matches = (text: string) => text.toLowerCase().includes(needle)
  const exact = (o: ImportOption) => o.modelId.toLowerCase() === needle
  const results = catalog.flatMap((m) => {
    const found = m.options.filter((o) => [o.provider, o.name, o.modelId, o.modelName].some(matches))
    const exactIds = found.filter(exact)
    if (exactIds.length) return [{ ...m, options: exactIds }]
    if (matches(m.name) || matches(m.family)) return [m]
    return found.length ? [{ ...m, options: found }] : []
  })
  return results.sort((a, b) => Number(exact(b.options[0])) - Number(exact(a.options[0])))
}
