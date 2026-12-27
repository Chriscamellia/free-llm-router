/** 一个 API Key 的优先模型。仅参与选路，不是账号权限白名单。 */
export interface CompatibleSelection {
  model: string
  models: string[]
}

const preferredField = 'preferredModels'

/** 原生渠道还要按实际凭据区分 API Key 和网页登录，尤其是 Gemini。 */
export const nativeKeyProvider = (provider: string) =>
  provider === 'gemini' || provider === 'modelscope' || provider === 'opencode'

export function validUpstreamId(value: string): boolean {
  return !!value && value.length <= 512 && !/[\u0000-\u001f\u007f]/.test(value) &&
    !/^openai-compatible\//i.test(value) && !/^auto$/i.test(value)
}

/** 只收完整 ID。用数组保留包含斜杠、冒号等字符的上游模型名，不根据逗号拆分。 */
export function validateSelection(model: string, input: unknown, secrets: string[] = []): CompatibleSelection {
  if (!Array.isArray(input)) throw new Error('已选模型必须是模型 ID 数组。')
  const ids = new Set<string>()
  for (const value of input) {
    if (typeof value !== 'string' || /[\u0000-\u001f\u007f]/.test(value) || !validUpstreamId(value.trim())) {
      throw new Error('请填写上游实际模型 ID，不含 auto、换行或路由前缀 openai-compatible/。')
    }
    const id = value.trim()
    if (secrets.some(s => s && (id === s || (s.length >= 8 && id.includes(s))))) {
      throw new Error('请只在密钥框中填写 API Key。')
    }
    ids.add(id)
  }
  if ((ids.size !== 0 || model) && !ids.has(model)) throw new Error('请从已选模型中指定一个默认模型。')
  return { model, models: [...ids] }
}

/** 旧凭据只有 defaultModel。读旧记录不触发写入或迁移，保留原有默认值。 */
export function preferredModels(extras: Record<string, string>): string[] {
  const fallback = extras.defaultModel?.trim()
  let raw: unknown
  if (extras[preferredField]) {
    try { raw = JSON.parse(extras[preferredField]) } catch { /* 无效扩展只用旧默认模型 */ }
  }
  const ids = new Set<string>()
  if (Array.isArray(raw)) {
    for (const item of raw) if (typeof item === 'string' && validUpstreamId(item.trim())) ids.add(item.trim())
  }
  if (fallback) ids.add(fallback)
  return [...ids]
}

/** 凭据的 extras 仍只存字符串，沿用原有加密和双向同步。 */
export function writeSelection(extras: Record<string, string>, choice: CompatibleSelection): void {
  if (choice.model) extras.defaultModel = choice.model
  else delete extras.defaultModel
  if (choice.models.length > 1) extras[preferredField] = JSON.stringify(choice.models)
  else delete extras[preferredField]
}
