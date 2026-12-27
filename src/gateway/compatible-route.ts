import type { AccountState } from '../pool/state.js'
import type { AccountPoolDO } from '../pool/AccountPoolDO.js'
import type { ProviderCredential, ProviderModel } from '../providers/types.js'
import { preferredModels } from '../providers/compatible-models.js'
import { listModels, OPENAI_COMPATIBLE_ID } from '../providers/openai-compatible.js'
import { unknownPrice } from '../providers/catalog-billing.js'

export async function compatibleAccounts<T>(items: readonly T[], work: (item: T) => Promise<void>) {
  let cursor = 0
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, async () => {
    while (cursor < items.length) await work(items[cursor++]!)
  }))
}

/** 目录合并按实际选路的优先级。多个可选来源计费不同，避免把一个零价来源套用到其他账号。 */
export function combinedModel(choices: { model: ProviderModel; assigned: boolean }[]): ProviderModel {
  const assigned = choices.filter((x) => x.assigned)
  const eligible = assigned.length ? assigned : choices
  const first = eligible[0]!.model
  if (eligible.every((x) => x.model.billing === first.billing ||
    JSON.stringify(x.model.billing) === JSON.stringify(first.billing))) return first
  const charged = eligible.some((x) => x.model.billing?.kind === 'paid')
  const source = [...new Set(eligible.map((x) => x.model.billing?.source).filter(Boolean))].join(' / ') || '多来源'
  return { ...first, isFree: false, billing: charged
    ? { kind: 'paid', source, note: '部分来源收费，具体价格取决于选中的账号' }
    : unknownPrice('多个来源的计费规则不同，需核对实际账号') }
}

export async function compatibleCatalog(credentials: ProviderCredential[], signal: AbortSignal) {
  const rows = new Map<string, { model: ProviderModel; assigned: boolean }[]>()
  await compatibleAccounts(credentials, async (cred) => {
    const models = await listModels(cred, signal).catch(() => [])
    const selected = new Set(preferredModels(cred.extras))
    for (const model of models) {
      const group = rows.get(model.id) ?? []
      group.push({ model, assigned: selected.has(model.id) })
      rows.set(model.id, group)
    }
  })
  return [...rows.values()].map(combinedModel)
}

/** 同一个兼容供应商下可有多家互不相关的端点。先限制候选，再交给原账号池执行健康、锁和粘性规则。 */
export async function compatibleUids(
  pool: DurableObjectStub<AccountPoolDO>, accounts: AccountState[], model: string, pin: string, signal: AbortSignal,
): Promise<string[] | undefined> {
  const id = model.trim()
  if (!id || id.toLowerCase() === 'auto' || pin || accounts.length < 2) return undefined
  if ((await pool.getPins())[OPENAI_COMPATIBLE_ID]?.mode === 'only') return undefined
  // 账号池使用 provider:uid，凭据和目录缓存中仍是原始 uid。两者不能互换。
  const credentials: { storageUid: string; credential: ProviderCredential }[] = []
  await compatibleAccounts(accounts, async (account) => {
    const c = await pool.getCredential(account.uid) as ProviderCredential | undefined
    if (c?.provider !== OPENAI_COMPATIBLE_ID) return
    if (c.uid !== account.uid && OPENAI_COMPATIBLE_ID + ':' + c.uid !== account.uid) return
    credentials.push({ storageUid: account.uid, credential: c })
  })
  const dedicated = credentials.filter((c) => preferredModels(c.credential.extras).includes(id))
  if (dedicated.length) return dedicated.map((c) => c.storageUid)
  const eligible: string[] = []
  const unavailable = new Set(accounts.filter((a) => a.needsRelogin).map((a) => a.uid))
  const bounded = AbortSignal.any([signal, AbortSignal.timeout(10_000)])
  await compatibleAccounts(credentials, async ({ storageUid, credential }) => {
    if (unavailable.has(storageUid) || bounded.aborted) return
    const models = await listModels(credential, bounded).catch(() => [])
    if (models.some((m) => m.id === id)) eligible.push(storageUid)
  })
  return eligible
}
