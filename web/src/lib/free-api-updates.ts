import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { FREE_API_MODELS } from '@/data/free-api-models'
import { freeHostsByProvider, type ImportModel, type ImportPrices } from './free-api-selection'
import { api } from './api'

type ModelUpdate = { provider: string; id: string; name: string; family: string; type: string; vision: boolean }
type Updates = { models: ModelUpdate[]; stale: boolean; prices?: ImportPrices }

// 只接受仓库里的模型元数据，远程输入不能变更提交密钥的端点或申领链接。
const known = new Set(FREE_API_MODELS.flatMap((m) => m.options.map((o) => o.provider + '/' + o.modelId)))
const queryKey = ['free-api-updates'] as const
const load = (force: boolean) => api<Updates>('/admin/models/free-updates' + (force ? '?refresh=1' : ''))

export function useFreeApiUpdates() {
  const qc = useQueryClient()
  const q = useQuery({
    queryKey, queryFn: () => load(false), retry: false, staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000, refetchIntervalInBackground: false,
  })
  const additions = useMemo(() => {
    const out: ImportModel[] = []
    for (const m of q.data?.models ?? []) {
      const host = freeHostsByProvider.get(m.provider)
      if (!host || known.has(m.provider + '/' + m.id)) continue
      out.push({
        family: m.family, name: m.name,
        options: [{ ...host, tier: 'repository', modelId: m.id, modelName: m.name, type: m.type }],
      })
    }
    return out
  }, [q.data])
  const refresh = async () => {
    await qc.fetchQuery({ queryKey, queryFn: () => load(true), staleTime: 0, retry: false }).catch(() => undefined)
  }
  return { additions, prices: q.data?.prices, stale: q.isError || q.data?.stale === true, refresh, isFetching: q.isFetching }
}
