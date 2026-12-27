import { useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { CompatibleModelPicker, validChoice, type ModelChoice } from './CompatibleModelPicker'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label, Select, Textarea } from '@/components/ui/input'
import { api, ApiError } from '@/lib/api'
import { repoPrice, unknownPrice } from '@/lib/billing'
import { useProviderModels } from '@/lib/queries'
import type { Account } from '@/lib/types'
import { editBase, needsFreshKey, validEditBase, type AccountEditView } from '../../../../src/pool/edit-fields'

const endpoint = '/admin/accounts/edit'

/** 只有已保存的当前账号可用于取目录。草稿中的地址、密钥均留在本机。 */
function AccountModels({ view, base, region, value, onChange }: {
  view: AccountEditView
  base: string
  region: string
  value: ModelChoice
  onChange: (v: ModelChoice) => void
}) {
  const native = view.kind !== 'compatible'
  const [browsing, setBrowsing] = useState(false)
  const same = !view.baseHidden && base === (view.baseUrl ?? '') && region === (view.region ?? '')
  // 原生 Key 可能与网页登录共用供应商。只在展开时请求该 Key 的独立目录。
  const directory = useProviderModels(view.provider, same && (!native || browsing), false, view)
  const endpointBase = base || (view.kind === 'modelscope' && region === 'cn' ? 'https://api-inference.modelscope.cn/v1' : '')
  const options = useMemo(() => {
    if (!same) return []
    return (directory.data?.models ?? []).flatMap(m => {
      const from = m.accounts?.find(a => a.uid === view.uid && a.realm === view.realm && editBase(a.baseUrl) === base)
      if (!native && !from) return []
      // 原生接口的 isFree 可能只代表额度内可用，不据此承诺零价。
      const billing = m.catalogStale ? unknownPrice('目录待刷新') : from?.billing ?? m.billing ?? repoPrice(endpointBase, m.id, 'manual')
      return [{ id: m.id, name: m.name, disabled: m.disabled, billing }]
    })
  }, [base, same, native, endpointBase, directory.data, view.realm, view.uid])
  return (
    <div>
      <CompatibleModelPicker id="edit-account-model" base={endpointBase} options={options} value={value} onChange={onChange}
        onBrowse={() => setBrowsing(true)} emptyHint={native ? '未指定默认模型，沿用该渠道原有的调用规则。' : undefined}
        loading={same && directory.isFetching} onRefresh={same ? () => void directory.refresh() : undefined} />
      {!same && <p className="text-muted-foreground mt-1.5 text-xs">新地址保存后才能读取对应目录，请核对已选模型 ID。</p>}
    </div>
  )
}

export function EditAccountDialog({ account, providerName, onClose }: {
  account: Account
  providerName: string
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [view, setView] = useState<AccountEditView>()
  const [attempt, setAttempt] = useState(0)
  const [name, setName] = useState('')
  const [base, setBase] = useState('')
  const [choice, setChoice] = useState<ModelChoice>({ model: '', models: [] })
  const [region, setRegion] = useState('')
  const [project, setProject] = useState('')
  const [secret, setSecret] = useState('')
  const [message, setMessage] = useState('')
  const [stale, setStale] = useState(false)
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  // 不把草稿放进轮询查询。后台同步期间保留输入，只在显式重载时重置。
  useEffect(() => {
    const ctrl = new AbortController()
    const params = new URLSearchParams({ uid: account.uid, realm: account.realm })
    setView(undefined)
    setSecret('')
    setMessage('')
    setStale(false)
    void api<AccountEditView>(endpoint + '?' + params.toString(), { signal: ctrl.signal, cache: 'no-store' })
      .then(data => {
        if (ctrl.signal.aborted) return
        if (data.uid !== account.uid || data.realm !== account.realm || data.provider !== account.provider || !data.revision) {
          throw new Error('账号信息不匹配，请刷新列表。')
        }
        setName(data.nickname)
        setBase(data.baseUrl ?? '')
        setChoice({ model: data.model ?? '', models: data.models ?? (data.model ? [data.model] : []) })
        setRegion(data.region ?? '')
        setProject(data.project ?? '')
        setView(data)
      })
      .catch(err => { if (!ctrl.signal.aborted) setMessage(err instanceof Error ? err.message : '无法加载账号设置。') })
    return () => ctrl.abort()
  }, [account.uid, account.realm, account.provider, attempt])

  const patch: Record<string, string | string[]> = {}
  const url = editBase(base)
  if (view) {
    if (name.trim() !== view.nickname) patch.nickname = name.trim()
    if (view.baseUrl !== undefined && url !== view.baseUrl) patch.baseUrl = url
    if (view.kind !== 'login') {
      if (choice.model.trim() !== view.model) patch.model = choice.model.trim()
      const ids = choice.models.map(id => id.trim())
      if (JSON.stringify(ids) !== JSON.stringify(view.models ?? (view.model ? [view.model] : []))) patch.models = ids
    }
    if (view.region !== undefined && region !== view.region) patch.region = region
    if (view.project !== undefined && project.trim() !== view.project) patch.project = project.trim()
    if (secret.trim()) patch[view.kind === 'login' ? 'credential' : 'apiKey'] = secret.trim()
  }
  const keyRequired = view && (('baseUrl' in patch || 'region' in patch) && (view.baseHidden || needsFreshKey(view, url, region)))
  const invalidUrl = view && 'baseUrl' in patch && (url ? !validEditBase(url) : view.kind === 'compatible')
  const ready = view && (view.kind === 'login' || validChoice(choice)) && Object.keys(patch).length > 0 && !invalidUrl && (!keyRequired || secret.trim()) &&
    (!('nickname' in patch) || !!name.trim()) && !busy && !stale
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!ready || !view || sending.current) return
    sending.current = true
    setBusy(true)
    setMessage('')
    try {
      // 直接提交，避免 React Query 将新密钥作为 mutation.variables 暂存到缓存。
      await api<AccountEditView>(endpoint, { json: { uid: view.uid, realm: view.realm, revision: view.revision, patch } })
      setSecret('')
      for (const k of ['accounts', 'pins', 'pool', 'models', 'provider-models', 'credentials', 'aggregate-overview']) {
        void qc.invalidateQueries({ queryKey: [k] })
      }
      toast.success('账号设置已保存')
      onClose()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '保存失败，请重试。')
      setStale(err instanceof ApiError && (err.status === 404 || (err.status === 409 && err.message.includes('重新加载'))))
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !sending.current) onClose() }}
      title="编辑账号"
      description={<span className="block truncate" title={account.nickname}>{providerName} · {account.nickname || account.uid}</span>}
      footer={
        <>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>取消</Button>
          {(stale || (!view && message)) && (
            <Button type="button" variant="outline" onClick={() => setAttempt(n => n + 1)}>重新加载</Button>
          )}
          <Button type="submit" form="edit-account-form" disabled={!ready}>
            {busy && <Loader2 className="animate-spin" />}{busy ? '保存中…' : '保存更改'}
          </Button>
        </>
      }
    >
      {!view && !message && <div className="text-muted-foreground flex items-center gap-2 py-4 text-sm"><Loader2 className="size-4 animate-spin" />读取账号设置…</div>}
      {view && (
        <form id="edit-account-form" onSubmit={save} autoComplete="off">
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <div>
              <Label htmlFor="edit-account-name">账号名称</Label>
              <Input id="edit-account-name" autoFocus value={name} onChange={e => setName(e.target.value)}
                maxLength={128} placeholder="面板显示名称" />
            </div>
            {view.region !== undefined && (
              <div>
                <Label htmlFor="edit-account-region">魔搭站点</Label>
                <Select id="edit-account-region" value={region} onChange={e => setRegion(e.target.value)}>
                  <option value="cn">中国站</option><option value="intl">国际站</option>
                </Select>
              </div>
            )}
            {view.baseUrl !== undefined && (
              <div>
                <Label htmlFor="edit-account-base" hint={view.kind === 'compatible' ? 'Base URL' : '留空使用默认端点'}>接口地址</Label>
                <Input id="edit-account-base" value={base} onChange={e => setBase(e.target.value)} spellCheck={false}
                  placeholder={view.baseHidden ? '原地址含敏感信息，留空保留' : 'https://example.com/v1'} inputMode="url" maxLength={2048}
                  className="font-mono text-[13px]" aria-invalid={!!invalidUrl} />
                {invalidUrl && <p className="text-danger mt-1.5 text-xs">请填写 HTTP(S) 地址，去掉用户名、密码、查询参数和片段。</p>}
              </div>
            )}
            {view.kind !== 'login' && <AccountModels view={view} base={url} region={region} value={choice} onChange={setChoice} />}
            {view.project !== undefined && (
              <div>
                <Label htmlFor="edit-account-project">Google Cloud 项目 ID</Label>
                <Input id="edit-account-project" value={project} onChange={e => setProject(e.target.value)} maxLength={256} spellCheck={false} />
              </div>
            )}
            {view.kind !== 'login' ? (
              <div>
                <Label htmlFor="edit-account-key" hint={keyRequired ? '需要重新填写' : '留空保留原 Key'}>API Key</Label>
                <Input id="edit-account-key" type="password" autoComplete="new-password" spellCheck={false} value={secret}
                  onChange={e => setSecret(e.target.value)} placeholder={keyRequired ? '填写新站点的 API Key' : '已设置，仅在更换时填写'} />
                {keyRequired && <p className="text-amber-600 mt-1.5 text-xs leading-relaxed">站点已变更，旧 Key 不会发送到新站点。</p>}
              </div>
            ) : (
              <div>
                <Label htmlFor="edit-account-credential" hint="留空保留原凭据">更新登录凭据</Label>
                <Textarea id="edit-account-credential" rows={4} value={secret} autoComplete="off" spellCheck={false}
                  placeholder="粘贴当前账号的完整凭据 JSON 或受支持的令牌" className="resize-y [-webkit-text-security:disc]"
                  onChange={e => setSecret(e.target.value)} />
                <p className="text-muted-foreground mt-1 text-xs leading-relaxed">只接受同一账号和登录区域的凭据。修改名称不需要重新登录。</p>
              </div>
            )}
          </fieldset>
        </form>
      )}
      {message && <div role="alert" className="text-danger mt-3 text-[13px] break-words">{message}{stale && ' 重新加载将丢弃未保存的输入。'}</div>}
    </Dialog>
  )
}
