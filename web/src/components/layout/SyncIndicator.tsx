import { Cloud, CloudCheck, CloudOff, Clock3, RefreshCw, TriangleAlert } from 'lucide-react'
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { useSyncStatus } from '@/lib/sync'
import { cn, fmtDateTime } from '@/lib/utils'

const states = {
  ok: [CloudCheck, '已同步', '本地和云端已连接。'],
  pending: [Clock3, '待同步', '有修改正在等待同步。'],
  offline: [CloudOff, '离线', '暂时无法连接另一端，恢复连接后会继续同步。'],
  conflict: [TriangleAlert, '同步冲突', '两端的修改有冲突，请核对最新设置。'],
  disabled: [CloudOff, '同步关闭', '当前实例未启用双向同步。'],
  loading: [Cloud, '检查中', '正在获取同步状态。'],
  error: [CloudOff, '状态未知', '暂时无法获取同步状态，面板会自动重试。'],
} as const

export function SyncIndicator() {
  const status = useSyncStatus()
  const data = status.data
  const state = status.isError ? 'error' : data?.state ?? 'loading'
  const [Icon, title, detail] = states[state] ?? states.error
  const label = state === 'ok' && !data?.lastSuccessAt ? '同步开启' : title
  const role = data && { local: '本地', cloud: '云端', standalone: '独立部署' }[data.role]
  const warning = state === 'offline' || state === 'conflict' || state === 'error'

  return (
    <Menu>
      <MenuTrigger asChild>
        <button
          type="button"
          aria-label={'同步状态，' + label}
          title={label}
          className={cn(
            'flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-1.5 text-xs transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.07]',
            warning ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground',
          )}
        >
          <Icon className="size-4" strokeWidth={1.75} />
          <span className="hidden lg:inline">{label}</span>
        </button>
      </MenuTrigger>
      <MenuContent align="start" className="w-64">
        <MenuLabel>{role ? role + ' · ' : ''}{label}</MenuLabel>
        <div className="text-muted-foreground space-y-1.5 px-2 pb-2 text-xs leading-relaxed">
          <p>{detail}</p>
          {data?.enabled && <p>供应商账号、模型配置和子密钥双向同步。请求由各端独立发出，用量分开统计。</p>}
          {!!data?.lastSuccessAt && <p>上次成功同步于 {fmtDateTime(data.lastSuccessAt)}</p>}
        </div>
        <MenuSeparator />
        <MenuItem onSelect={() => { void status.refetch({ cancelRefetch: false }) }}>
          <RefreshCw className="size-3.5" />检查同步状态
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}
