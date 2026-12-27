import { priceOf, useModelCatalog } from '@/lib/models'

/** 只有查不到可导入模板时才补查左侧目录，不能把登录渠道或别名当成密钥端点。 */
export default function ConnectedMatches({ filter }: { filter: string }) {
  const catalog = useModelCatalog()
  if (catalog.isLoading) return <p role="status" className="text-muted-foreground text-xs">正在核对已接入的模型…</p>
  const needle = filter.trim().toLowerCase()
  const matches = catalog.data?.fallback ? [] : (catalog.data?.models ?? []).filter((m) =>
    [m.id, m.name ?? ''].some((text) => text.toLowerCase().includes(needle)),
  )
  if (!matches.length) return <p role="status" className="text-muted-foreground text-xs">没有匹配的模型，请调整筛选词。</p>
  return (
    <div role="status" className="bg-muted/50 mb-2 space-y-1 rounded-lg p-3 text-xs">
      <p>左侧「模型」中有 {matches.length} 个匹配项。以下模型没有对应的免费 Key 模板。</p>
      {matches.slice(0, 5).map((m) => (
        <div key={m.id} className="break-all font-mono">
          {m.id} · {priceOf(m)?.label ?? '待确认'}{m.available === false && ' · 暂不可用'}
        </div>
      ))}
      <p className="text-muted-foreground">已有账号可用时，用子 Key 和完整模型 ID 调用即可。</p>
    </div>
  )
}
