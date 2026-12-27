/**
 * 面板登录密码的**单向哈希**与校验（PBKDF2-HMAC-SHA256）。
 *
 * 登录成功签发独立会话令牌，数据库中只存令牌的摘要。
 *
 * ## 为什么迭代次数是 10 万，而不是更高的 60 万
 *
 * Cloudflare Workers 的 WebCrypto **对 PBKDF2 迭代次数有硬上限 100,000**，
 * 超过即抛 `NotSupportedError`。本项目同一份代码要跑 Workers 与 Node，
 * 只能取上限值。10 万按 OWASP 的 PBKDF2-SHA256 建议属于下限，但对
 * 「本机 127.0.0.1 自用面板」这个场景足够 —— 真正的防线是别把端口暴露到公网。
 *
 * ## 存储格式
 *
 * ```
 * pbkdf2-sha256$<迭代次数>$<盐 base64url>$<派生密钥 base64url>
 * ```
 *
 * 前缀 + 参数全部写在串里，将来换算法（改成 scrypt / Argon2）或调高迭代次数时，
 * 老哈希仍能按自己的参数验证，不需要强制所有人立刻改密码。
 */

/** 当前默认迭代次数（Workers 的上限）。 */
const DEFAULT_ITERATIONS = 100_000
/** 盐长度（字节）。16 字节 = 128 位，足以避免彩虹表与跨用户同盐。 */
const SALT_BYTES = 16
/** 派生密钥长度（字节）。32 字节与 SHA-256 输出等长。 */
const KEY_BYTES = 32
const PREFIX = 'pbkdf2-sha256'
/** 迭代次数的合理区间：低于下限等于没加，高于上限会被拿来当 DoS 放大器。 */
const MIN_ITERATIONS = 10_000
const MAX_ITERATIONS = 1_000_000

/** 面板账号记录（落 `AccountPoolDO` 的 `panelAuth`）。 */
export interface PanelAuthRecord {
  /** 账号名。 */
  username: string
  /** 见文件头的存储格式。 */
  hash: string
  /** 最后一次修改时间（ms）。 */
  updatedAt: number
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array | undefined {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return undefined
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4)
  try {
    const binary = atob(padded)
    const out = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i)
    return out
  } catch {
    return undefined
  }
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    KEY_BYTES * 8,
  )
  return new Uint8Array(bits)
}

/** 定长时间比较（长度不同也不提前返回，避免泄漏「对了几位」）。 */
function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  const length = Math.max(a.length, b.length)
  let diff = a.length ^ b.length
  for (let i = 0; i < length; i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return diff === 0
}

/** 判断一个串是否是本模块产出的哈希（用于区分「明文兼容值」）。 */
export function isPasswordHash(value: string): boolean {
  return value.startsWith(`${PREFIX}$`)
}

/** 生成哈希（每次调用都新取随机盐，同一密码两次结果不同）。 */
export async function hashPanelPassword(password: string, iterations = DEFAULT_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const key = await derive(password, salt, iterations)
  return `${PREFIX}$${iterations}$${toBase64Url(salt)}$${toBase64Url(key)}`
}

/**
 * 校验密码。
 *
 * 兼容两种存储值：
 * - 本模块的哈希 → 解析参数后重算派生值并定长比较；
 * - 其它任意串 → 当作明文比较（兼容早期 `.env` 里手写的 `PANEL_PASSWORD`，
 *   也兼容用户自己塞一个 `PANEL_PASSWORD_HASH` 却填了原文的情况）。
 */
export async function verifyPanelPassword(password: string, stored: string): Promise<boolean> {
  if (!isPasswordHash(stored)) {
    return equalBytes(new TextEncoder().encode(password), new TextEncoder().encode(stored))
  }
  const parts = stored.split('$')
  if (parts.length !== 4) return false
  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) return false
  const salt = fromBase64Url(parts[2] ?? '')
  const expected = fromBase64Url(parts[3] ?? '')
  if (salt === undefined || expected === undefined || expected.length !== KEY_BYTES) return false
  const actual = await derive(password, salt, iterations)
  return equalBytes(actual, expected)
}

/** 面板密码的最短长度。 */
export const MIN_PASSWORD_LENGTH = 6
/** 上限：PBKDF2 对超长输入本来就会先摘要，这里只为挡住明显的垃圾输入。 */
export const MAX_PASSWORD_LENGTH = 128

// ── 登录会话（面板不再认主密钥，只认这里签发的令牌） ──

/**
 * 会话令牌的生命周期：30 天。
 *
 * 太短会天天要求重登（本机自用很烦），太长则令牌一旦泄漏窗口过久。
 * 面板里改密码会**吊销全部会话**，所以 30 天是可接受的折中。
 */
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

/** 单个账号最多保留多少个有效会话（多设备 / 多浏览器）。 */
export const MAX_PANEL_SESSIONS = 50

/** 一条会话记录（落 `AccountPoolDO` 的 `panelSessions`）。 */
export interface PanelSessionRecord {
  /** 令牌的 SHA-256（hex）。**从不存令牌明文** —— 库被读走也拿不到可用的令牌。 */
  tokenHash: string
  /** 签发时的账号名（改账号名后老会话仍显示旧名，改密码会全部吊销）。 */
  username: string
  createdAt: number
  expiresAt: number
}

/** 生成会话令牌（32 字节 CSPRNG，base64url）。 */
export function generateSessionToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)))
}

/**
 * 令牌的摘要（hex）。
 *
 * ⚠️ 这里用**裸 SHA-256** 而不是 PBKDF2 是刻意的：令牌本身是 32 字节
 * 高熵随机串，不存在「字典穷举」的问题，慢哈希只会让**每个请求**都多付
 * 10 万轮迭代的 CPU。慢哈希是给「人选的低熵密码」用的，不是给随机令牌用的。
 */
export async function hashSessionToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
