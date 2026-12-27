import { ChevronDown, ChevronRight, Plus, RefreshCw, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { billingNames, feeBadge, priceDetails, repoPrice, type ModelBilling } from '@/lib/billing'
import { validUpstreamId, type CompatibleSelection } from '../../../../src/providers/compatible-models'

export type ModelChoice = CompatibleSelection
export interface ModelOption {
  id: string
  name?: string
  billing: ModelBilling
  disabled?: boolean
  type?: string
}

function Price({ value }: { value: ModelBilling }) {
  const badge = feeBadge(value)
  return <Badge className="shrink-0 px-1.5 text-[11px]" tone={badge.tone} title={badge.title}>{badge.label}</Badge>
}

export function validChoice({ model, models }: ModelChoice) {
  return models.length ? models.includes(model) && models.every(id => validUpstreamId(id.trim())) : !model
}

/** 选择范围仅限当前端点。选项变化、搜索、目录刷新均不改写已选项和默认值。 */
export function CompatibleModelPicker({ id, base, options, value, onChange, loading, onRefresh, onBrowse, freeInitially = false, emptyHint }: {
  id: string
  base: string
  options: ModelOption[]
  value: ModelChoice
  onChange: (choice: ModelChoice) => void
  loading?: boolean
  onRefresh?: () => void
  onBrowse?: () => void
  freeInitially?: boolean
  emptyHint?: string
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [freeOnly, setFreeOnly] = useState(freeInitially)
  const catalog = useMemo(() => new Map(options.map(m => [m.id, m])), [options])
  const { model, models } = value
  const selected = new Set(models.map(m => m.trim()))
  const current = model.trim()
  const chosen = catalog.get(current)
  const fee = chosen?.billing ?? repoPrice(base, current, 'manual')
  const retired = (key: string) => base === 'https://aihubmix.com/v1' && key === 'gpt-image-2-free' && !catalog.has(key)
  const query = search.trim().replace(/^openai-compatible\//i, '')
  const words = query.toLowerCase().split(/\s+/)
  const rows = useMemo(() => [...catalog.values()].filter(m => validUpstreamId(m.id))
    .sort((a, b) => Number(b.billing.kind === 'free') - Number(a.billing.kind === 'free') || a.id.localeCompare(b.id)), [catalog])
    .filter(m => (!freeOnly || m.billing.kind === 'free') && words.every(word => (m.id + ' ' + (m.name ?? '')).toLowerCase().includes(word)))
  const exact = catalog.get(query)
  const custom = !!query && !exact && !selected.has(query) && !freeOnly && validUpstreamId(query)
  function remove(key: string) {
    // 不因取消默认项就自动改用剩下的任意一个模型，尤其是收费项。
    onChange({ models: models.filter(m => m.trim() !== key), model: current === key ? '' : model })
  }
  function add(key: string) {
    if (selected.has(key) || catalog.get(key)?.disabled || !validUpstreamId(key)) return
    onChange({ models: [...selected, key], model: selected.size ? current : key })
  }
  return (
    <section className="min-w-0 space-y-1.5" aria-label="优先模型">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <div className="text-[13px] font-medium">优先模型 <span className="text-muted-foreground text-xs font-normal" aria-live="polite">已选 {models.length} 个</span></div>
        <button type="button" aria-expanded={open} aria-controls={id + '-catalog'}
          className="text-primary hover:bg-primary/5 inline-flex cursor-pointer items-center gap-0.5 rounded px-1 py-1 text-xs font-medium"
          onClick={() => { if (!open) onBrowse?.(); setSearch(''); setOpen(!open) }}>
          {open ? <><ChevronDown className="size-3.5" />收起目录</> : <><Plus className="size-3.5" />多选模型<ChevronRight className="size-3.5" /></>}
        </button>
      </div>
      {!open && models.length <= 1 && (model || !models.length) ? (
        <div className="relative">
          <Input id={id} value={model} onChange={e => {
            const next = e.target.value
            onChange({ model: next, models: next ? [next] : [] })
          }} onBlur={() => {
            if (current !== model) onChange({ model: current, models: current ? [current] : [] })
          }} aria-label="默认模型 ID" placeholder="输入默认 ID 或点击多选模型" className="pr-14 font-mono text-[13px]"
            maxLength={512} spellCheck={false} autoComplete="off" onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} />
          {current && <span className="text-muted-foreground pointer-events-none absolute top-2.5 right-3 text-xs">默认</span>}
        </div>
      ) : models.length > 0 && (
        <div role="radiogroup" aria-label="默认模型" className="border-input bg-card max-h-44 divide-y overflow-y-auto rounded-lg border">
          {models.map(item => {
            const key = item.trim()
            const option = catalog.get(key)
            const active = model === item
            return (
              <div key={item} className="flex min-w-0 items-center gap-1 px-2 py-1">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1 text-xs">
                  <input type="radio" name={id + '-default'} checked={active} aria-label={'设为默认 ' + key}
                    disabled={option?.disabled && !active} className="accent-primary size-3.5 shrink-0"
                    onChange={() => onChange({ models, model: item })} />
                  <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="min-w-0 flex-auto font-mono break-all">{key}</span>
                    <span className={active ? 'text-primary shrink-0 font-medium' : 'text-muted-foreground shrink-0'}>{active ? '默认' : '设为默认'}</span>
                  </span>
                </label>
                {option?.disabled || retired(key) ? <Badge tone="danger">{option?.disabled ? '已停用' : '已下线'}</Badge> :
                  <Price value={option?.billing ?? repoPrice(base, key, 'manual')} />}
                <Button variant="ghost" type="button" size="icon-sm" className="size-7 shrink-0" title="取消优先" aria-label={'移除 ' + key} onClick={() => remove(key)}><X /></Button>
              </div>
            )
          })}
        </div>
      )}
      <div className="text-muted-foreground space-y-1 text-xs leading-relaxed" aria-live="polite">
        {!current && models.length ? <p className="text-danger">请在已选模型中点选一个默认模型。</p>
          : !current ? <p>{emptyHint ?? '未设默认模型，调用时需要指定模型 ID。'}</p>
          : !validUpstreamId(current) ? <p className="text-danger">请填写实际模型 ID，不含 auto 或 openai-compatible/ 前缀。</p>
          : retired(current) ? <p className="text-danger">AIHubMix 已下线这个免费型号。去掉 -free 会使用收费版。</p>
          : <p data-billing={fee.kind} role="status" className={'break-words ' +
              (fee.kind === 'free' ? 'text-success' : fee.kind === 'paid' ? 'text-danger' : '')}>
              <strong>默认 · {billingNames[fee.kind]}</strong> · {priceDetails(fee)}
            </p>}
        {chosen?.disabled && <p className="text-danger">该模型已停用，保存不会自动启用它。</p>}
        {chosen?.type && !['chat', 'unknown'].includes(chosen.type) && <p className="text-danger">模型类型为 {chosen.type}，当前聊天接口不支持此类型。</p>}
        <p>勾选的模型优先用这把 Key，auto 使用默认模型。未勾选的模型仍按原规则可用。</p>
      </div>
      {open && (
        <div id={id + '-catalog'} className="border-input bg-card space-y-1 rounded-lg border p-2">
          <div className="flex items-center gap-1">
            <div className="relative min-w-0 flex-1">
              <Search className="text-muted-foreground absolute top-2 left-2 size-3.5" />
              <Input aria-label="搜索当前账号模型" autoFocus className="h-8 px-1.5 pl-7 text-xs" value={search} placeholder="搜索或输入模型 ID"
                maxLength={512} autoComplete="off" spellCheck={false} onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} />
            </div>
            <button type="button" aria-pressed={freeOnly}
              className="text-muted-foreground hover:bg-muted aria-pressed:text-primary aria-pressed:bg-primary/10 shrink-0 cursor-pointer rounded px-1.5 py-1.5 text-xs"
              onClick={() => setFreeOnly(!freeOnly)}>仅免费</button>
            {onRefresh && <Button type="button" variant="ghost" size="icon-sm" aria-label="刷新当前账号模型" disabled={loading}
              onClick={onRefresh}><RefreshCw className={loading ? 'animate-spin' : ''} /></Button>}
          </div>
          <div className="max-h-44 overflow-y-auto overscroll-contain" aria-label="模型目录">
            {rows.length ? rows.map(m => (
              <label key={m.id} className="hover:bg-muted has-checked:bg-primary/5 has-disabled:opacity-60 flex w-full cursor-pointer items-center gap-2 rounded-md px-1.5 py-2 text-left text-xs">
                <input type="checkbox" aria-label={'优先使用 ' + m.id} checked={selected.has(m.id)} disabled={m.disabled && !selected.has(m.id)}
                  className="accent-primary size-3.5 shrink-0" onChange={e => e.target.checked ? add(m.id) : remove(m.id)} />
                <span className="min-w-0 flex-1 font-mono break-all">{m.id}</span>
                {m.disabled ? <Badge>已停用</Badge> : <Price value={m.billing} />}
              </label>
            )) : (
              <p className="text-muted-foreground px-2 py-3 text-center text-xs">
                {loading ? '正在读取目录…' : freeOnly ? '没有符合条件的免费模型，关闭仅免费即可查看其他型号。' :
                  options.length ? '未找到匹配项' : '暂无目录，可以手动输入模型 ID。'}
              </p>
            )}
          </div>
          {custom && <button type="button" className="text-primary hover:bg-muted flex w-full cursor-pointer items-center gap-1 rounded-md px-1.5 py-2 text-left text-xs"
            onClick={() => { add(query); setSearch('') }}>
            <Plus className="size-3.5 shrink-0" /><span className="min-w-0 flex-1 break-all">手动添加 {query}</span>
            <Price value={repoPrice(base, query, 'manual')} />
          </button>}
        </div>
      )}
    </section>
  )
}
