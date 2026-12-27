import { findProvider } from '../providers/index.js'
import { preferredModels, validateSelection, writeSelection } from '../providers/compatible-models.js'
import { cleanProviderName } from '../providers/catalog-billing.js'
import { GEMINI_API_KEY_BASE_URL, isGeminiApiKeyCredential } from '../providers/gemini.js'
import { resolveModelscopeBaseUrl } from '../providers/modelscope.js'
import type { ProviderCredential } from '../providers/types.js'
import { editBase, needsFreshKey, validEditBase, type AccountEditKind, type AccountEditView } from './edit-fields.js'
import type { AccountState } from './state.js'

export type EditResult = { ok: true; settings: AccountEditView } | { ok: false; status: number; message: string }
export class AccountEditError extends Error {
  constructor(message: string, readonly status = 400) { super(message) }
}
const invalid = (message: string): never => { throw new AccountEditError(message) }
const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)

export function editKind(c: ProviderCredential): AccountEditKind {
  if (c.provider === 'openai-compatible') return 'compatible'
  if (c.provider === 'modelscope' || c.provider === 'opencode') return c.provider
  if (c.provider === 'gemini' && isGeminiApiKeyCredential(c)) return 'gemini-key'
  return 'login'
}

/** 静态 Key 的派生编号在换 Key 后会改变。查重按实际端点和密钥，账号引用仍用初次创建的编号。 */
export function sameStaticKey(a: ProviderCredential, b: ProviderCredential): boolean {
  if (a.provider !== b.provider || a.accessToken !== b.accessToken || editKind(a) === 'login' || editKind(b) === 'login') return false
  const base = (c: ProviderCredential) => {
    if (c.provider === 'modelscope') return resolveModelscopeBaseUrl(c)
    return editBase(c.extras.baseUrl || (c.provider === 'gemini' ? GEMINI_API_KEY_BASE_URL : ''))
  }
  return base(a) === base(b)
}

/** 只对随机密文和展示字段生成版本标记。用量、余额和计数变化不会使表单过期。 */
export async function editView(a: AccountState, c: ProviderCredential, encrypted: string): Promise<AccountEditView> {
  const encoded = new TextEncoder().encode(JSON.stringify([a.realm, a.provider, a.uid, a.nickname, encrypted]))
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoded))
  const revision = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('')
  const kind = editKind(c)
  const view: AccountEditView = { uid: a.uid, provider: a.provider, realm: a.realm, nickname: a.nickname, kind, revision }
  if (kind === 'compatible' || kind === 'gemini-key' || kind === 'modelscope') {
    const base = editBase(c.extras.baseUrl ?? '')
    if (base && (!validEditBase(base) || (c.accessToken.length >= 8 && base.includes(c.accessToken)))) {
      view.baseHidden = true
      view.baseUrl = ''
    } else view.baseUrl = base
  }
  if (kind !== 'login') {
    view.model = c.extras.defaultModel ?? ''
    view.models = preferredModels(c.extras)
  }
  if (kind === 'modelscope') view.region = c.extras.region === 'intl' ? 'intl' : 'cn'
  if (kind === 'login' && a.provider === 'gemini') view.project = c.extras.project ?? ''
  return view
}

function replaceLogin(c: ProviderCredential, view: AccountEditView, text: string) {
  let raw: unknown = text
  if (/^[{["]/.test(text)) {
    try { raw = JSON.parse(text) } catch { return invalid('凭据 JSON 格式不正确。') }
  }
  if ((typeof raw !== 'string' && !object(raw)) || (typeof raw === 'string' && /[\r\n]/.test(raw))
    || (object(raw) && ('accounts' in raw || (raw.provider && raw.provider !== view.provider)))) {
    return invalid('请只粘贴当前供应商的一个账号凭据。')
  }
  const provider = findProvider(view.provider)
  if (!provider) return invalid('此供应商暂不支持更新凭据。')
  let next: ProviderCredential
  try {
    next = provider.parseCredential(raw)
  } catch {
    // 各适配器抛出的原文可能包含凭据或用户粘贴的片段。
    return invalid('无法识别凭据。请使用添加这个账号时的完整格式。')
  }
  if (next.provider !== view.provider || next.uid !== c.uid || (next.extras.realm ?? 'cn') !== view.realm || editKind(next) !== 'login') {
    return invalid('凭据与原账号或登录区域不匹配。要换账号，请使用「添加账号」。')
  }
  for (const key of provider.preserveExtrasOnReimport ?? []) {
    if (!next.extras[key] && c.extras[key]) next.extras[key] = c.extras[key]!
  }
  return next
}

/** 仅接收发生变化的白名单字段，禁止从面板传入状态、账号编号、供应商或任意 extras。 */
export function applyEdit(view: AccountEditView, c: ProviderCredential, input: unknown) {
  if (!object(input) || !Object.keys(input).length) return invalid('请先修改账号设置。')
  const fields = new Set(['nickname', view.kind === 'login' ? 'credential' : 'apiKey'])
  for (const k of ['baseUrl', 'region', 'model', 'project'] as const) if (view[k] !== undefined) fields.add(k)
  for (const [k, v] of Object.entries(input)) {
    if (k === 'models' && view.kind !== 'login' && Array.isArray(v)) continue
    if (!fields.has(k) || typeof v !== 'string') return invalid('提交的字段与账号类型不匹配。')
    if (k !== 'credential' && /[\u0000-\u001f\u007f]/.test(v)) return invalid('字段中不能包含换行或控制字符。')
  }
  const patch = input as Record<string, string>
  const nickname = patch.nickname?.trim() ?? view.nickname
  if (patch.nickname !== undefined && (!nickname || nickname.length > 128)) return invalid('账号名称需填写 1 到 128 个字符。')
  if (view.kind === 'login') {
    const text = patch.credential?.trim()
    const next = text ? replaceLogin(c, view, text) : { ...c, extras: { ...c.extras } }
    if (patch.project !== undefined) {
      const project = patch.project.trim()
      if (project.length > 256 || /\s/.test(project)) return invalid('请核对 Google Cloud 项目 ID。')
      next.extras.project = project
    }
    // 登录名称可能是上游身份字段。面板别名单独保存，昵称调整不能触发重新认证。
    return { nickname, credential: next }
  }

  const key = patch.apiKey?.trim() ?? ''
  if (key && (key.length > 16384 || /\s/.test(key) || /^[{[]/.test(key))) return invalid('请填写单个 API Key，不要包含空格、JSON 或前缀 Bearer。')
  const next = { ...c, extras: { ...c.extras } }
  if (view.baseUrl !== undefined && (patch.baseUrl !== undefined || patch.region !== undefined)) {
    const base = editBase(patch.baseUrl ?? view.baseUrl)
    if ((!base && view.kind === 'compatible') || (base && !validEditBase(base))) {
      return invalid('请填写有效的 HTTP(S) 端点，不含用户名、密码、查询参数或片段。')
    }
    const region = patch.region ?? view.region ?? ''
    if (view.kind === 'modelscope' && !['cn', 'intl'].includes(region)) return invalid('请选择有效的魔搭站点。')
    if (!key && (view.baseHidden || needsFreshKey(view, base, region))) return invalid('更换站点时请重新填写 API Key，旧 Key 不会自动发送到新站点。')
    if (base) next.extras.baseUrl = base
    else delete next.extras.baseUrl
    if (patch.region !== undefined) next.extras.region = region
  }
  if (key) {
    if (view.kind === 'compatible') next.accessToken = key
    else {
      try { next.accessToken = findProvider(view.provider)!.parseCredential(key).accessToken }
      catch { return invalid('此 Key 的格式与供应商不匹配。') }
    }
  }
  if (patch.nickname !== undefined) next.nickname = nickname
  if (view.kind === 'compatible' && patch.nickname !== undefined) next.extras.label = next.nickname = cleanProviderName(nickname)
  if (patch.model !== undefined || input.models !== undefined) {
    const model = patch.model?.trim() ?? view.model ?? ''
    // 兼容旧版只提交 model 的表单。已有多选时切换默认保留其他条目。
    const ids = input.models ?? (model && (view.models?.length ?? 0) > 1
      ? [...view.models!, model] : model ? [model] : [])
    try { writeSelection(next.extras, validateSelection(model, ids, [c.accessToken, next.accessToken])) }
    catch (e) { return invalid(e instanceof Error ? e.message : '模型设置无效。') }
  }
  if ([c.accessToken, next.accessToken].some(secret => secret.length >= 8 && [nickname, next.extras.baseUrl, ...preferredModels(next.extras)].some(v => v?.includes(secret)))) {
    return invalid('请只在密钥框中填写 API Key。')
  }
  return { nickname: patch.nickname !== undefined ? next.nickname : nickname, credential: next }
}

/** 仅改标签、模型或端点时，不能把已失效的凭据标记为恢复。 */
export function authChanged(before: unknown, after: unknown): boolean {
  if (!object(before) || !object(after)) return true
  return before.accessToken !== after.accessToken || before.refreshToken !== after.refreshToken
}
