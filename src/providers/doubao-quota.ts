import type { ProviderCredential } from './types.js'

/** 只缓存明确的额度墙。按账号保存在现有加密凭据里，随双向同步共享恢复时刻，不共享用量。 */
const MAX_WEEK_MS = 7 * 24 * 3600_000 + 5 * 60_000

export function doubaoQuotaUntil(credential: ProviderCredential | undefined, now = Date.now()): number {
  if (credential?.provider !== 'doubaowork') return 0
  const until = Number(credential.extras?.doubao_quota_until)
  return Number.isSafeInteger(until) && until > now && until <= now + MAX_WEEK_MS ? until : 0
}

export function doubaoQuotaPatch(resetAt: unknown, now = Date.now()): Record<string, string> {
  const known = typeof resetAt === 'number' && Number.isSafeInteger(resetAt) && resetAt > now && resetAt <= now + MAX_WEEK_MS
  // 时间缺失或越界时短暂拦截自动重试，不能把误解析的明年日期当作真实额度窗口。
  return {
    doubao_quota_until: String(known ? resetAt : now + 5 * 60_000),
    doubao_quota_estimated: known ? '0' : '1',
  }
}

export function doubaoQuotaNotice(until: number, estimated = false): string {
  const clock = new Date(until + 8 * 3600_000).toISOString().slice(0, 16).replace('T', ' ')
  const when = estimated ? '未收到恢复时间，暂停请求至' : '预计恢复于'
  return '豆包工作额度已用完，' + when + '北京时间 ' + clock + '。已停止请求，不会切换到其他模型。'
}
