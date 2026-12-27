/** 面板只能读到这些配置，密钥和登录凭据只允许从表单写入。 */
export type AccountEditKind = 'compatible' | 'modelscope' | 'gemini-key' | 'opencode' | 'login'

export interface AccountEditView {
  uid: string
  realm: string
  provider: string
  nickname: string
  revision: string
  kind: AccountEditKind
  baseUrl?: string
  baseHidden?: boolean
  model?: string
  models?: string[]
  region?: string
  project?: string
}

export function editBase(value: string): string {
  return value.trim().replace(/\/+$/, '')
}

/** 端点只接受根地址和路径，密钥不能通过查询串、URL 密码等途径回显。 */
export function validEditBase(value: string): boolean {
  if (!/^https?:\/\//i.test(value) || /[\s\\?#]/.test(value) || value.length > 2048) return false
  try {
    const url = new URL(value)
    return !!url.hostname && !url.username && !url.password
  } catch {
    return false
  }
}

export function needsFreshKey(view: AccountEditView, baseUrl: string, region: string): boolean {
  if (view.baseUrl === undefined) return false
  const effective = (base: string, area: string) => {
    if (base) return editBase(base)
    if (view.kind === 'gemini-key') return 'https://generativelanguage.googleapis.com'
    if (view.kind === 'modelscope') return area === 'intl'
      ? 'https://api-inference.modelscope.ai' : 'https://api-inference.modelscope.cn'
    return ''
  }
  const prev = effective(view.baseUrl, view.region ?? '')
  const next = effective(baseUrl, region)
  if (prev === next) return false
  try { return new URL(prev).origin !== new URL(next).origin } catch { return true }
}
