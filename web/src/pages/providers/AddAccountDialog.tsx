import { billingNames, priceTotals, repoPrice, unknownPrice, type BillingKind } from '@/lib/billing'
import { CompatibleModelPicker, validChoice, type ModelChoice } from './CompatibleModelPicker'
import { ChevronRight, ExternalLink, RefreshCw } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label, Select, Textarea } from '@/components/ui/input'
import { ProviderAvatar, Segmented } from '@/components/ui/misc'
import { importCatalog, searchImportCatalog, type ImportOption } from '@/lib/free-api-selection'
import { useFreeApiUpdates } from '@/lib/free-api-updates'
import { useImportAccount, useProviderModels } from '@/lib/queries'
import type { Provider } from '@/lib/types'
import { isGuideProvider, loginKindLabel } from './LoginFlow'

/** 粘贴凭据 JSON 或裸访问令牌 / API Key 导入。provider 固定时不显示下拉。 */
export function ImportForm({ provider: fixed, providers, onDone }: { provider?: string; providers?: Provider[]; onDone?: () => void }) {
  const [provider, setProvider] = useState('')
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const imp = useImportAccount()
  const target = fixed ?? provider

  const submit = () => {
    const trimmed = text.trim()
    if (!trimmed) return
    let payload: unknown
    try {
      payload = JSON.parse(trimmed)
      if (typeof payload === 'string') {
        const lines = payload
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter((s) => s !== '' && !s.startsWith('#'))
        if (lines.length === 0) {
          setErr('凭据内容不能为空')
          return
        }
        payload = { ...(target ? { provider: target } : {}), accounts: lines }
      } else if (Array.isArray(payload)) {
        if (target) payload = { provider: target, accounts: payload }
      } else if (payload && typeof payload === 'object') {
        if (target) payload = { ...payload, provider: target }
      } else {
        setErr('不是合法的凭据 JSON 或访问令牌')
        return
      }
    } catch {
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        setErr('不是合法的 JSON')
        return
      }
      // 非 JSON 字面量（如 ModelScope `ms-...`、Gemini 官方 `AIzaSy...` / `AQ....` 等裸令牌）按行拆分提交
      const lines = trimmed
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s !== '' && !s.startsWith('#'))
      if (lines.length === 0) {
        setErr('请输入凭据 JSON 或访问令牌')
        return
      }
      payload = { ...(target ? { provider: target } : {}), accounts: lines }
    }
    setErr('')
    imp.mutate(payload, {
      onSuccess: () => {
        setText('')
        onDone?.()
      },
    })
  }

  return (
    <div className="space-y-4">
      {!fixed && providers && (
        <div>
          <Label htmlFor="add-provider" hint="可选">
            供应商
          </Label>
          <Select id="add-provider" value={provider} onChange={(e) => setProvider(e.target.value)} className="w-full">
            <option value="">自动识别</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      <div>
        <Label htmlFor={`add-json-${fixed ?? 'any'}`} hint="支持 JSON、数组，或直接粘贴 API Key / 令牌（支持多行）">
          凭据 JSON 或访问令牌
        </Label>
        <Textarea
          id={`add-json-${fixed ?? 'any'}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'{"uid": "...", "accessToken": "..."}\n或直接粘贴访问令牌 / API Key（如 ms-... / AIzaSy...，每行一个）'}
          rows={6}
          className="font-mono text-[12.5px]"
        />
        {err && <div className="text-danger mt-1.5 text-xs">{err}</div>}
      </div>
      <div className="flex justify-end">
        <Button onClick={submit} disabled={!text.trim() || imp.isPending}>
          {imp.isPending ? '导入中…' : '导入'}
        </Button>
      </div>
    </div>
  )
}

const ConnectedMatches = lazy(() => import('./ConnectedMatches'))

function hostCount(options: { provider: string }[]) {
  return new Set(options.map((o) => o.provider)).size
}

function FreeApiImportForm({ onDone }: { onDone?: () => void }) {
  const [filter, setFilter] = useState('')
  const [accountId, setAccountId] = useState('')
  const [selection, setSelection] = useState<{ family: string; option: ImportOption }>()
  const [price, setPrice] = useState<'all' | BillingKind>('all')
  const [apiKey, setApiKey] = useState('')
  const [draft, setDraft] = useState<ModelChoice>()
  const [fixedHost, setFixedHost] = useState(false)
  const [err, setErr] = useState('')
  const imp = useImportAccount()

  const q = useProviderModels('openai-compatible', true, true)
  const updates = useFreeApiUpdates()
  const refreshing = q.isFetching || updates.isFetching
  const catalog = useMemo(() => importCatalog(q.data?.models, updates.additions, updates.prices), [q.data?.models, updates.additions, updates.prices])
  const found = useMemo(() => searchImportCatalog(catalog, filter), [catalog, filter])
  const counts = useMemo(() => priceTotals(found.flatMap((m) => m.options.map((o) => o.billing?.kind ?? 'unknown'))), [found])
  const models = useMemo(() => price === 'all' ? found : found.map((m) => ({
    ...m, options: m.options.filter((o) => o.billing?.kind === price),
  })).filter((m) => m.options.length), [found, price])
  const optionCount = models.reduce((n, m) => n + m.options.length, 0)

  // 刷新可能重排或删除目录项。以模型和供应商标识保留选择，不让表单中的 Key 跟着下标移动。
  const current = selection ? models.find((m) => m.family === selection.family) : models[0]
  const matched = selection
    ? current?.options.find((o) => o.provider === selection.option.provider && o.baseUrl === selection.option.baseUrl && o.modelId === selection.option.modelId)
    : current?.options[0]
  const removed = !!selection && !matched
  const option = matched ?? selection?.option
  const model = removed && selection
    ? { family: '', name: selection.option.modelName, options: [selection.option] }
    : current
  useEffect(() => {
    if (!selection && current && matched) setSelection({ family: current.family, option: matched })
  }, [selection, current, matched])
  const choice = draft ?? (option ? { model: option.modelId, models: [option.modelId] } : { model: '', models: [] })
  const sameHost = useMemo(() => {
    if (!option) return []
    const disabled = new Set(q.data?.models.filter(m => m.disabled).map(m => m.id))
    return catalog.flatMap(m => m.options).filter(o => o.provider === option.provider && o.baseUrl === option.baseUrl)
      .map(o => ({
        id: o.modelId, name: o.modelName, type: o.type, disabled: disabled.has(o.modelId),
        billing: removed ? unknownPrice() : o.billing ?? repoPrice(o.baseUrl, o.modelId, 'manual'),
      }))
  }, [option, catalog, removed, q.data])
  const canAdd = !removed && !!choice.model.trim() && validChoice(choice)
    && !sameHost.some(o => o.disabled && choice.models.includes(o.id))
  const needsAccount = option?.provider === 'cloudflare-workers-ai'
  const accountReady = !needsAccount || /^[a-f0-9]{32}$/i.test(accountId.trim())
  const baseUrl = needsAccount && accountReady
    ? option.baseUrl.replace('{account_id}', accountId.trim())
    : option?.baseUrl
  // 多选后保留供应商和草稿。重新选择模板必须显式退出，避免顶部搜索的第一个结果替换整个选择。
  function changeTemplate() {
    setFixedHost(false)
    setDraft(undefined)
    setSelection(undefined)
    setApiKey('')
    setAccountId('')
    setErr('')
  }
  // 更换供应商后不沿用上一家的密钥，防止误发到其他端点。
  useEffect(() => {
    setAccountId('')
    setApiKey('')
    setErr('')
  }, [option?.baseUrl, option?.provider])

  const submit = () => {
    if (!canAdd || !option || !baseUrl || !accountReady || imp.isPending) return
    const key = apiKey.trim()
    if (key === '') {
      setErr('请粘贴 API Key')
      return
    }
    setErr('')
    imp.mutate(
      {
        provider: 'openai-compatible',
        baseUrl,
        apiKey: key,
        label: option.name,
        model: choice.model.trim(),
        models: choice.models.map(id => id.trim()),
      },
      {
        onSuccess: () => {
          setApiKey('')
          onDone?.()
        },
      },
    )
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !imp.isPending) onDone?.() }}
      title="添加免费 API Key"
      description="可选多个模型。请核对计费和端点，点击「添加」才提交 Key。"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onDone} disabled={imp.isPending}>取消</Button>
          <Button type="button" onClick={submit} disabled={!canAdd || !accountReady || !apiKey.trim() || imp.isPending}>
            {imp.isPending ? '导入中…' : '添加'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {fixedHost && option ? (
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="min-w-0 break-all text-[13px] font-medium">{option.name} · 已选 {choice.models.length} 个模型</span>
            <Button type="button" variant="outline" size="sm" onClick={changeTemplate}>重新选供应商</Button>
            {removed && <p role="alert" className="text-danger text-xs">清单已变化，请重新选供应商后再添加。</p>}
          </div>
        ) : (
          <div>
            <Label htmlFor="free-model-search" hint="按模型名称、ID 或供应商筛选">
              ① 找到首个模型
            </Label>
            <p className="text-muted-foreground mb-1.5 text-xs" aria-live="polite">
              {models.length} 个模型系列 · {optionCount} 个供应商选项{refreshing && ' · 正在更新…'}
            </p>
            <Input
              id="free-model-search"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value)
                setDraft(undefined)
                setSelection(undefined)
              }}
              placeholder="例如 GLM 5.3 Flash / Qwen3.8 27B / DeepSeek"
              className="mb-2"
            />
            <Select id="free-billing" aria-label="按计费筛选" value={price}
              onChange={(e) => { setPrice(e.target.value as 'all' | BillingKind); setDraft(undefined); setSelection(undefined) }}
              className="mb-2 w-full">
              <option value="all">全部计费 · {found.reduce((n, m) => n + m.options.length, 0)} 项</option>
              {counts.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
              {price !== 'all' && !counts.some((x) => x.value === price) && <option value={price}>{billingNames[price]} 0</option>}
            </Select>
            {!model && found.length > 0 && <p role="status" className="text-muted-foreground mb-1 text-xs">当前计费分类没有匹配项。切换到全部计费可查看其他结果。</p>}
            {!model && !found.length && filter.trim() && (
              <Suspense fallback={null}><ConnectedMatches filter={filter} /></Suspense>
            )}
            <Select
              disabled={!models.length}
              id="free-model-pick"
              value={model?.family ?? ''}
              onChange={(e) => {
                const next = models.find((m) => m.family === e.target.value)
                if (next) { setDraft(undefined); setSelection({ family: next.family, option: next.options[0] }) }
              }}
              className="w-full"
            >
              {removed && <option value="" disabled>目录已变化，请重新选择</option>}
              {models.map((m) => (
                <option key={m.family} value={m.family}>
                  {m.name} · {hostCount(m.options)} 家供应商 · {[...new Set(m.options.map((o) => billingNames[o.billing?.kind ?? 'unknown']))].join(' / ')}
                </option>
              ))}
            </Select>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p role="status" className="text-muted-foreground text-[11.5px]">
                {removed ? '当前选项已移出目录，请重新选择后再提交。'
                  : q.isError && updates.stale ? '暂时无法刷新，已保留内置清单。'
                  : updates.stale ? 'GitHub 刷新失败，使用内置清单和账号目录。'
                  : q.isError ? '账号目录刷新失败，仍可使用 GitHub 清单。'
                  : '免费只指指定 ID 的零价。按额度和试用可能超额收费，目录不验证 Key 权限。'}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={refreshing}
                onClick={() => void Promise.allSettled([q.refresh(), updates.refresh()])}
                className="shrink-0 px-1.5 text-xs"
              >
                <RefreshCw className={refreshing ? 'animate-spin' : ''} /> 刷新目录
              </Button>
            </div>
          </div>
        )}

        {model && option && (
          <>
            {!fixedHost && <div>
              <Label hint={`${hostCount(model.options)} 家提供「${model.name}」`}>② 选一家供应商</Label>
              <div className="grid max-h-44 gap-1.5 overflow-y-auto sm:grid-cols-2">
                {model.options.map((o) => (
                  <button
                    key={o.provider + ':' + o.modelId}
                    title={o.modelName + ' · ' + o.modelId}
                    aria-pressed={o === option}
                    type="button"
                    disabled={removed}
                    onClick={() => { setDraft(undefined); setSelection({ family: model.family, option: o }) }}
                    className={
                      o === option
                        ? 'bg-primary text-primary-foreground flex min-w-0 flex-col rounded-lg px-3 py-2 text-left'
                        : 'bg-muted/50 hover:bg-muted flex min-w-0 flex-col rounded-lg px-3 py-2 text-left'
                    }
                  >
                    <span className="flex items-baseline justify-between gap-1">
                      <span className="truncate text-[13px] font-medium">{o.name}</span>
                      <span className="shrink-0 text-[11px]">{billingNames[o.billing?.kind ?? 'unknown']}</span>
                    </span>
                    <span className={`truncate font-mono text-[11px] ${o === option ? 'opacity-80' : 'text-muted-foreground'}`}>
                      {o.modelId}
                    </span>
                  </button>
                ))}
              </div>
            </div>}

            {needsAccount && (
              <div>
                <Label htmlFor="free-cf-account" hint="32 位十六进制字符">
                  Cloudflare 账户 ID
                </Label>
                <Input
                  id="free-cf-account"
                  autoComplete="off"
                  value={accountId}
                  aria-invalid={!!accountId && !accountReady}
                  onChange={(e) => {
                    setAccountId(e.target.value)
                    setApiKey('')
                  }}
                  placeholder="输入账户 ID 后自动填入端点"
                  className="font-mono"
                />
                {accountId && !accountReady && (
                  <p role="alert" className="text-danger mt-1 text-xs">账户 ID 应为 32 位，仅含 0–9 和 A–F。</p>
                )}
              </div>
            )}

            <div className="bg-muted/50 flex flex-wrap items-center justify-between gap-2 rounded-lg p-3">
              <div className="min-w-0">
                <div className="text-muted-foreground text-[12px]">预填端点 · {option.name}</div>
                <div className="break-all font-mono text-[12px]">{baseUrl}</div>
              </div>
              <a href={option.keyUrl} target="_blank" rel="noreferrer noopener">
                <Button variant="outline" size="sm">
                  <ExternalLink /> 获取 Key
                </Button>
              </a>
            </div>

            <CompatibleModelPicker id="free-model-id" key={option.provider + ':' + option.baseUrl + ':' + option.modelId + ':' + price}
              base={baseUrl ?? ''} emptyHint="请至少选择一个模型。" options={sameHost} value={choice} loading={refreshing} freeInitially={price === 'free'}
              onRefresh={() => void Promise.allSettled([q.refresh(), updates.refresh()])}
              onChange={next => {
                setDraft(next)
                if (next.models.length > 1) setFixedHost(true)
              }} />

            <div>
              <Label htmlFor="free-key" hint="从对应供应商获取">
                填写 API Key
              </Label>
              <Input
                id="free-key"
                disabled={!accountReady}
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-… 或该供应商的令牌"
                className="font-mono"
              />
              <p className="text-muted-foreground mt-1.5 text-[11.5px] leading-relaxed">
                同一端点重复添加相同 Key 会合并已选模型，并使用本次默认项。要取消优先，请到「编辑账号」修改。
              </p>
            </div>
            {err && <div className="text-danger text-xs">{err}</div>}
          </>
        )}
      </div>
    </Dialog>
  )
}

export type Mode = 'login' | 'import'

export function AddAccountDialog({
  open,
  onOpenChange,
  providers,
  onLogin,
  defaultMode = 'login',
  freeApi = false,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  providers: Provider[]
  /** 选了某家的面板登录 ⇒ 交给供应商详情去走登录流程。 */
  onLogin: (p: Provider) => void
  /** 从「GitHub 免费 API」入口进来时直接落到「导入凭据」。 */
  defaultMode?: Mode
  /** 从免费 API 入口进来：端点/模型按模板预填，并给出取 Key 链接。 */
  freeApi?: boolean
}) {
  const [mode, setMode] = useState<Mode>(defaultMode)
  if (freeApi) return open ? <FreeApiImportForm onDone={() => onOpenChange(false)} /> : null
  // 除网页登录外，OpenCode 使用单独的控制台密钥导入引导。
  const loginable = providers.filter((p) => p.capabilities.login || isGuideProvider(p.id))
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="添加账号"
      description={mode === 'login'
        ? '选一家，用设备码 / 扫码 / 短信直接登录。'
        : '粘贴凭据 JSON 或直接粘贴访问令牌 / API Key，系统会自动识别是哪一家。'}
    >
      <Segmented<Mode>
        value={mode}
        onChange={setMode}
        className="mb-4 w-full [&_button]:flex-1"
        options={[
          { value: 'login', label: '面板登录（' + loginable.length + ' 家）' },
          { value: 'import', label: '导入凭据' },
        ]}
      />
      {mode === 'login' ? (
        <div className="-mx-1 grid max-h-[55vh] gap-1 overflow-y-auto sm:grid-cols-2">
          {loginable.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                onOpenChange(false)
                onLogin(p)
              }}
              className="hover:bg-muted/70 group flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left"
            >
              <ProviderAvatar id={p.id} name={p.name} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium">{p.name}</span>
                <span className="text-muted-foreground block text-xs">{loginKindLabel(p.id)}</span>
              </span>
              <ChevronRight className="text-muted-foreground/50 group-hover:text-muted-foreground size-4" />
            </button>
          ))}
        </div>
      ) : (
        <ImportForm providers={providers} onDone={() => onOpenChange(false)} />
      )}
    </Dialog>
  )
}
