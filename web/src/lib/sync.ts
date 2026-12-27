import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { api } from './api'

const groups = {
  accounts: ['accounts', 'pool', 'credentials', 'pins', 'account-safety', 'providers', 'provider-models', 'models', 'aggregate-overview'],
  models: ['providers', 'provider-models', 'models', 'aggregate-overview', 'routing', 'unified-models', 'pins', 'perm-locks', 'safety', 'account-safety'],
  keys: ['apikeys'],
}

type Revision = Record<keyof typeof groups, string>
type SyncStatus = {
  enabled: boolean
  role: 'local' | 'cloud' | 'standalone'
  state: 'ok' | 'pending' | 'offline' | 'conflict' | 'disabled'
  lastSuccessAt?: number
  revision: Revision
}

function subscribeVisibility(notify: () => void) {
  document.addEventListener('visibilitychange', notify)
  return () => document.removeEventListener('visibilitychange', notify)
}

/** 仅在已登录的顶栏挂载。面板只访问当前实例，不传递任何跨端登录信息。 */
export function useSyncStatus() {
  const qc = useQueryClient()
  const visible = useSyncExternalStore(subscribeVisibility, () => !document.hidden)
  const status = useQuery({
    queryKey: ['sync-status'],
    enabled: visible,
    refetchInterval: 5_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    networkMode: 'always',
    retry: false,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const r = await api<SyncStatus>('/admin/sync/status', { signal, timeoutMs: 4500, cache: 'no-store' })
      if (!r?.revision || !Object.keys(groups).every((k) => typeof r.revision[k as keyof Revision] === 'string')) {
        throw new Error('同步状态暂不可用')
      }
      return r
    },
  })
  const previous = useRef<Revision | undefined>(undefined)
  const pending = useRef(new Set<string>())
  const { data, dataUpdatedAt } = status
  useEffect(() => {
    if (!visible || !data?.enabled) return
    const last = previous.current
    previous.current = data.revision
    if (!last) return
    for (const group of Object.keys(groups) as (keyof Revision)[]) {
      if (last[group] === data.revision[group]) continue
      for (const key of groups[group]) pending.current.add(key)
    }
    if (!pending.current.size) return
    // 保留正在提交的乐观状态，较慢的模型目录请求结束后再合并刷新。
    const writing = qc.isMutating({ mutationKey: ['model-settings'] }) > 0
    const ready = new Set<string>()
    for (const key of pending.current) {
      if (writing && groups.models.includes(key)) continue
      if (qc.isFetching({ queryKey: [key] })) continue
      ready.add(key)
      pending.current.delete(key)
    }
    if (ready.size) {
      void qc.invalidateQueries({
        predicate: (q) => ready.has(String(q.queryKey[0])),
        refetchType: 'active',
      }, { cancelRefetch: false })
    }
  }, [qc, data, dataUpdatedAt, visible])
  return status
}

/** 比对上一次渲染时的编辑状态。新数据本身也会使 dirty 为真，不能仅凭本次 dirty 判断。 */
export function useDraftRefresh<T>(
  source: T | undefined,
  dirty: boolean,
  load: (source: T) => void,
  fields?: readonly (keyof T)[],
) {
  const previous = useRef<{ source: T; dirty: boolean } | undefined>(undefined)
  const [changed, setChanged] = useState(false)
  useLayoutEffect(() => {
    if (source == null) return
    const last = previous.current
    previous.current = { source, dirty }
    if (!dirty && changed) setChanged(false)
    if (last?.source === source) return
    if (!last?.dirty || !dirty) {
      load(source)
    } else if (!fields || fields.some((k) => JSON.stringify(last.source[k]) !== JSON.stringify(source[k]))) {
      setChanged(true)
    }
  })
  return changed && dirty
}
