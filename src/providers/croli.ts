/**
 * Croli（croli.net）供应商适配器。
 *
 * ## 协议速览（依据 magpie-croli-free / dsh-connect-croli 参考实现逆向，2026-12-11 实测）
 *
 * | 用途 | 端点 | 认证 |
 * |---|---|---|
 * | 换取对话 Key | `GET https://api.croli.net/relay/api/relay/search` | `Bearer <Clerk JWT>`（不带设备签名） |
 * | 设备注册 | `POST /relay/api/device/challenge` → `POST /relay/api/device/register` | `Bearer <Clerk JWT>` + P-256 设备签名 |
 * | 对话 | `POST https://ds.croli.net/v1/chat/completions` | `Bearer csk_…` + 设备签名头（OpenAI 兼容） |
 * | 模型 | relay 返回的 `models[]` ∪ `GET /v1/models`（签名） | 同上 |
 * | 余额 | `GET https://ds.croli.net/credits/v1/account/balance` | `Bearer <Clerk JWT>` |
 * | 签到 | `GET /credits/v1/ops/home` → `POST /credits/v1/ops/checkin` | `Bearer <Clerk JWT>` |
 * | 续期 | `POST https://clerk.croli.net/oauth/token` | `grant_type=refresh_token`（Clerk 一次性轮换） |
 *
 * ## 请求签名（对话 / 模型）
 *
 * ```text
 * canonical = [METHOD, pathname, 秒时间戳, nonce, sha256hex(body), sha256hex(csk)].join("\n")
 * signature = base64url( ECDSA P-256 / SHA-256（**DER 编码**，canonical) )
 * ```
 *
 * 请求头：`x-croli-device-id` / `x-croli-timestamp` / `x-croli-nonce` / `x-croli-signature`。
 * ⚠️ WebCrypto 的 `sign()` 产出的是 **raw r‖s（64 字节）**，上游只认 DER ⇒ 必须转换
 * （见 `rawSignatureToDer`），否则服务端验签恒失败、表现为 403。
 *
 * ## 凭据形态
 *
 * Croli 桌面端的 `%APPDATA%\croli\auth.json`：`{ access_token, refresh_token, expires_at(秒) }`。
 * 其中 `access_token` 是 Clerk 签发的 JWT（`iss = https://clerk.croli.net`，寿命 24 小时）。
 *
 * ## 纪律与限制
 *
 * 1. 网页登录使用 OAuth 授权码和 PKCE，回调指向本服务，另保留原有的桌面端凭据导入。
 * 2. **零 `node:` 模块导入**：只用 `fetch` / `Response` / WebCrypto，Workers 与 Node 单测都能跑。
 * 3. **设备身份**：对话请求必须用一把 P-256 设备私钥签名，且该设备须先在 Croli 登记。
 *    Croli 对每个账号最多登记 3 台设备 ⇒ 本适配器**不做自动重注册**：
 *    已登记的钥匙被拒（设备在 Croli 侧被移除）时，引导用户删除账号后重新导入。
 * 4. **设备钥匙是确定性的**：由 `uid + refresh_token` 经 HMAC 派生（见 `deriveDeviceJwk`）。
 *    Cloudflare 的多个 Worker 实例互不共享内存，若用随机钥匙，两个实例并发注册
 *    会各占一个设备位；确定性钥匙让它们推导出**同一台设备**，重复登记是幂等的。
 *    登记成功后钥匙存进 `extras.croliDeviceKey`，之后一直沿用（不再重新派生）。
 * 5. **登录会话与桌面端共用**：Clerk 的 refresh token 是一次性的。本服务续期后，
 *    桌面端需要重新登录一次（之后两边各走各的会话，互不影响）；反之，若桌面端先续期，
 *    则需重新导入本服务的凭据（设备钥匙会保留）。
 */

import {
  ProviderError,
  type ChatRequest,
  type CheckinResult,
  type Provider,
  type ProviderBalance,
  type ProviderCredential,
  type ProviderModel,
} from './types.js'

// ─────────────────────────── 协议常量 ───────────────────────────

export const CROLI_PROVIDER_ID = 'croli'
export const CROLI_PROVIDER_NAME = 'Croli'

/** 推理网关默认基址（relay/search 可下发每个账号自己的地址）。 */
export const CROLI_GATEWAY_BASE = 'https://ds.croli.net/v1'

export const CROLI_RELAY_SEARCH_URL = 'https://api.croli.net/relay/api/relay/search'
export const CROLI_DEVICE_CHALLENGE_URL = 'https://api.croli.net/relay/api/device/challenge'
export const CROLI_DEVICE_REGISTER_URL = 'https://api.croli.net/relay/api/device/register'
export const CROLI_TOKEN_URL = 'https://clerk.croli.net/oauth/token'
export const CROLI_BALANCE_URL = 'https://ds.croli.net/credits/v1/account/balance'
export const CROLI_OPS_HOME_URL = 'https://ds.croli.net/credits/v1/ops/home'
export const CROLI_OPS_CHECKIN_URL = 'https://ds.croli.net/credits/v1/ops/checkin'

/** Clerk 签发方与公开 OAuth 客户端 id（旧 token 缺该字段时的兜底）。 */
export const CROLI_CLERK_ISSUER = 'https://clerk.croli.net'
export const CROLI_CLERK_CLIENT_ID = 'znV4SkcUsY1AektQ'

/**
 * 复刻 Croli 桌面端（Electron）的 UA —— Clerk 与积分接口看到的是一个浏览器 UA，
 * 而不是「free-llm-router/x」这种第三方客户端标识。
 */
export const CROLI_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Croli/0.0.21 Chrome/152.0.7977.54 Electron/44.0.0 Safari/537.36'

/** 凭据 `extras` 里的设备钥匙（JWK JSON）与设备 id。 */
export const CROLI_DEVICE_KEY_EXTRA = 'croliDeviceKey'
export const CROLI_DEVICE_ID_EXTRA = 'croliDeviceId'

export const CROLI_DEFAULT_MODEL = 'DeepSeek-V4.1-Flash'

/** 与 `index.ts` 的 `REFRESH_LEAD_MS` 同口径：距过期不足 1 小时才轮换登录令牌。 */
const CROLI_REFRESH_LEAD_MS = 60 * 60 * 1000
/** 对话 Key（csk）的内存缓存时长。 */
const CROLI_RELAY_TTL_MS = 30 * 60 * 1000
/** 设备登记被**确定性**拒绝（设备数超限等）后的冷却时长。 */
const CROLI_REGISTER_FAILURE_TTL_MS = 10 * 60 * 1000
const CROLI_API_TIMEOUT_MS = 20_000
const CROLI_CHAT_TIMEOUT_MS = 300_000
const CROLI_DEVICE_NAME = 'free-llm-router'
const CROLI_DEVICE_MODEL = 'free-llm-router (Cloudflare Workers)'
const CROLI_DEVICE_MISSING_MESSAGE =
  'Croli 设备尚未注册（forbidden）：本服务需要用自己的设备身份为请求签名。'
  + '若该错误持续出现，请在 Croli 设置里确认设备数未达上限（每个账号 3 台），'
  + '然后在面板删除并重新导入该账号。'

/**
 * 参考实现列出的模型与上下文上限（上游目录未给出这些字段时作为兜底）。
 */
export const CROLI_KNOWN_MODELS: readonly ProviderModel[] = [
  { id: 'DeepSeek-V4.1-Flash', name: 'DeepSeek V4.1 Flash', contextWindow: 1_000_000, maxOutput: 128_000, supportsImage: false, isFree: false },
  { id: 'gpt-5.6-luna', name: 'GPT-5.6 Luna', contextWindow: 1_000_000, maxOutput: 128_000, supportsImage: false, isFree: false },
  { id: 'gpt-5.6-sol', name: 'GPT-5.6 Sol', contextWindow: 1_000_000, maxOutput: 128_000, supportsImage: false, isFree: false },
  { id: 'gpt-6.1-sol', name: 'GPT-6.1 Sol', contextWindow: 1_000_000, maxOutput: 128_000, supportsImage: false, isFree: false },
  { id: 'claude-opus-5.5', name: 'Claude Opus 5.5', contextWindow: 1_000_000, maxOutput: 128_000, supportsImage: false, isFree: false },
  { id: 'claude-sonnet-5', name: 'Claude Sonnet 5', contextWindow: 1_000_000, maxOutput: 128_000, supportsImage: false, isFree: false },
]

// ─────────────────────────── 编码 / 摘要工具（纯 Web 标准） ───────────────────────────

const utf8 = new TextEncoder()
const EMPTY_BYTES = new Uint8Array(0)

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i] ?? 0)
  return btoa(binary)
}

export function base64ToBytes(text: string): Uint8Array {
  const normalized = text.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')
  const binary = atob(normalized + '='.repeat((4 - (normalized.length % 4)) % 4))
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i)
  return out
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length; i += 1) out += (bytes[i] ?? 0).toString(16).padStart(2, '0')
  return out
}

export async function sha256Hex(data: Uint8Array): Promise<string> {
  return bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', data)))
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let out = 0n
  for (const byte of bytes) out = (out << 8n) | BigInt(byte)
  return out
}

function bigIntToBytes(value: bigint, length: number): Uint8Array {
  const out = new Uint8Array(length)
  let rest = value
  for (let i = length - 1; i >= 0; i -= 1) {
    out[i] = Number(rest & 0xffn)
    rest >>= 8n
  }
  return out
}

/**
 * WebCrypto 的 ECDSA 签名（raw：r‖s，各 32 字节）转 **DER**（ASN.1 `SEQUENCE(INTEGER r, INTEGER s)`）。
 *
 * ⚠️ 整数要去掉多余的前导零；最高位为 1 时要补一个 `0x00`（否则会被当成负数）。
 */
export function rawSignatureToDer(raw: Uint8Array): Uint8Array {
  if (raw.length !== 64) throw new Error(`ECDSA 签名长度异常（期望 64，实际 ${raw.length}）`)
  const derInteger = (bytes: Uint8Array): Uint8Array => {
    let start = 0
    while (start < bytes.length - 1 && bytes[start] === 0x00) start += 1
    const body = bytes.slice(start)
    const padded = (body[0] ?? 0) >= 0x80 ? new Uint8Array([0x00, ...body]) : body
    return new Uint8Array([0x02, padded.length, ...padded])
  }
  const r = derInteger(raw.slice(0, 32))
  const s = derInteger(raw.slice(32))
  return new Uint8Array([0x30, r.length + s.length, ...r, ...s])
}

// ─────────────────────────── P-256 纯算术（确定性设备钥匙用） ───────────────────────────
//
// WebCrypto 没有「由私钥标量算公钥」的接口：JWK 私钥导入时必须同时给出 x / y。
// 为了让多个 Worker 实例推导出**同一把**确定性钥匙（见文件头第 4 条），
// 这里用 BigInt 实现最简的雅可比坐标标量乘（约 1–2ms，只在首次登记时跑一次）。

const P256_P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn
const P256_A = P256_P - 3n
const P256_N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n
const P256_GX = 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n
const P256_GY = 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n

/** 雅可比坐标 (X, Y, Z)；`Z = 0` 表示无穷远点。 */
type Jacobian = readonly [bigint, bigint, bigint]

function p256Mod(value: bigint): bigint {
  const rest = value % P256_P
  return rest < 0n ? rest + P256_P : rest
}

/** `P` 是素数 ⇒ 逆元用费马小定理 `a^(P-2) mod P`（只在最后转仿射坐标时用一次）。 */
function p256PowMod(base: bigint, exponent: bigint): bigint {
  let result = 1n
  let b = p256Mod(base)
  let e = exponent
  while (e > 0n) {
    if ((e & 1n) === 1n) result = (result * b) % P256_P
    b = (b * b) % P256_P
    e >>= 1n
  }
  return result
}

function p256Double(point: Jacobian): Jacobian {
  const [x1, y1, z1] = point
  if (z1 === 0n || y1 === 0n) return [1n, 1n, 0n]
  const y1sq = (y1 * y1) % P256_P
  const s = (4n * x1 * y1sq) % P256_P
  const z1sq = (z1 * z1) % P256_P
  const m = p256Mod(3n * x1 * x1 + P256_A * z1sq * z1sq)
  const x3 = p256Mod(m * m - 2n * s)
  const y3 = p256Mod(m * (s - x3) - 8n * y1sq * y1sq)
  const z3 = (2n * y1 * z1) % P256_P
  return [x3, y3, z3]
}

function p256Add(p: Jacobian, q: Jacobian): Jacobian {
  const [x1, y1, z1] = p
  const [x2, y2, z2] = q
  if (z1 === 0n) return q
  if (z2 === 0n) return p
  const z1sq = (z1 * z1) % P256_P
  const z2sq = (z2 * z2) % P256_P
  const u1 = (x1 * z2sq) % P256_P
  const u2 = (x2 * z1sq) % P256_P
  const s1 = (y1 * z2 * z2sq) % P256_P
  const s2 = (y2 * z1 * z1sq) % P256_P
  if (u1 === u2) return s1 === s2 ? p256Double(p) : [1n, 1n, 0n]
  const h = p256Mod(u2 - u1)
  const r = p256Mod(s2 - s1)
  const hsq = (h * h) % P256_P
  const hcu = (hsq * h) % P256_P
  const u1hsq = (u1 * hsq) % P256_P
  const x3 = p256Mod(r * r - hcu - 2n * u1hsq)
  const y3 = p256Mod(r * (u1hsq - x3) - s1 * hcu)
  const z3 = (z1 * z2 * h) % P256_P
  return [x3, y3, z3]
}

/** 计算 `scalar · G` 的仿射坐标。 */
export function p256ScalarMultBase(scalar: bigint): { x: bigint; y: bigint } {
  let result: Jacobian = [1n, 1n, 0n]
  let addend: Jacobian = [P256_GX, P256_GY, 1n]
  let k = scalar
  while (k > 0n) {
    if ((k & 1n) === 1n) result = p256Add(result, addend)
    addend = p256Double(addend)
    k >>= 1n
  }
  const [, , z] = result
  if (z === 0n) throw new Error('P-256 标量乘得到无穷远点')
  const zInv = p256PowMod(z, P256_P - 2n)
  const zInv2 = (zInv * zInv) % P256_P
  const zInv3 = (zInv2 * zInv) % P256_P
  return { x: ((result[0] * zInv2) % P256_P), y: ((result[1] * zInv3) % P256_P) }
}

// ─────────────────────────── 设备身份 ───────────────────────────

export interface DeviceJwk {
  kty: 'EC'
  crv: 'P-256'
  d: string
  x: string
  y: string
}

interface DeviceIdentity {
  jwk: DeviceJwk
  /** 未压缩公钥点（`0x04‖x‖y`）的 base64url，登记设备时上交。 */
  publicKey: string
  /** `sha256(0x04‖x‖y)` 的十六进制，签名头 `x-croli-device-id`。 */
  deviceId: string
}

/**
 * 派生某账号的设备钥匙（**确定性**：同一 `uid + refresh_token` 永远得到同一把）。
 *
 * `d = HMAC-SHA256(key = refresh_token, "free-llm-router|croli-device|<uid>") mod n`，
 * 公钥由 `d · G` 算出。没有 refresh token 时退回随机钥匙（此时不具备幂等性）。
 */
export async function deriveDeviceJwk(uid: string, refreshToken: string): Promise<DeviceJwk> {
  if (refreshToken === '') {
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
      'sign',
    ])) as CryptoKeyPair
    return parseDeviceJwk(JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey)))
  }
  const seed = await crypto.subtle.importKey('raw', utf8.encode(refreshToken), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', seed, utf8.encode(`${CROLI_DEVICE_NAME}|croli-device|${uid}`)))
  let d = bytesToBigInt(mac) % P256_N
  if (d === 0n) d = 1n
  const { x, y } = p256ScalarMultBase(d)
  return {
    kty: 'EC',
    crv: 'P-256',
    d: bytesToBase64Url(bigIntToBytes(d, 32)),
    x: bytesToBase64Url(bigIntToBytes(x, 32)),
    y: bytesToBase64Url(bigIntToBytes(y, 32)),
  }
}

function badDeviceKey(detail: string): ProviderError {
  return new ProviderError({
    provider: CROLI_PROVIDER_ID,
    message: `Croli 设备钥匙无效（forbidden）：${detail}。请在面板删除该账号后重新导入，以重新登记设备。`,
  })
}

function parseDeviceJwk(text: string): DeviceJwk {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw badDeviceKey('钥匙不是合法的 JWK JSON')
  }
  const record = parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : undefined
  const field = (key: string): string => {
    const value = record?.[key]
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : ''
  }
  if (record === undefined || record['kty'] !== 'EC' || record['crv'] !== 'P-256') {
    throw badDeviceKey('钥匙不是 P-256 椭圆曲线私钥')
  }
  const d = field('d')
  const x = field('x')
  const y = field('y')
  if (d === '' || x === '' || y === '') throw badDeviceKey('JWK 缺少 d / x / y')
  if (base64ToBytes(x).length !== 32 || base64ToBytes(y).length !== 32) {
    throw badDeviceKey('公钥坐标长度不是 32 字节')
  }
  return { kty: 'EC', crv: 'P-256', d, x, y }
}

function devicePoint(jwk: DeviceJwk): Uint8Array {
  const point = new Uint8Array(65)
  point[0] = 0x04
  point.set(base64ToBytes(jwk.x), 1)
  point.set(base64ToBytes(jwk.y), 33)
  return point
}

/**
 * 把凭据里存的设备钥匙（JWK JSON，或 PKCS#8 的 PEM / 裸 base64）加载成设备身份。
 */
async function loadDeviceIdentity(rawKey: string): Promise<DeviceIdentity> {
  const trimmed = rawKey.trim()
  let jwk: DeviceJwk
  if (trimmed.startsWith('{')) {
    jwk = parseDeviceJwk(trimmed)
  } else {
    const der = base64ToBytes(trimmed.replace(/-----[A-Z ]+-----/g, ''))
    if (der.length < 60 || der[0] !== 0x30) throw badDeviceKey('不是有效的 PKCS#8 私钥')
    try {
      const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign'])
      jwk = parseDeviceJwk(JSON.stringify(await crypto.subtle.exportKey('jwk', key)))
    } catch (error) {
      throw badDeviceKey(`PKCS#8 导入失败：${error instanceof Error ? error.message : String(error)}`)
    }
  }
  const point = devicePoint(jwk)
  return { jwk, publicKey: bytesToBase64Url(point), deviceId: await sha256Hex(point) }
}

const deviceKeyCache = new Map<string, Promise<CryptoKey>>()

function importDeviceKey(jwk: DeviceJwk): Promise<CryptoKey> {
  const cached = deviceKeyCache.get(jwk.d)
  if (cached !== undefined) return cached
  const pending = crypto.subtle
    .importKey('jwk', { kty: 'EC', crv: 'P-256', d: jwk.d, x: jwk.x, y: jwk.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
    .catch((error: unknown) => {
      deviceKeyCache.delete(jwk.d)
      throw badDeviceKey(`JWK 导入失败：${error instanceof Error ? error.message : String(error)}`)
    })
  deviceKeyCache.set(jwk.d, pending)
  if (deviceKeyCache.size > 32) {
    const oldest = deviceKeyCache.keys().next()
    if (!oldest.done) deviceKeyCache.delete(oldest.value)
  }
  return pending
}

/** 用设备私钥对 canonical 文本做 ECDSA P-256 / SHA-256 签名（DER → base64url）。 */
export async function signWithDeviceJwk(jwk: DeviceJwk, canonical: string): Promise<string> {
  const key = await importDeviceKey(jwk)
  const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8.encode(canonical)))
  return bytesToBase64Url(rawSignatureToDer(raw))
}

async function signedHeaders(
  device: DeviceIdentity,
  apiKey: string,
  method: string,
  pathname: string,
  body: Uint8Array,
): Promise<Record<string, string>> {
  const timestamp = String(Math.floor(Date.now() / 1000))
  const nonce = bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
  const canonical = [
    method.toUpperCase(),
    pathname,
    timestamp,
    nonce,
    await sha256Hex(body),
    await sha256Hex(utf8.encode(apiKey)),
  ].join('\n')
  return {
    'x-croli-device-id': device.deviceId,
    'x-croli-timestamp': timestamp,
    'x-croli-nonce': nonce,
    'x-croli-signature': await signWithDeviceJwk(device.jwk, canonical),
  }
}

// ─────────────────────────── 通用小工具 ───────────────────────────

function pickString(source: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  }
  return ''
}

/** 日志 / 错误文案里绝不出现 csk 与 JWT。 */
function redactSecrets(text: string): string {
  return text
    .replace(/csk_[A-Za-z0-9_-]+/g, 'csk_***')
    .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '<jwt>')
}

function parseJsonObject(text: string): Record<string, unknown> | undefined {
  try {
    const parsed: unknown = JSON.parse(text)
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : undefined
  } catch {
    return undefined
  }
}

/** 提取上游响应里的错误细节（脱敏并截断）。 */
function detailOf(text: string): string {
  const record = parseJsonObject(text)
  if (record !== undefined) {
    const err = record['error']
    if (err !== null && typeof err === 'object' && !Array.isArray(err)) {
      const message = (err as Record<string, unknown>)['message']
      if (typeof message === 'string' && message.trim() !== '') return redactSecrets(message.trim()).slice(0, 300)
    }
    for (const key of ['message', 'msg', 'error', 'detail', 'error_description', 'hint']) {
      const value = record[key]
      if (typeof value === 'string' && value.trim() !== '') return redactSecrets(value.trim()).slice(0, 300)
    }
  }
  const trimmed = redactSecrets(text.trim())
  return trimmed === '' ? '(空响应体)' : trimmed.slice(0, 300)
}

function toEpochMs(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value > 1e11 ? value : value * 1000
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const numeric = Number(value)
    if (Number.isFinite(numeric) && numeric > 0) return numeric > 1e11 ? numeric : numeric * 1000
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function toFiniteNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

// ─────────────────────────── JWT / 凭据解析 ───────────────────────────

export function decodeJwtPayload(token: string): Record<string, unknown> | undefined {
  const parts = token.split('.')
  if (parts.length !== 3) return undefined
  try {
    return parseJsonObject(new TextDecoder().decode(base64ToBytes(parts[1] ?? '')))
  } catch {
    return undefined
  }
}

/** 判断一段 JWT 是否为 Croli（Clerk）签发的登录令牌。 */
export function isCroliJwt(token: string): boolean {
  const payload = decodeJwtPayload(token)
  if (payload === undefined || typeof payload['sub'] !== 'string' || payload['sub'] === '') return false
  const iss = typeof payload['iss'] === 'string' ? payload['iss'].replace(/\/+$/, '') : ''
  if (iss === CROLI_CLERK_ISSUER) return true
  const party = [payload['azp'], payload['client_id']].find((value) => typeof value === 'string')
  return party === CROLI_CLERK_CLIENT_ID
}

/**
 * 网页版 OAuth 登录（授权码 + PKCE）。
 *
 * 为什么可以纯网页完成：Croli 用的是标准 Clerk OAuth application
 * （client_id 见 {@link CROLI_CLERK_CLIENT_ID}），授权码流程的 Redirect URI
 * 由发起方决定 —— 回调可以指到本服务自己的 URL（与 codearts / trae 同型），
 * 不必像桌面端那样监听 `127.0.0.1:<port>`。
 *
 * 流程（状态机在 index.ts）：
 *   1. {@link startCroliWebLogin} 生成 verifier + challenge + state，
 *      verifier **只存服务端会话**，不回前端；
 *   2. 浏览器跳 Croli 授权，授权后带 `code` 回到本服务 `/login/croli/callback`；
 *   3. {@link completeCroliWebLogin} 用 code + verifier 换 token，校验 JWT，
 *      结果交给 {@link parseCredential} 归一后落盘。
 *
 * 全程零 `node:` 依赖（WebCrypto + fetch），Workers 与 Node 单测都能跑。
 */
export interface CroliWebLoginStart {
  state: string
  verifier: string
  authUrl: string
  callbackUrl: string
}

export function buildCroliConsentUrl(input: {
  codeChallenge: string
  state: string
  callbackUrl: string
}): string {
  const u = new URL('https://croli.net/desktop/consent/')
  u.searchParams.set('client_id', CROLI_CLERK_CLIENT_ID)
  u.searchParams.set('code_challenge', input.codeChallenge)
  u.searchParams.set('code_challenge_method', 'S256')
  u.searchParams.set('redirect_uri', input.callbackUrl)
  u.searchParams.set('response_type', 'code')
  u.searchParams.set('scope', 'profile email offline_access')
  u.searchParams.set('state', input.state)
  return u.toString()
}

export async function startCroliWebLogin(callbackUrl: string): Promise<CroliWebLoginStart> {
  const verifier = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)))
  const state = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(16)))
  const challenge = bytesToBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
  return {
    state,
    verifier,
    callbackUrl,
    authUrl: buildCroliConsentUrl({ codeChallenge: challenge, state, callbackUrl }),
  }
}

/** 授权码换令牌。返回的凭据形状与桌面端 auth.json 一致，可直接喂给 parseCredential。 */
export async function completeCroliWebLogin(input: {
  code: string
  verifier: string
  callbackUrl: string
  signal?: AbortSignal
}): Promise<{ access_token: string; refresh_token: string; expires_at: number }> {
  let response: Response
  try {
    response = await fetch(CROLI_TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': CROLI_USER_AGENT },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: CROLI_CLERK_CLIENT_ID,
        code: input.code,
        redirect_uri: input.callbackUrl,
        code_verifier: input.verifier,
      }).toString(),
      signal: input.signal,
    })
  } catch (error) {
    throw new Error(`连接 Croli 令牌服务器失败：${error instanceof Error ? error.message : String(error)}`)
  }
  const text = await response.text()
  if (!response.ok) {
    let reason = `HTTP ${response.status}`
    try {
      const body = parseJsonObject(text)
      reason = typeof body?.['error_description'] === 'string' ? body['error_description']
        : typeof body?.['error'] === 'string' ? body['error'] : reason
    } catch { /* 非 JSON 响应，保留 HTTP 状态 */ }
    throw new Error(`Croli 授权码换取令牌被拒（${reason}）。授权码只能用一次，请回面板重新发起登录。`)
  }
  const body = parseJsonObject(text)
  const accessToken = typeof body?.['access_token'] === 'string' ? body['access_token'] : ''
  const refreshToken = typeof body?.['refresh_token'] === 'string' ? body['refresh_token'] : ''
  if (accessToken === '' || refreshToken === '') throw new Error('Croli 令牌响应缺少 access_token 或 refresh_token')
  if (!isCroliJwt(accessToken)) throw new Error('Croli 返回的 access_token 不是有效的登录令牌（签发方不符）')
  const payload = decodeJwtPayload(accessToken)
  const exp = typeof payload?.['exp'] === 'number' ? payload['exp'] : 0
  const expiresAt = exp > 0 ? exp : Math.floor(Date.now() / 1000) + (typeof body?.['expires_in'] === 'number' ? body['expires_in'] : 0)
  return { access_token: accessToken, refresh_token: refreshToken, expires_at: expiresAt }
}

/**
 * 对象凭据的判别式：只认 Croli **独有**的特征。
 *
 * ⚠️ `access_token` / `refresh_token` / `expires_at` 这组字段名非常通用，
 * 绝不能仅凭字段名认领 —— 必须令牌本身是 Croli 的 JWT。
 */
export function looksLikeCroliCredential(input: Record<string, unknown>): boolean {
  if (input['provider'] === CROLI_PROVIDER_ID) return true
  for (const key of Object.keys(input)) {
    if (!key.toLowerCase().includes('croli')) continue
    const value = input[key]
    if (typeof value === 'string' && value.trim() !== '') return true
  }
  for (const key of ['accessToken', 'access_token', 'token', 'jwt']) {
    const value = input[key]
    if (typeof value === 'string' && value.trim() !== '' && isCroliJwt(value.trim())) return true
  }
  return false
}

/**
 * 解析用户导入的凭据（Croli 桌面端的 auth.json，或其 camelCase 变体）。
 *
 * ⚠️ 不支持只粘贴 `csk_` Key：对话请求必须附带设备签名，单独的 Key 无法使用。
 */
export function parseCredential(input: unknown): ProviderCredential {
  const fail = (message: string): ProviderError => new ProviderError({ provider: CROLI_PROVIDER_ID, message })

  let source: Record<string, unknown> | undefined
  if (typeof input === 'string') {
    const trimmed = input.trim()
    if (trimmed === '') throw fail('Croli 凭据为空')
    if (!trimmed.startsWith('{')) {
      throw fail('Croli 凭据必须是 Croli 桌面端 auth.json 的 JSON 对象（含 access_token）；不支持直接粘贴 csk_ Key（对话请求需要设备签名，单独的 Key 无法使用）')
    }
    source = parseJsonObject(trimmed)
    if (source === undefined) throw fail('Croli 凭据不是合法的 JSON 对象')
  } else if (isRecord(input)) {
    source = input
    for (const key of ['auth', 'credential', 'credentials', 'croli', 'data']) {
      const nested = source[key]
      if (isRecord(nested)) {
        source = nested
        break
      }
    }
  } else {
    throw fail('Croli 凭据必须是 Croli 桌面端 auth.json 的 JSON 对象（含 access_token / refresh_token / expires_at）')
  }

  const accessToken = pickString(source, ['accessToken', 'access_token', 'token', 'jwt'])
  if (accessToken === '') throw fail('Croli 凭据缺少 access_token（请导入 Croli 桌面端的 auth.json）')
  if (!isCroliJwt(accessToken)) {
    throw fail('access_token 不是 Croli 的登录令牌（JWT 的签发方必须是 https://clerk.croli.net）')
  }
  const refreshToken = pickString(source, ['refreshToken', 'refresh_token'])

  const payload = decodeJwtPayload(accessToken)
  const uid = pickString(payload ?? {}, ['sub']) || pickString(source, ['uid', 'sub', 'userId', 'user_id'])
  if (uid === '') throw fail('Croli 凭据缺少账号标识（JWT 的 sub）')

  // 过期时刻以 JWT 的 exp 为准；缺失时回退到文件里的 expires_at。
  const exp = toEpochMs(payload?.['exp'])
  let fileExpiry = 0
  for (const key of ['expiresAt', 'expires_at', 'accessTokenExpiresAt', 'accessToken_expires_at']) {
    fileExpiry = toEpochMs(source[key])
    if (fileExpiry > 0) break
  }
  const expiresAt = exp > 0 ? exp : fileExpiry

  const extras: Record<string, string> = {}
  const deviceKey = pickString(source, ['croliDeviceKey', 'deviceKey', 'device_key', 'CROLI_DEVICE_KEY'])
  if (deviceKey !== '') {
    if (deviceKey.trim().startsWith('{')) {
      parseDeviceJwk(deviceKey)
    } else {
      let der: Uint8Array
      try {
        der = base64ToBytes(deviceKey.replace(/-----[A-Z ]+-----/g, ''))
      } catch {
        throw badDeviceKey('不是合法的 base64 / PEM 编码')
      }
      if (der.length < 60 || der[0] !== 0x30) throw badDeviceKey('不是有效的 PKCS#8 (P-256) 私钥')
    }
    extras[CROLI_DEVICE_KEY_EXTRA] = deviceKey
  }
  const deviceId = pickString(source, ['croliDeviceId', 'deviceId', 'device_id'])
  if (deviceId !== '' && extras[CROLI_DEVICE_KEY_EXTRA] !== undefined) extras[CROLI_DEVICE_ID_EXTRA] = deviceId

  const nickname = pickString(source, ['nickname', 'label']) || `Croli · ${uid.slice(-6)}`
  return { provider: CROLI_PROVIDER_ID, uid, accessToken, refreshToken, expiresAt, nickname, extras }
}

// ─────────────────────────── HTTP 工具 ───────────────────────────

interface UpstreamJson {
  status: number
  ok: boolean
  text: string
  json: Record<string, unknown> | undefined
}

/** 带 `Bearer <JWT>` 的 JSON 请求（relay / 设备登记 / 余额 / 签到共用）。 */
async function requestJson(
  url: string,
  init: { method: 'GET' | 'POST'; accessToken: string; body?: Record<string, unknown>; signal: AbortSignal; timeoutMs?: number },
): Promise<UpstreamJson> {
  let response: Response
  try {
    response = await fetch(url, {
      method: init.method,
      headers: {
        authorization: `Bearer ${init.accessToken}`,
        accept: 'application/json',
        ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}),
        'user-agent': CROLI_USER_AGENT,
      },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      signal: AbortSignal.any([init.signal, AbortSignal.timeout(init.timeoutMs ?? CROLI_API_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (init.signal.aborted) throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: '请求已被客户端取消' })
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      retryable: true,
      message: `Croli 接口网络异常（${url}）：${error instanceof Error ? error.message : String(error)}`,
    })
  }
  const text = await response.text().catch(() => '')
  return { status: response.status, ok: response.ok, text, json: parseJsonObject(text) }
}

// ─────────────────────────── 对话 Key（relay） ───────────────────────────

interface RelayConnection {
  base: string
  apiKey: string
  models: unknown[]
}

/** 进程内缓存：Key 按账号 + 令牌尾部分桶，令牌轮换后自动失效。 */
const relayCache = new Map<string, { value: RelayConnection; expiresAt: number }>()

function relayCacheKey(credential: ProviderCredential): string {
  return `${credential.uid}:${credential.accessToken.slice(-32)}`
}

function invalidateRelay(credential: ProviderCredential): void {
  relayCache.delete(relayCacheKey(credential))
}

/** 对话 Key 只能发往 Croli 自己的 https 主机。 */
function normalizeGatewayBase(value: string): string {
  let url: URL
  try {
    url = new URL(value, CROLI_GATEWAY_BASE)
  } catch {
    throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: `Croli 网关地址无效：${value}` })
  }
  if (url.protocol !== 'https:' || !/(^|\.)croli\.net$/i.test(url.hostname)) {
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      message: `Croli 网关地址必须使用 https://*.croli.net，已拒绝把对话 Key 发往其他主机（${url.hostname}）`,
    })
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`
}

/**
 * 用登录令牌换取对话 Key（`csk_…`）与网关地址。
 *
 * ⚠️ 与 Croli 网页端一致：这里**不带设备签名**（未登记设备的账号不该在这里被提前挡掉）。
 */
async function fetchRelay(credential: ProviderCredential, signal: AbortSignal, forceRefresh = false): Promise<RelayConnection> {
  const cacheKey = relayCacheKey(credential)
  const now = Date.now()
  if (!forceRefresh) {
    const cached = relayCache.get(cacheKey)
    if (cached !== undefined && cached.expiresAt > now) return cached.value
  }

  const result = await requestJson(CROLI_RELAY_SEARCH_URL, { method: 'GET', accessToken: credential.accessToken, signal })
  if (!result.ok) {
    const detail = redactSecrets(result.text).slice(0, 240)
    if (result.status === 401) {
      throw new ProviderError({
        provider: CROLI_PROVIDER_ID,
        httpStatus: 401,
        message: `Croli 登录态已失效（unauthorized，HTTP 401）：请在 Croli 桌面端重新登录后重新导入凭据。${detail}`,
      })
    }
    if (result.status === 403) {
      throw new ProviderError({
        provider: CROLI_PROVIDER_ID,
        httpStatus: 403,
        message: `Croli 拒绝了本服务的访问（forbidden，HTTP 403）：请在面板删除该 Croli 账号后重新导入凭据。${detail}`,
      })
    }
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      httpStatus: result.status,
      retryable: result.status === 429 || result.status >= 500,
      message: `Croli 聊天路由接口 HTTP ${result.status}：${detail}`,
    })
  }

  const root = result.json
  const rows: unknown[] =
    root !== undefined && Array.isArray(root['resources'])
      ? (root['resources'] as unknown[])
      : root !== undefined && Array.isArray(root['data'])
        ? (root['data'] as unknown[])
        : []
  const keyOf = (row: unknown): string => (isRecord(row) && typeof row['sk'] === 'string' ? row['sk'].trim() : '')
  const pool = rows.find((row) => keyOf(row).startsWith('csk_')) ?? rows.find((row) => keyOf(row).length >= 16)
  const apiKey = keyOf(pool)
  if (pool === undefined || apiKey === '') {
    throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: 'Croli 账号没有可用的对话 Key（relay/search 未返回 csk_）' })
  }
  const url = isRecord(pool) && typeof pool['url'] === 'string' && pool['url'].trim() !== '' ? pool['url'] : CROLI_GATEWAY_BASE
  const models = isRecord(pool) && Array.isArray(pool['models']) ? (pool['models'] as unknown[]) : []

  const value: RelayConnection = { base: normalizeGatewayBase(url), apiKey, models }
  relayCache.set(cacheKey, { value, expiresAt: now + CROLI_RELAY_TTL_MS })
  if (relayCache.size > 64) {
    const oldest = relayCache.keys().next()
    if (!oldest.done) relayCache.delete(oldest.value)
  }
  return value
}

// ─────────────────────────── 设备登记 ───────────────────────────

const registerInflight = new Map<string, Promise<ProviderCredential>>()
const registerFailures = new Map<string, { until: number; error: ProviderError }>()

function failDeviceRegister(message: string, httpStatus: number, deterministic: boolean, uid: string): ProviderError {
  const error = new ProviderError({ provider: CROLI_PROVIDER_ID, httpStatus, message })
  if (deterministic) registerFailures.set(uid, { until: Date.now() + CROLI_REGISTER_FAILURE_TTL_MS, error })
  return error
}

/** 服务端明确表示「这台设备已登记」（确定性钥匙 ⇒ 多个实例会推导出同一把钥匙）。 */
function isAlreadyRegisteredCode(code: string): boolean {
  return /device/i.test(code)
    && /already|exist|duplicate|registered/i.test(code)
    && !/not_|invalid|expired|missing/i.test(code)
}

async function registerDevice(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderCredential> {
  const now = Date.now()
  const failed = registerFailures.get(credential.uid)
  if (failed !== undefined && failed.until > now) throw failed.error

  const jwk = await deriveDeviceJwk(credential.uid, credential.refreshToken)
  const point = devicePoint(jwk)
  const publicKey = bytesToBase64Url(point)
  const deviceId = await sha256Hex(point)
  const machineHash = await sha256Hex(utf8.encode(`${CROLI_DEVICE_NAME}|${publicKey}`))

  // ① 挑战
  const challengeRes = await requestJson(CROLI_DEVICE_CHALLENGE_URL, {
    method: 'POST',
    accessToken: credential.accessToken,
    body: {},
    signal,
  })
  const challenge = typeof challengeRes.json?.['challenge'] === 'string' ? (challengeRes.json['challenge'] as string).trim() : ''
  if (!challengeRes.ok || challenge === '') {
    const authHint = challengeRes.status === 401
      ? '登录态已失效（unauthorized），请在 Croli 桌面端重新登录后重新导入凭据；'
      : ''
    throw failDeviceRegister(
      `Croli 设备登记失败（HTTP ${challengeRes.status}）：${detailOf(challengeRes.text)}。${authHint}`,
      challengeRes.status === 401 ? 401 : 0,
      challengeRes.status === 401 || challengeRes.status === 403 || challengeRes.status === 400,
      credential.uid,
    )
  }

  // ② 用设备私钥签 `croli-device-register\n<challenge>\n<machineHash>`
  const signature = await signWithDeviceJwk(jwk, `croli-device-register\n${challenge}\n${machineHash}`)

  // ③ 登记
  const registerRes = await requestJson(CROLI_DEVICE_REGISTER_URL, {
    method: 'POST',
    accessToken: credential.accessToken,
    body: {
      deviceId,
      publicKey,
      challenge,
      signature,
      keyStorage: 'keychain',
      machineHash,
      deviceName: CROLI_DEVICE_NAME,
      deviceModel: CROLI_DEVICE_MODEL,
    },
    signal,
  })
  const success = registerRes.json?.['success'] === true
  if (!registerRes.ok || !success) {
    const rawCode = typeof registerRes.json?.['error'] === 'string' ? (registerRes.json['error'] as string).trim() : ''
    const code = rawCode !== '' ? rawCode : `http_${registerRes.status}`
    if (!isAlreadyRegisteredCode(code)) {
      const authHint = registerRes.status === 401 ? '；登录态已失效（unauthorized），请在 Croli 桌面端重新登录后重新导入凭据' : ''
      const message = code === 'account_device_limit'
        ? '这个 Croli 账号已绑定 3 台设备（account_device_limit）。请在 Croli 设置里移除一台不再使用的设备，然后在面板删除并重新导入该账号。'
        : code === 'device_account_limit'
          ? '本服务的设备身份已绑定过多 Croli 账号（device_account_limit）。请减少导入的 Croli 账号数量，或先在 Croli 设置里清理旧设备。'
          : `Croli 设备登记失败（${code}）${authHint}：${detailOf(registerRes.text)}`
      throw failDeviceRegister(
        message,
        registerRes.status === 401 ? 401 : 0,
        registerRes.ok || registerRes.status === 400 || registerRes.status === 401 || registerRes.status === 403,
        credential.uid,
      )
    }
  }

  // ⚠️ 设备 id 始终用本地算出的 `sha256(公钥点)`：签名头 `x-croli-device-id` 用的就是它
  //（与参考实现一致）。服务端响应里即使带了别的 id，也不能拿它覆盖 ——
  // 否则「已存的 id ≠ 本地算出的 id」会让每次续期都来回改写这个字段。
  registerFailures.delete(credential.uid)
  invalidateRelay(credential)
  return {
    ...credential,
    extras: {
      ...credential.extras,
      [CROLI_DEVICE_KEY_EXTRA]: JSON.stringify(jwk),
      [CROLI_DEVICE_ID_EXTRA]: deviceId,
    },
  }
}

/**
 * 确保凭据带有可用的设备身份：有钥匙就补全设备 id；没有钥匙才登记（幂等）。
 * 调用方负责把返回的凭据落盘。
 */
async function ensureDevice(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderCredential> {
  const rawKey = credential.extras[CROLI_DEVICE_KEY_EXTRA]
  if (rawKey !== undefined && rawKey.trim() !== '') {
    const device = await loadDeviceIdentity(rawKey)
    if (credential.extras[CROLI_DEVICE_ID_EXTRA] === device.deviceId) return credential
    return { ...credential, extras: { ...credential.extras, [CROLI_DEVICE_ID_EXTRA]: device.deviceId } }
  }
  const inflight = registerInflight.get(credential.uid)
  if (inflight !== undefined) return inflight
  const wrapped: Promise<ProviderCredential> = registerDevice(credential, signal).finally(() => {
    registerInflight.delete(credential.uid)
  })
  registerInflight.set(credential.uid, wrapped)
  return wrapped
}

// ─────────────────────────── Provider 方法实现 ───────────────────────────

function normalizeModelRow(row: unknown): ProviderModel | undefined {
  let id = ''
  const record: Record<string, unknown> = {}
  if (typeof row === 'string') {
    id = row.trim()
  } else if (isRecord(row)) {
    id = pickString(row, ['id', 'name', 'model', 'model_name'])
    Object.assign(record, row)
  }
  if (id === '') return undefined
  const contextWindow = Math.trunc(
    toFiniteNumber(record['context_window'] ?? record['context_length'] ?? record['contextWindow'] ?? record['max_context_length']) ?? 0,
  )
  const maxOutput = Math.trunc(
    toFiniteNumber(record['max_output_tokens'] ?? record['max_tokens'] ?? record['max_output'] ?? record['max_completion_tokens']) ?? 0,
  )
  const known = CROLI_KNOWN_MODELS.find((m) => m.id.toLowerCase() === id.toLowerCase())
  if (known !== undefined) {
    return {
      ...known,
      id,
      contextWindow: contextWindow > 0 ? contextWindow : known.contextWindow,
      maxOutput: maxOutput > 0 ? maxOutput : known.maxOutput,
    }
  }
  return { id, name: id, contextWindow, maxOutput, supportsImage: false, isFree: false }
}

/**
 * 列出模型目录。
 *
 * ⚠️ 以 relay 下发的 `models[]` 为准 —— 那是「这把对话 Key 能用来对话的模型」。
 * 签名 `GET /models` 只在 relay 没给模型时才作为目录来源：实测它还会列出
 * 图像生成模型（如 `bytedance-seed/seedream-5-5`），这些不能当成对话模型暴露给客户端。
 * 两处都没有时回落到参考实现的已知列表。
 */
export async function listModels(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderModel[]> {
  const relay = await fetchRelay(credential, signal)

  const relayModels = relay.models
    .map((row) => normalizeModelRow(row))
    .filter((model): model is ProviderModel => model !== undefined)
  if (relayModels.length > 0) return relayModels

  const signed = new Map<string, ProviderModel>()
  const rawKey = credential.extras[CROLI_DEVICE_KEY_EXTRA]
  if (rawKey !== undefined && rawKey.trim() !== '') {
    try {
      const device = await loadDeviceIdentity(rawKey)
      const url = new URL(`${relay.base}/models`)
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          authorization: `Bearer ${relay.apiKey}`,
          accept: 'application/json',
          'user-agent': CROLI_USER_AGENT,
          ...(await signedHeaders(device, relay.apiKey, 'GET', url.pathname, EMPTY_BYTES)),
        },
        signal: AbortSignal.any([signal, AbortSignal.timeout(CROLI_API_TIMEOUT_MS)]),
      })
      if (response.ok) {
        const json = parseJsonObject(await response.text().catch(() => ''))
        if (json !== undefined && Array.isArray(json['data'])) {
          for (const row of json['data'] as unknown[]) {
            const model = normalizeModelRow(row)
            if (model !== undefined) signed.set(model.id.toLowerCase(), model)
          }
        }
      }
    } catch {
      // 模型目录以 relay 为准；签名接口失败（或设备尚未登记）不该让目录整个失败。
      if (signal.aborted) {
        throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: '请求已被客户端取消' })
      }
    }
  }

  if (signed.size > 0) return [...signed.values()]
  return CROLI_KNOWN_MODELS.map((model) => ({ ...model }))
}

function sseFrame(payload: string): string {
  return `data: ${payload}\n\n`
}

/**
 * 上游对 `stream: true` 仍返回整包 JSON（非流式补全）时，转成 OpenAI 风格的 SSE 帧。
 * 网关的流式链路只认 SSE（非流式客户端也是由网关聚合 SSE 得到结果）。
 */
function completionJsonToOpenAiSse(payload: Record<string, unknown>, fallbackModel: string): Response {
  const id = typeof payload['id'] === 'string' && payload['id'] !== '' ? payload['id'] : `chatcmpl-${Date.now()}`
  const created = toFiniteNumber(payload['created']) ?? Math.floor(Date.now() / 1000)
  const model = typeof payload['model'] === 'string' && payload['model'] !== '' ? payload['model'] : fallbackModel
  const choices = Array.isArray(payload['choices']) ? (payload['choices'] as unknown[]) : []
  const first = isRecord(choices[0]) ? (choices[0] as Record<string, unknown>) : {}
  const message = isRecord(first['message']) ? (first['message'] as Record<string, unknown>) : {}
  const toolCalls = Array.isArray(message['tool_calls']) ? (message['tool_calls'] as unknown[]).length : 0
  const finishReason = typeof first['finish_reason'] === 'string' && first['finish_reason'] !== ''
    ? first['finish_reason']
    : toolCalls > 0
      ? 'tool_calls'
      : 'stop'

  const delta: Record<string, unknown> = { role: 'assistant' }
  if (typeof message['reasoning_content'] === 'string' && message['reasoning_content'] !== '') {
    delta['reasoning_content'] = message['reasoning_content']
  }
  if (typeof message['content'] === 'string') delta['content'] = message['content']
  if (toolCalls > 0) {
    delta['tool_calls'] = (message['tool_calls'] as unknown[]).map((call, index) => (
      isRecord(call) ? { index, ...call } : { index }
    ))
  }

  const frames = [
    sseFrame(JSON.stringify({
      id, object: 'chat.completion.chunk', created, model,
      choices: [{ index: 0, delta, finish_reason: null }],
    })),
    sseFrame(JSON.stringify({
      id, object: 'chat.completion.chunk', created, model,
      choices: [{ index: 0, delta: {}, finish_reason: finishReason }],
      ...(isRecord(payload['usage']) ? { usage: payload['usage'] } : {}),
    })),
    'data: [DONE]\n\n',
  ]
  return new Response(frames.join(''), {
    status: 200,
    headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-store' },
  })
}

/**
 * 发起流式对话，返回**上游原始 SSE 响应**。
 *
 * 上游请求体 = 客户端请求体透传，只把 `model` 换成裸名、强制 `stream: true`。
 * 网关可经 DO 代算「序列化 + SHA-256」（`preparedBody` / `preparedBodySha256`），
 * 未提供时在这里本地准备 —— 两处产出逐字节一致（见 `Provider.preparedBodyKind`）。
 */
export async function chat(credential: ProviderCredential, request: ChatRequest): Promise<Response> {
  const model = request.model.trim() !== '' ? request.model : CROLI_DEFAULT_MODEL
  const rawKey = credential.extras[CROLI_DEVICE_KEY_EXTRA]
  if (rawKey === undefined || rawKey.trim() === '') {
    // 没有（或未能登记）设备身份：抛鉴权类错误，由网关的续期链路触发设备登记后重放。
    const recent = registerFailures.get(credential.uid)
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      message: recent !== undefined && recent.until > Date.now()
        ? `Croli 设备未注册（forbidden）：${recent.error.message}`
        : CROLI_DEVICE_MISSING_MESSAGE,
    })
  }
  const device = await loadDeviceIdentity(rawKey)

  const bodyBytes = request.preparedBody ?? utf8.encode(JSON.stringify({ ...request.body, model, stream: true }))
  const bodySha256 = request.preparedBodySha256 ?? await sha256Hex(bodyBytes)

  const send = async (forceFreshKey: boolean): Promise<Response> => {
    const relay = await fetchRelay(credential, request.signal, forceFreshKey)
    const url = new URL(`${relay.base}/chat/completions`)
    return fetch(url.toString(), {
      method: 'POST',
      headers: {
        authorization: `Bearer ${relay.apiKey}`,
        'content-type': 'application/json',
        accept: 'text/event-stream',
        'user-agent': CROLI_USER_AGENT,
        ...(await signedHeaders(device, relay.apiKey, 'POST', url.pathname, bodyBytes)),
      },
      body: bodyBytes,
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(CROLI_CHAT_TIMEOUT_MS)]),
    })
  }

  let response: Response
  try {
    response = await send(false)
    if (response.status === 401 || response.status === 403) {
      // 对话 Key 可能已轮换：丢弃缓存里的 Key，重新换取后再试一次。
      if (response.body !== null) await response.body.cancel().catch(() => undefined)
      invalidateRelay(credential)
      response = await send(true)
    }
  } catch (error) {
    if (request.signal.aborted) throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: '请求已被客户端取消' })
    if (error instanceof ProviderError) throw error
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      retryable: true,
      message: `Croli 对话请求网络失败：${error instanceof Error ? error.message : String(error)}`,
    })
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      httpStatus: response.status,
      retryable: response.status === 429 || response.status === 402 || response.status >= 500,
      message: `Croli 对话失败（http=${response.status}）：${detailOf(text)}`,
    })
  }
  if (response.body === null) {
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      httpStatus: 502,
      retryable: true,
      message: 'Croli 上游返回 200 但响应体为空',
    })
  }

  const contentType = (response.headers.get('content-type') ?? '').toLowerCase()
  if (contentType.includes('text/html')) {
    const html = await response.text().catch(() => '')
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      httpStatus: 502,
      retryable: true,
      message: `Croli 返回 HTML 拦截页而非 SSE 流：${html.slice(0, 160)}`,
    })
  }
  if (contentType.includes('application/json')) {
    const text = await response.text().catch(() => '')
    const json = parseJsonObject(text)
    if (json === undefined) {
      throw new ProviderError({
        provider: CROLI_PROVIDER_ID,
        httpStatus: 502,
        retryable: true,
        message: `Croli 返回无法解析的 JSON：${text.slice(0, 180)}`,
      })
    }
    if (json['error'] !== undefined || json['success'] === false) {
      const detail = detailOf(text)
      const errorStatus = toFiniteNumber(isRecord(json['error']) ? (json['error'] as Record<string, unknown>)['status'] : undefined)
      const lower = text.toLowerCase()
      // 没有状态码的业务错误按文案归类：额度 / 积分类换号有用，按 402 报。
      const effectiveStatus = errorStatus !== undefined && errorStatus >= 400 && errorStatus <= 599
        ? errorStatus
        : /quota|credit|balance|insufficient|额度|积分/.test(lower)
          ? 402
          : /rate.?limit|too many/.test(lower)
            ? 429
            : 502
      throw new ProviderError({
        provider: CROLI_PROVIDER_ID,
        httpStatus: effectiveStatus,
        retryable: effectiveStatus === 429 || effectiveStatus === 402 || effectiveStatus >= 500,
        message: `Croli 对话返回业务错误：${detail}`,
      })
    }
    return completionJsonToOpenAiSse(json, model)
  }

  return new Response(response.body, {
    status: 200,
    headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-store' },
  })
}

/**
 * 查询积分余额（登录令牌）。可用总额 = 积分余额 + 试用期今日剩余免费额度。
 */
export async function balance(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderBalance> {
  const result = await requestJson(CROLI_BALANCE_URL, { method: 'GET', accessToken: credential.accessToken, signal })
  if (!result.ok) {
    const authHint = result.status === 401
      ? '；登录态已失效（unauthorized），请在 Croli 桌面端重新登录后重新导入凭据'
      : ''
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      httpStatus: result.status,
      retryable: result.status === 429 || result.status >= 500,
      message: `Croli 余额查询失败（HTTP ${result.status}）${authHint}：${detailOf(result.text)}`,
    })
  }
  const json = result.json ?? {}
  const credits = Math.max(0, toFiniteNumber(json['balance']) ?? 0)
  const trial = isRecord(json['trial']) && json['trial']['active'] === true ? json['trial'] : undefined
  const remaining = trial !== undefined ? Math.max(0, toFiniteNumber(trial['remainingCredits']) ?? 0) : 0
  const trialExpiry = trial !== undefined ? toEpochMs(trial['nextResetAt']) || toEpochMs(trial['endsAt']) : 0

  const packages: ProviderBalance['packages'] = [{ name: '积分余额', amount: credits, expiry: 0 }]
  if (trial !== undefined) packages.push({ name: '今日免费额度', amount: remaining, expiry: trialExpiry })
  return {
    total: credits + remaining,
    expiring: remaining,
    earliestExpiry: remaining > 0 ? trialExpiry : 0,
    packages,
  }
}

// ─────────────────────────── 每日签到 ───────────────────────────

const CHECKIN_DONE = new Set(['claimed', 'completed', 'complete', 'done', 'received'])
const CHECKIN_INACTIVE = new Set(['inactive', 'ended', 'expired', 'disabled', 'paused'])
const CHECKIN_INELIGIBLE = new Set(['ineligible', 'not_eligible', 'not-eligible', 'blocked'])
const CHECKIN_CAPTCHA = new Set(['captcha', 'challenge', 'verification_required', 'verification-required'])

function statusOf(value: unknown): string {
  return String(value ?? '').trim().toLowerCase()
}

/** 签到状态：`done` / `inactive` / `ineligible` / `captcha` / `ready`。 */
export type CheckinState = 'done' | 'inactive' | 'ineligible' | 'captcha' | 'ready'

export function checkinDone(task: Record<string, unknown> | undefined): boolean {
  if (task === undefined) return false
  if (CHECKIN_DONE.has(statusOf(task['status']))) return true
  return Array.isArray(task['milestones']) && (task['milestones'] as unknown[]).some(
    (milestone) => isRecord(milestone) && CHECKIN_DONE.has(statusOf(milestone['status'])),
  )
}

export function checkinState(task: Record<string, unknown> | undefined, program?: Record<string, unknown>): CheckinState {
  if (task === undefined) return 'inactive'
  if (checkinDone(task)) return 'done'
  if (CHECKIN_INACTIVE.has(statusOf(program?.['status']))) return 'inactive'
  const status = statusOf(task['status'])
  if (CHECKIN_CAPTCHA.has(status)) return 'captcha'
  if (CHECKIN_INELIGIBLE.has(status)) return 'ineligible'
  if (CHECKIN_INACTIVE.has(status)) return 'inactive'
  return 'ready'
}

/** 从 `ops/home` 里找出每日签到任务（`key === "daily-checkin"`）。 */
export function findCheckinTask(home: unknown): { task: Record<string, unknown>; program: Record<string, unknown> } | undefined {
  const data = isRecord(home) && isRecord(home['data']) ? home['data'] : home
  if (!isRecord(data) || data['enabled'] === false) return undefined
  for (const program of Array.isArray(data['programs']) ? (data['programs'] as unknown[]) : []) {
    if (!isRecord(program)) continue
    for (const task of Array.isArray(program['tasks']) ? (program['tasks'] as unknown[]) : []) {
      if (isRecord(task) && String(task['key'] ?? '').trim() === 'daily-checkin') {
        return { task, program }
      }
    }
  }
  return undefined
}

/** 每日签到：状态机与参考实现一致（已签 / 未开放 / 不可参加 / 需验证码 / 可签到）。 */
export async function checkin(credential: ProviderCredential, signal: AbortSignal): Promise<CheckinResult> {
  const home = await requestJson(CROLI_OPS_HOME_URL, { method: 'GET', accessToken: credential.accessToken, signal })
  if (!home.ok) {
    const authHint = home.status === 401 ? '；登录态已失效（unauthorized），请重新导入凭据' : ''
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      httpStatus: home.status,
      message: `Croli 签到首页查询失败（HTTP ${home.status}）${authHint}：${detailOf(home.text)}`,
    })
  }
  const found = findCheckinTask(home.json)
  // 以上游的 requiresManual 标记所有未能代签的状态，防止任务中心或定时任务误记已签。
  if (found === undefined) return { alreadyDone: false, requiresManual: true, gained: 0, detail: 'Croli 当前没有每日签到活动' }

  const state = checkinState(found.task, found.program)
  if (state === 'done') return { alreadyDone: true, gained: 0, detail: '今日已签到' }
  if (state === 'ineligible') return { alreadyDone: false, requiresManual: true, gained: 0, detail: '这个账号不能参加 Croli 每日签到' }
  if (state === 'captcha') return { alreadyDone: false, requiresManual: true, gained: 0, detail: 'Croli 要求完成验证码，请在 Croli 客户端里手动签到' }
  if (state === 'inactive') return { alreadyDone: false, requiresManual: true, gained: 0, detail: 'Croli 每日签到活动当前未开放' }

  const taskId = found.task['id']
  if (taskId === undefined || taskId === null || String(taskId).trim() === '') {
    throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: 'Croli 每日签到任务缺少 taskId' })
  }

  let submitted: UpstreamJson
  try {
    submitted = await requestJson(CROLI_OPS_CHECKIN_URL, {
      method: 'POST',
      accessToken: credential.accessToken,
      body: { taskId },
      signal,
    })
  } catch (error) {
    if (error instanceof ProviderError && error.httpStatus === 409) {
      return { alreadyDone: true, gained: 0, detail: '今日已签到' }
    }
    throw error
  }
  if (!submitted.ok) {
    // 409 = 已签过（并发 / 幂等命中）：回读任务状态确认，不把「已签到」报成失败。
    if (submitted.status === 409) {
      const after = await requestJson(CROLI_OPS_HOME_URL, { method: 'GET', accessToken: credential.accessToken, signal }).catch(() => undefined)
      const afterTask = after !== undefined && after.ok ? findCheckinTask(after.json) : undefined
      if (afterTask !== undefined && checkinDone(afterTask.task)) {
        return { alreadyDone: true, gained: 0, detail: '今日已签到' }
      }
    }
    const authHint = submitted.status === 401 ? '；登录态已失效（unauthorized），请重新导入凭据' : ''
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      httpStatus: submitted.status,
      message: `Croli 签到失败（HTTP ${submitted.status}）${authHint}：${detailOf(submitted.text)}`,
    })
  }

  const submittedRoot = submitted.json
  const nested = submittedRoot !== undefined ? submittedRoot['data'] : undefined
  const payload: Record<string, unknown> = isRecord(nested)
    ? nested
    : submittedRoot ?? {}
  const already = payload['alreadyCheckedIn'] === true
  const awarded = Math.max(0, toFiniteNumber(payload['creditsAwarded'] ?? payload['credits_awarded']) ?? 0)
  if (already) return { alreadyDone: true, gained: 0, detail: '今日已签到' }
  if (awarded > 0) return { alreadyDone: false, gained: awarded, detail: `签到成功，+${awarded} 积分` }

  const after = await requestJson(CROLI_OPS_HOME_URL, { method: 'GET', accessToken: credential.accessToken, signal }).catch(() => undefined)
  const afterTask = after !== undefined && after.ok ? findCheckinTask(after.json) : undefined
  if (afterTask !== undefined && checkinDone(afterTask.task)) {
    return { alreadyDone: false, gained: 0, detail: '签到成功' }
  }
  throw new ProviderError({
    provider: CROLI_PROVIDER_ID,
    retryable: true,
    message: 'Croli 签到接口返回成功，但任务状态未变为已签到；稍后会再试',
  })
}

// ─────────────────────────── 登录令牌续期 ───────────────────────────

const rotationInflight = new Map<string, Promise<ProviderCredential>>()

function jwtClientId(credential: ProviderCredential): string {
  const payload = decodeJwtPayload(credential.accessToken)
  for (const value of [payload?.['client_id'], payload?.['azp']]) {
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  }
  return CROLI_CLERK_CLIENT_ID
}

/** 用 refresh token 换新的登录令牌。Clerk 的 refresh token 是一次性的：新值必须返回并落盘。 */
async function exchangeRefreshToken(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderCredential> {
  let response: Response
  try {
    response = await fetch(CROLI_TOKEN_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/x-www-form-urlencoded',
        'user-agent': CROLI_USER_AGENT,
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: jwtClientId(credential),
        refresh_token: credential.refreshToken,
      }).toString(),
      signal: AbortSignal.any([signal, AbortSignal.timeout(CROLI_API_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (signal.aborted) throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: '请求已被客户端取消' })
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      retryable: true,
      message: `Croli 登录续期网络异常：${error instanceof Error ? error.message : String(error)}`,
    })
  }

  const text = await response.text().catch(() => '')
  const json = parseJsonObject(text)
  if (!response.ok) {
    const code = typeof json?.['error'] === 'string' ? json['error'] : `HTTP ${response.status}`
    const hint = code === 'invalid_grant'
      ? 'refresh token 已被使用或失效。Croli 桌面端与本服务共用同一条登录会话：请在 Croli 桌面端重新登录，然后重新导入凭据（设备钥匙会保留）。'
      : '请在 Croli 桌面端重新登录后重新导入凭据。'
    throw new ProviderError({
      provider: CROLI_PROVIDER_ID,
      httpStatus: response.status,
      message: `Croli 登录续期被拒（${code}）：${detailOf(text)}。${hint}`,
    })
  }
  const accessToken = typeof json?.['access_token'] === 'string' ? json['access_token'] : ''
  const expiresIn = toFiniteNumber(json?.['expires_in']) ?? 0
  if (accessToken === '' || expiresIn <= 0) {
    throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: 'Croli 登录续期响应缺少 access_token 或 expires_in' })
  }
  const newSub = typeof json?.['sub'] === 'string' ? (json['sub'] as string) : (decodeJwtPayload(accessToken)?.['sub'] ?? '')
  if (typeof newSub === 'string' && newSub !== '' && newSub !== credential.uid) {
    throw new ProviderError({ provider: CROLI_PROVIDER_ID, message: 'Croli 续期返回了其他账号的登录态，已拒绝覆盖原凭据' })
  }
  const refreshToken = typeof json?.['refresh_token'] === 'string' && json['refresh_token'] !== ''
    ? (json['refresh_token'] as string)
    : credential.refreshToken
  return { ...credential, accessToken, refreshToken, expiresAt: Date.now() + expiresIn * 1000 }
}

async function rotateAccessToken(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderCredential> {
  const inflight = rotationInflight.get(credential.uid)
  if (inflight !== undefined) return inflight
  const wrapped: Promise<ProviderCredential> = exchangeRefreshToken(credential, signal).finally(() => {
    rotationInflight.delete(credential.uid)
  })
  rotationInflight.set(credential.uid, wrapped)
  return wrapped
}

/**
 * 续期凭据（由网关在鉴权类失败时、或由定时任务在令牌临期时调用），返回**完整凭据**。
 *
 * 1. 登录令牌只在**临期（不足 1 小时）或已过期**时才轮换：Clerk 的 refresh token 是一次性的，
 *    每轮换一次都会让共用这条会话的桌面端掉登录一次 —— 能不换就不换。
 * 2. 随后确保设备身份可用（没有钥匙才登记；幂等）。
 *    登记失败**不吞掉已轮换的令牌**：令牌必须返回给调用方落盘，否则一次性的 refresh token 会丢失。
 */
export async function refresh(credential: ProviderCredential, signal: AbortSignal): Promise<ProviderCredential> {
  let out = credential
  const expiring = out.expiresAt > 0 && out.expiresAt - Date.now() <= CROLI_REFRESH_LEAD_MS
  if (out.refreshToken !== '' && expiring) {
    out = await rotateAccessToken(out, signal)
  }
  try {
    out = await ensureDevice(out, signal)
  } catch (error) {
    console.warn(
      `[croli] 设备登记未完成（uid=${out.uid.slice(-6)}）：`,
      error instanceof Error ? error.message : String(error),
    )
  }
  return out
}

/**
 * 是否值得换号：限流 / 额度用尽值得；请求本身非法不值得。
 *
 * 其余情况与网关的通用判据对齐：服务端错误、鉴权失败（该账号的登录态已废）换号有用；
 * 传输层失败**不换号**（Croli 各账号走同一批上游主机，换号无益，只会在出口抖动时放大请求）。
 */
export function shouldRotate(status: number, bodyText: string): boolean {
  if (status === 429 || status === 402) return true
  if (status === 400 || status === 404) return false
  const lower = bodyText.toLowerCase()
  if (/insufficient|quota|credit|balance|rate.?limit|额度|积分/.test(lower)) return true
  return status >= 500 || status === 401 || status === 403
}

// ─────────────────────────── Provider 实例导出 ───────────────────────────

export const croliProvider: Provider = {
  id: CROLI_PROVIDER_ID,
  name: CROLI_PROVIDER_NAME,
  capabilities: {
    // 与 /admin/providers/login/start 的能力校验一致。
    login: true,
    listModels: true,
    chat: true,
    balance: true,
    checkin: true,
  },
  preparedBodyKind: 'passthrough',
  preserveExtrasOnReimport: [CROLI_DEVICE_KEY_EXTRA, CROLI_DEVICE_ID_EXTRA],
  primeOnImport: true,
  matchesShape: looksLikeCroliCredential,
  parseCredential,
  listModels,
  chat,
  balance,
  checkin,
  refresh,
  shouldRotate,
}
