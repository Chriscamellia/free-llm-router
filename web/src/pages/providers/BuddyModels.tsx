import { feeBadge, rowBilling } from '@/lib/billing'
import { ChevronDown, Copy, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ProviderAvatar, Skeleton } from '@/components/ui/misc'
import { useProviderModels } from '@/lib/queries'
import type { Account, Provider } from '@/lib/types'
import { cn } from '@/lib/utils'

const PREVIEW = 3

async function copyModel(id: string) {
  try {
    await navigator.clipboard.writeText(id)
    toast.success('已复制模型 ID', { description: id })
  } catch {
    toast.info('请手动复制模型 ID', { description: id })
  }
}

/** 只读取供应商的真实目录和网关路由状态，不发送对话探测。 */
export function BuddyModels({ provider, accounts, disabled, onManage }: {
  provider: Provider
  accounts: Account[]
  disabled: boolean
  onManage: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const candidates = accounts.filter((a) => !a.disabled && !a.needsRelogin)
  const enabled = !disabled && candidates.length > 0
  const q = useProviderModels(provider.id, enabled, true)
  const { refetch } = q

  // 刚添加、重登或停用账号时，立即更新当前节点的可路由清单。
  const roster = enabled ? JSON.stringify(candidates.map((a) => [a.realm, a.uid])) : ''
  const lastRoster = useRef(roster)
  useEffect(() => {
    if (lastRoster.current === roster) return
    lastRoster.current = roster
    if (roster) void refetch({ cancelRefetch: false })
  }, [roster, refetch])

  const models = new Map((q.data?.models ?? []).filter((m) => !m.disabled && m.available === true).map((m) => [m.id, m]))
  const available = [...models.values()].map((m) => {
    const id = provider.id + '/' + m.id
    const billing = rowBilling(m, provider.id)
    const free = billing?.kind === 'free'
    const price = billing ? feeBadge(billing, m.priceFactor).label : '待确认'
    return { id, name: m.name?.trim() || m.id, price, free }
  }).sort((a, b) => Number(b.free) - Number(a.free))
  const free = available.filter((m) => m.free).length
  const count = available.length
  const credits = available.filter((m) => m.price.startsWith('耗积分')).length
  const status = disabled ? '供应商已停用'
    : !enabled ? '请启用账号或重新登录'
    : q.isError ? '目录暂时无法获取，请重试'
    : q.isPending ? '正在读取模型…'
    : q.data?.models.some((m) => m.catalogStale) ? '上游暂时不可用，无法确认最新价格和可用模型'
    : count ? null
    : q.data?.models.length && q.data.models.every((m) => m.disabled) ? '模型已全部关闭'
    : '当前没有可用模型'

  return (
    <Card className="px-3.5 pt-2.5 pb-3 sm:px-4">
      <section aria-label={provider.name + ' 可用模型'}>
        <div className="flex flex-wrap items-center gap-x-2">
          <ProviderAvatar id={provider.id} name={provider.name} size="sm" />
          <h3 className="text-[13px] font-semibold">{provider.name}</h3>
          <div className="ml-auto flex items-center">
            {enabled && (
              <Button
                variant="ghost"
                size="icon-sm"
                title="刷新模型目录"
                aria-label={'刷新 ' + provider.name + ' 模型目录'}
                disabled={q.isFetching}
                onClick={() => void q.refresh()}
              >
                <RefreshCw className={cn(q.isFetching && 'animate-spin')} />
              </Button>
            )}
            <Button variant="ghost" size="sm" className="px-1.5 text-xs" onClick={onManage}>模型设置</Button>
          </div>
        </div>
        <p className="text-muted-foreground mt-1 text-xs tabular-nums" aria-live="polite">
          {status ?? <>可用模型 <strong className="text-foreground font-medium">{count}</strong> 个 · 其中免费 {free} 个 · 耗积分 {credits} 个{count > free + credits && ' · 待确认 ' + (count - free - credits) + ' 个'}</>}
        </p>
        {enabled && q.isPending && <Skeleton className="mt-2 h-7 w-3/4" />}
        {!status && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {(expanded ? available : available.slice(0, PREVIEW)).map(({ id, name, price, free }) => (
              <button
                key={id}
                type="button"
                onClick={() => void copyModel(id)}
                title={id + ' · ' + (price ?? '价格未知') + ' · 点击复制'}
                aria-label={'复制模型 ID ' + id + '，' + (price ?? '价格未知')}
                className="bg-muted/60 hover:bg-primary/10 focus-visible:ring-ring/50 group inline-flex min-h-7 min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs focus-visible:ring-2"
              >
                <span className="truncate">{name}</span>
                {price && (
                  <span className={cn('shrink-0 text-[11px]', free ? 'text-success' : 'text-muted-foreground')}>{price}</span>
                )}
                <Copy className="text-muted-foreground/70 group-hover:text-primary size-3 shrink-0" />
              </button>
            ))}
            {count > PREVIEW && (
              <button
                type="button"
                className="text-primary inline-flex min-h-7 cursor-pointer items-center gap-0.5 px-1 text-xs"
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? '收起' : '另 ' + (count - PREVIEW) + ' 个'}
                <ChevronDown className={cn('size-3.5', expanded && 'rotate-180')} />
              </button>
            )}
          </div>
        )}
      </section>
    </Card>
  )
}
