/**
 * Croli 供应商单测。
 *
 * 覆盖：
 * 1. 纯 Web 标准验证（0 node: 内部模块违规引入，无 Buffer 违规使用）；
 * 2. 供应商注册与能力声明（登录不可在 Workers 完成、只支持导入凭据）；
 * 3. matchesShape 判别边界（字段名通用，只认 Croli 自己签发的 JWT）；
 * 4. 凭据解析（桌面端 auth.json 形态、过期时刻换算、设备钥匙的两种形态）；
 * 5. 签名编码（raw → DER、P-256 标量乘与 WebCrypto 一致、确定性设备钥匙）；
 * 6. Chat（请求体透传、DO 代算与本地兜底逐字节一致、签名头可被公钥验证、Key 轮换重试）；
 * 7. Refresh（设备登记、令牌轮换、登记失败不吞掉已轮换的令牌）；
 * 7b. 导入即预备（primeOnImport：未声明不做、登记后落盘、抛错不算导入失败）；
 * 8. Balance / Checkin / shouldRotate。
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  croliProvider,
  CROLI_PROVIDER_ID,
  CROLI_CLERK_ISSUER,
  CROLI_CLERK_CLIENT_ID,
  CROLI_DEVICE_KEY_EXTRA,
  CROLI_DEVICE_ID_EXTRA,
  CROLI_KNOWN_MODELS,
  bytesToBase64,
  bytesToBase64Url,
  base64ToBytes,
  sha256Hex,
  signWithDeviceJwk,
  rawSignatureToDer,
  p256ScalarMultBase,
  deriveDeviceJwk,
  looksLikeCroliCredential,
  parseCredential,
  listModels,
  chat,
  balance,
  checkin,
  checkinState,
  findCheckinTask,
  refresh,
  shouldRotate,
  type DeviceJwk,
} from '../src/providers/croli.js'
import {
  PROVIDERS,
  DEFAULT_PROVIDER,
  findProvider,
  parseCredentialAnywhere,
  getBuiltinModels,
} from '../src/providers/index.js'
import { ProviderError, type Provider, type ProviderCredential } from '../src/providers/types.js'
import { AccountPoolDO } from '../src/pool/AccountPoolDO.js'
import { parseAuthPayload, primeImportedCredential } from '../src/upstream/import.js'

// ─────────────────────────── 测试工具 ───────────────────────────

const utf8 = new TextEncoder()
const CSK = 'csk_test_0123456789abcdef0123456789'
const GATEWAY = 'https://ds.croli.net/v1'
const HOME_URL = 'https://ds.croli.net/credits/v1/ops/home'
const CHECKIN_URL = 'https://ds.croli.net/credits/v1/ops/checkin'

function base64UrlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')
}

function toBigInt(bytes: Uint8Array): bigint {
  return bytes.reduce((acc, byte) => (acc << 8n) | BigInt(byte), 0n)
}

/** 造一枚结构与 Clerk 签发物一致的 JWT（未签名 —— 适配器只读载荷，不验签）。 */
function makeJwt(payload: Record<string, unknown>, party: { iss?: string; azp?: string } = {}): string {
  const header = base64UrlJson({ alg: 'RS256', kid: 'ins_test', typ: 'JWT' })
  const body = base64UrlJson({
    azp: party.azp ?? CROLI_CLERK_CLIENT_ID,
    client_id: party.azp ?? CROLI_CLERK_CLIENT_ID,
    iat: 1_700_000_000,
    nbf: 1_700_000_000,
    jti: 'jti_test',
    scope: 'openid profile email',
    ...payload,
    iss: party.iss ?? CROLI_CLERK_ISSUER,
  })
  return `${header}.${body}.c2lnbmF0dXJl`
}

/** 别的 Clerk 实例签发的 JWT（签发方与 OAuth 客户端都不同）。 */
function foreignJwt(sub: string): string {
  return makeJwt({ sub, exp: 1_900_000_000 }, { iss: 'https://clerk.foreign.example', azp: 'client_foreign' })
}

function authJson(uid: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    access_token: makeJwt({ sub: uid, exp: 1_900_000_000 }),
    refresh_token: `rt-${uid}`,
    expires_at: 1_900_000_000,
    ...overrides,
  }
}

interface CapturedCall {
  url: string
  pathname: string
  method: string
  headers: Record<string, string>
  body: Uint8Array
  bodyText: string
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function sseResponse(frames: string): Response {
  return new Response(frames, { status: 200, headers: { 'content-type': 'text/event-stream; charset=utf-8' } })
}

/** 替换全局 fetch：记录每次调用，交给 handler 应答。 */
function mockFetch(handler: (call: CapturedCall) => Response | Promise<Response>): {
  calls: CapturedCall[]
  restore: () => void
} {
  const original = globalThis.fetch
  const calls: CapturedCall[] = []
  globalThis.fetch = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const url = new URL(raw)
    const headers = Object.fromEntries(
      init.headers instanceof Headers
        ? init.headers.entries()
        : Object.entries((init.headers as Record<string, string> | undefined) ?? {}),
    )
    const body = typeof init.body === 'string'
      ? utf8.encode(init.body)
      : init.body instanceof Uint8Array
        ? init.body
        : utf8.encode('')
    const call: CapturedCall = {
      url: url.toString(),
      pathname: url.pathname,
      method: init.method ?? 'GET',
      headers,
      body,
      bodyText: new TextDecoder().decode(body),
    }
    calls.push(call)
    return handler(call)
  }) as unknown as typeof fetch
  return { calls, restore: () => { globalThis.fetch = original } }
}

function withDeviceKey(jwk: DeviceJwk, uid: string): ProviderCredential {
  return {
    provider: CROLI_PROVIDER_ID,
    uid,
    accessToken: `at-${uid}`,
    refreshToken: `rt-${uid}`,
    expiresAt: 0,
    nickname: 'Croli 测试',
    extras: { [CROLI_DEVICE_KEY_EXTRA]: JSON.stringify(jwk) },
  }
}

function devicePoint(jwk: DeviceJwk): Uint8Array {
  const point = new Uint8Array(65)
  point[0] = 0x04
  point.set(base64ToBytes(jwk.x), 1)
  point.set(base64ToBytes(jwk.y), 33)
  return point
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
 * 用设备公钥验证 base64url(DER) 签名。
 *
 * 上游只认 DER（参考实现两处签名都是 `dsaEncoding: "der"`）；
 * 而 Node / 浏览器的 WebCrypto 只认 raw r‖s ⇒ 这里先把 DER 拆回 (r, s) 再验，
 * 顺带核对 DER 结构。
 */
async function verifyWithDevicePublic(jwk: DeviceJwk, canonical: string, signature: string): Promise<boolean> {
  const { r, s } = derToBigInts(base64ToBytes(signature))
  const raw = new Uint8Array(64)
  raw.set(bigIntToBytes(r, 32), 0)
  raw.set(bigIntToBytes(s, 32), 32)
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify'],
  )
  return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, raw, utf8.encode(canonical))
}

/** 从 DER 签名里读回 (r, s)，用于核对编码。 */
function derToBigInts(der: Uint8Array): { r: bigint; s: bigint } {
  assert.equal(der[0], 0x30, '应为 SEQUENCE')
  let offset = 2
  const readInteger = (): bigint => {
    assert.equal(der[offset], 0x02, '应为 INTEGER')
    const length = der[offset + 1] ?? 0
    const value = toBigInt(der.slice(offset + 2, offset + 2 + length))
    offset += 2 + length
    return value
  }
  const r = readInteger()
  const s = readInteger()
  assert.equal(offset, der.length, 'DER 不应有多余字节')
  return { r, s }
}

async function rejects(fn: () => Promise<unknown>, pattern: RegExp): Promise<ProviderError> {
  try {
    await fn()
  } catch (error) {
    assert.ok(error instanceof ProviderError, `应抛 ProviderError，实际：${String(error)}`)
    assert.match(error.message, pattern)
    assert.equal(error.provider, CROLI_PROVIDER_ID)
    return error
  }
  throw new Error('期望抛错，但没有抛')
}

/** 复算签名串（与适配器 `signedHeaders` 同一个拼法）。 */
async function canonicalOf(call: CapturedCall | undefined, body: Uint8Array): Promise<string> {
  return [
    call?.method ?? '',
    new URL(call?.url ?? GATEWAY).pathname,
    call?.headers['x-croli-timestamp'] ?? '',
    call?.headers['x-croli-nonce'] ?? '',
    await sha256Hex(body),
    await sha256Hex(utf8.encode(CSK)),
  ].join('\n')
}

/** relay/search 的默认应答：下发一把对话 Key。 */
function relayResponse(): Response {
  return jsonResponse({ resources: [{ sk: CSK, url: GATEWAY, models: ['DeepSeek-V4.1-Flash'] }] })
}

// ─────────────────────────── 1. 纪律 ───────────────────────────

test('⚠️ 零 node: 导入、不使用 Buffer（Workers 只能跑纯 Web 标准）', () => {
  const src = readFileSync('src/providers/croli.ts', 'utf8')
  for (const line of src.split('\n')) {
    if (!/^\s*import\b/.test(line)) continue
    assert.ok(!line.includes('node:'), `croli.ts 不得 import node: 模块：${line}`)
  }
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/\/\/.*$/, ''))
    .join('\n')
  assert.ok(!/\bBuffer\b/.test(code), 'croli.ts 不得使用 Node 的 Buffer（注释除外）')
  // 签名必须是 DER：上游不认 WebCrypto 的 raw r‖s。
  assert.match(code, /rawSignatureToDer\(/, '签名后必须转 DER')
})

// ─────────────────────────── 2. 注册与能力 ───────────────────────────

test('croliProvider：已注册、不挤动默认供应商、能力如实声明', () => {
  const found = findProvider(CROLI_PROVIDER_ID)
  assert.notEqual(found, undefined)
  assert.equal(found, croliProvider)
  assert.equal(croliProvider.name, 'Croli')
  assert.equal(PROVIDERS[0]?.id, 'buddy', '默认供应商必须仍是 buddy')
  assert.equal(DEFAULT_PROVIDER, 'buddy')
  assert.deepEqual(PROVIDERS.slice(-3).map((p) => p.id), ['modelscope', 'doubaowork', 'meoo'], '保留上游新增豆包工作后的顺序')

  const caps = croliProvider.capabilities
  assert.equal(caps.login, true, '已实现网页回调，登录入口不能被能力校验拦截')
  assert.equal(caps.loginBlockedReason, undefined)
  assert.equal(caps.listModels, true)
  assert.equal(caps.chat, true)
  assert.equal(caps.balance, true)
  assert.equal(caps.checkin, true)

  // 透传型适配器：Croli（设备钥匙登记）与 openai-compatible（自定义端点原样透传）
  for (const provider of PROVIDERS) {
    if (provider.id === CROLI_PROVIDER_ID || provider.id === 'openai-compatible') {
      assert.equal(provider.preparedBodyKind, 'passthrough')
    } else {
      assert.equal(provider.preparedBodyKind, undefined, `${provider.id} 不应声明 preparedBodyKind`)
    }
  }
  // 重新导入时必须保留设备钥匙（否则每次重导入都多占一个设备名额）
  assert.deepEqual([...(croliProvider.preserveExtrasOnReimport ?? [])], [CROLI_DEVICE_KEY_EXTRA, CROLI_DEVICE_ID_EXTRA])
  // 导入即完成设备登记：别让椭圆曲线运算去挤第一次大请求的 10ms CPU 预算
  for (const provider of PROVIDERS) {
    if (provider.id === CROLI_PROVIDER_ID) assert.equal(provider.primeOnImport, true)
    else assert.equal(provider.primeOnImport, undefined, `${provider.id} 不应声明 primeOnImport`)
  }
})

test('内置模型目录包含 croli/* 前缀模型', () => {
  const builtin = getBuiltinModels().filter((m) => m.id.startsWith(`${CROLI_PROVIDER_ID}/`))
  assert.equal(builtin.length, CROLI_KNOWN_MODELS.length)
  for (const model of CROLI_KNOWN_MODELS) {
    const hit = builtin.find((m) => m.id === `${CROLI_PROVIDER_ID}/${model.id}`)
    assert.notEqual(hit, undefined, `缺少内置模型 ${model.id}`)
    assert.equal(hit?.provider, CROLI_PROVIDER_ID)
    assert.equal(hit?.providerName, 'Croli')
  }
})

// ─────────────────────────── 3. 判别边界 ───────────────────────────

test('matchesShape：字段名通用，只认 Croli 自己签发的 JWT', () => {
  const generic = { access_token: 'opaque-token-0123456789', refresh_token: 'r', expires_at: 1 }
  assert.equal(looksLikeCroliCredential(generic), false, '不能仅凭 access_token / refresh_token 字段名认领')

  assert.equal(
    looksLikeCroliCredential({ ...generic, access_token: foreignJwt('user_other') }),
    false,
    '别家 Clerk 实例签发的 JWT 不认',
  )
  assert.equal(looksLikeCroliCredential(authJson('user_1')), true, 'iss = clerk.croli.net')

  // 缺 iss 时回落到 client_id / azp 判别
  const noIss = makeJwt({ sub: 'user_1' }, { iss: 'https://other.example' })
  assert.equal(looksLikeCroliCredential({ accessToken: noIss }), true)
  assert.equal(looksLikeCroliCredential({ provider: 'croli', access_token: 'x' }), true, '显式声明 croli')
  assert.equal(looksLikeCroliCredential({ croliDeviceKey: '{"kty":"EC"}' }), true, '带 croli 专属字段')
  assert.equal(looksLikeCroliCredential({ access_token: 'not-a-jwt' }), false)
  assert.equal(looksLikeCroliCredential({}), false)
})

test('parseCredentialAnywhere：不声明供应商也能自动认出 Croli 凭据，且不抢别家', () => {
  const found = parseCredentialAnywhere(authJson('user_auto'))
  assert.equal(found.provider.id, CROLI_PROVIDER_ID)
  assert.equal(found.credential.uid, 'user_auto')

  const declared = parseCredentialAnywhere(authJson('user_declared'), CROLI_PROVIDER_ID)
  assert.equal(declared.credential.uid, 'user_declared')

  // 别家签发的同名结构不得被 Croli 收下（否则后面按通用字段名判别的供应商没机会解析）
  const foreign = { ...authJson('user_x'), access_token: foreignJwt('user_x') }
  let claimedBy = '(被所有供应商拒绝)'
  try {
    claimedBy = parseCredentialAnywhere(foreign).provider.id
  } catch {
    // 没有任何供应商认领也可以接受 —— 关键是 Croli 不能认领
  }
  assert.notEqual(claimedBy, CROLI_PROVIDER_ID)
})

// ─────────────────────────── 4. 凭据解析 ───────────────────────────

test('parseCredential：桌面端 auth.json 形态（秒 → 毫秒，uid 取 JWT 的 sub）', () => {
  const raw = authJson('user_abc123', { expires_at: 1_800_000_000 })
  const credential = parseCredential(JSON.stringify(raw))
  assert.equal(credential.provider, CROLI_PROVIDER_ID)
  assert.equal(credential.uid, 'user_abc123')
  assert.equal(credential.accessToken, raw['access_token'])
  assert.equal(credential.refreshToken, 'rt-user_abc123')
  // 过期时刻以 JWT 的 exp 为准（1_900_000_000），而不是文件里的 expires_at
  assert.equal(credential.expiresAt, 1_900_000_000 * 1000)
  assert.equal(credential.nickname, 'Croli · abc123', '缺昵称时用 sub 末 6 位')
  assert.deepEqual(credential.extras, {}, 'auth.json 里没有设备钥匙，导入后再登记')

  const camel = parseCredential({
    auth: { accessToken: makeJwt({ sub: 'user_camel' }), refreshToken: 'rt-camel', expiresAt: 1_800_000_000_000 },
  })
  assert.equal(camel.uid, 'user_camel')
  // JWT 没有 exp 时回退到文件里的过期时刻（已是毫秒，不能再 ×1000）
  assert.equal(camel.expiresAt, 1_800_000_000_000)
})

test('parseCredential：拒绝无法使用的凭据，并说明原因', async () => {
  await rejects(() => Promise.resolve(parseCredential('csk_abcdefghijklmnop')), /auth\.json[\s\S]*不支持直接粘贴 csk_/)

  const foreign = { ...authJson('user_x'), access_token: foreignJwt('user_x') }
  await rejects(() => Promise.resolve(parseCredential(foreign)), /clerk\.croli\.net/)

  await rejects(() => Promise.resolve(parseCredential({ refresh_token: 'r', expires_at: 1 })), /缺少 access_token/)

  // 没有 sub 的 JWT 根本不算 Croli 的登录令牌（判别式要求 sub 非空），谈不上取账号标识
  await rejects(
    () => Promise.resolve(parseCredential({ access_token: makeJwt({}), refresh_token: 'r' })),
    /不是 Croli 的登录令牌/,
  )
})

test('parseCredential：设备钥匙支持 JWK 与 PKCS#8 两种形态，坏钥匙直接拒绝', async () => {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey) as DeviceJwk
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey)

  const fromJwk = parseCredential(authJson('user_jwk', { croliDeviceKey: JSON.stringify(jwk), croliDeviceId: 'dev-1' }))
  assert.equal(fromJwk.extras[CROLI_DEVICE_KEY_EXTRA], JSON.stringify(jwk))
  assert.equal(fromJwk.extras[CROLI_DEVICE_ID_EXTRA], 'dev-1')

  const pem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(pkcs8).toString('base64')}\n-----END PRIVATE KEY-----`
  const fromPem = parseCredential(authJson('user_pem', { deviceKey: pem }))
  assert.equal(fromPem.extras[CROLI_DEVICE_KEY_EXTRA], pem)

  // 只有设备 id、没有钥匙：id 不单独保留（签名要靠钥匙）
  const idOnly = parseCredential(authJson('user_idonly', { deviceId: 'dev-orphan' }))
  assert.equal(idOnly.extras[CROLI_DEVICE_ID_EXTRA], undefined)

  await rejects(
    () => Promise.resolve(parseCredential(authJson('user_bad', {
      croliDeviceKey: Buffer.from('hello world, this is not a key').toString('base64'),
    }))),
    /设备钥匙无效[\s\S]*PKCS#8/,
  )
  await rejects(
    () => Promise.resolve(parseCredential(authJson('user_bad1', { croliDeviceKey: 'not!a!base64!key' }))),
    /设备钥匙无效[\s\S]*base64/,
  )
  await rejects(
    () => Promise.resolve(parseCredential(authJson('user_bad2', { croliDeviceKey: '{"kty":"RSA"}' }))),
    /设备钥匙无效[\s\S]*P-256/,
  )
})

// ─────────────────────────── 5. 签名编码 ───────────────────────────

test('rawSignatureToDer：整数去多余前导零、最高位为 1 时补 0x00', () => {
  const raw = new Uint8Array(64)
  raw[31] = 0x01 // r = 1
  raw[63] = 0xff // s = 0xff（最高位为 1）
  const der = rawSignatureToDer(raw)
  // SEQUENCE { INTEGER 1, INTEGER 0x00FF } —— 内容 3 + 4 = 7 字节
  assert.deepEqual([...der], [0x30, 0x07, 0x02, 0x01, 0x01, 0x02, 0x02, 0x00, 0xff])

  assert.deepEqual(
    [...rawSignatureToDer(new Uint8Array(64))],
    [0x30, 0x06, 0x02, 0x01, 0x00, 0x02, 0x01, 0x00],
    '全零签名：两个整数各保留一个 0x00',
  )

  assert.throws(() => rawSignatureToDer(new Uint8Array(63)), /64/)
})

test('rawSignatureToDer：真实签名转 DER 后能原样读回，且可通过 WebCrypto 验签', async () => {
  const jwk = await deriveDeviceJwk('user_der', 'rt-der')
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8.encode('payload')))
  const der = rawSignatureToDer(raw)
  const { r, s } = derToBigInts(der)
  assert.equal(r, toBigInt(raw.slice(0, 32)))
  assert.equal(s, toBigInt(raw.slice(32, 64)))
  assert.ok(await verifyWithDevicePublic(jwk, 'payload', bytesToBase64Url(der)))
})

test('p256ScalarMultBase：与 WebCrypto 生成的密钥对公钥完全一致', async () => {
  for (let round = 0; round < 3; round += 1) {
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
    const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey) as DeviceJwk
    const point = p256ScalarMultBase(toBigInt(base64ToBytes(jwk.d)))
    assert.equal(point.x, toBigInt(base64ToBytes(jwk.x)), `第 ${round} 轮 x 不一致`)
    assert.equal(point.y, toBigInt(base64ToBytes(jwk.y)), `第 ${round} 轮 y 不一致`)
  }
})

test('deriveDeviceJwk：确定性（同一账号同一把钥匙），且派生出的签名可被公钥验证', async () => {
  const a = await deriveDeviceJwk('user_dev', 'rt-dev')
  const b = await deriveDeviceJwk('user_dev', 'rt-dev')
  assert.deepEqual(b, a, '多个 Worker 实例必须推导出同一台设备，重复登记才幂等')
  assert.notDeepEqual(await deriveDeviceJwk('user_dev2', 'rt-dev'), a, '不同账号不能共用设备钥匙')
  assert.notDeepEqual(await deriveDeviceJwk('user_dev', 'rt-other'), a)
  assert.equal(base64ToBytes(a.d).length, 32)

  // 没有 refresh token 时退回随机钥匙（两次不同），仍然可签名
  const randomA = await deriveDeviceJwk('user_random', '')
  const randomB = await deriveDeviceJwk('user_random', '')
  assert.notEqual(randomA.d, randomB.d)

  const message = 'croli-device-register\nchallenge\nmachine-hash'
  const signature = await signWithDeviceJwk(a, message)
  assert.ok(await verifyWithDevicePublic(a, message, signature), '登记用的签名应可由派生出的公钥验证')
  assert.ok(
    await verifyWithDevicePublic(randomA, message, await signWithDeviceJwk(randomA, message)),
    '随机钥匙同样可验证',
  )
})

test('编码工具：base64url 与十六进制摘要符合标准', async () => {
  const bytes = new Uint8Array([0x00, 0xff, 0x10, 0x01])
  assert.equal(bytesToBase64(bytes), Buffer.from(bytes).toString('base64'))
  assert.equal(bytesToBase64Url(bytes), Buffer.from(bytes).toString('base64url'))
  assert.deepEqual([...base64ToBytes(bytesToBase64Url(bytes))], [...bytes])
  assert.equal(await sha256Hex(utf8.encode('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})

// ─────────────────────────── 6. Chat ───────────────────────────

test('chat：请求体透传（只改 model、强制 stream），签名头可被设备公钥验证', async () => {
  const jwk = await deriveDeviceJwk('user_chat_sign', 'rt-chat-sign')
  const credential = withDeviceKey(jwk, 'user_chat_sign')
  const mock = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') return relayResponse()
    if (call.pathname === '/v1/chat/completions') {
      return sseResponse('data: {"choices":[{"index":0,"delta":{"content":"你好"}}]}\n\ndata: [DONE]\n\n')
    }
    return new Response(`unexpected ${call.pathname}`, { status: 404 })
  })
  try {
    const body = { model: 'croli/DeepSeek-V4.1-Flash', messages: [{ role: 'user', content: 'hi' }], temperature: 0.3 }
    const response = await chat(credential, { model: 'DeepSeek-V4.1-Flash', body, signal: AbortSignal.timeout(5000) })
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type') ?? '', /text\/event-stream/)
    assert.match(await response.text(), /你好/)

    const relay = mock.calls.find((c) => c.pathname === '/relay/api/relay/search')
    assert.equal(relay?.headers['authorization'], 'Bearer at-user_chat_sign', '换取对话 Key 用登录令牌')
    assert.equal(relay?.headers['x-croli-signature'], undefined, '与网页端一致：relay 不带设备签名')

    const post = mock.calls.find((c) => c.pathname === '/v1/chat/completions')
    assert.notEqual(post, undefined)
    assert.equal(post?.url, `${GATEWAY}/chat/completions`)
    assert.equal(post?.method, 'POST')
    assert.equal(post?.headers['authorization'], `Bearer ${CSK}`, '对话 Key 只发往 Croli 网关')
    assert.equal(
      post?.bodyText,
      JSON.stringify({ ...body, model: 'DeepSeek-V4.1-Flash', stream: true }),
      '本地兜底的请求体',
    )

    // 签名串逐项复算
    assert.match(post?.headers['x-croli-nonce'] ?? '', /^[0-9a-f]{32}$/)
    assert.equal(post?.headers['x-croli-device-id'], await sha256Hex(devicePoint(jwk)))
    assert.ok(
      await verifyWithDevicePublic(jwk, await canonicalOf(post, post?.body ?? new Uint8Array()), post?.headers['x-croli-signature'] ?? ''),
      '签名应可由设备公钥验证',
    )
  } finally {
    mock.restore()
  }
})

test('chat：DO 代算的请求体 / 摘要与适配器本地兜底逐字节一致', async () => {
  const body = { model: 'croli/DeepSeek-V4.1-Flash', messages: [{ role: 'user', content: 'x'.repeat(50_000) }], stream: false }
  const raw = utf8.encode(JSON.stringify(body))

  // DO 侧（与线上完全相同的代码路径：方法不依赖 this，借原型直接调用）
  const pool = Object.create(AccountPoolDO.prototype) as AccountPoolDO
  const prepared = await pool.preparePassthroughBody(raw, 'DeepSeek-V4.1-Flash')
  // 适配器侧本地兜底
  const local = utf8.encode(JSON.stringify({ ...body, model: 'DeepSeek-V4.1-Flash', stream: true }))
  assert.equal(prepared.body.byteLength, local.byteLength)
  assert.deepEqual([...prepared.body], [...local])
  assert.equal(prepared.sha256, await sha256Hex(local))
  assert.equal(prepared.sha256.length, 64)
})

test('chat：网关传入 preparedBody 时直接使用，签名摘要取自 preparedBodySha256', async () => {
  const jwk = await deriveDeviceJwk('user_chat_prepared', 'rt-chat-prepared')
  const credential = withDeviceKey(jwk, 'user_chat_prepared')
  const mock = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') return relayResponse()
    if (call.pathname === '/v1/chat/completions') return sseResponse('data: [DONE]\n\n')
    return new Response('', { status: 500 })
  })
  try {
    const preparedBody = utf8.encode(JSON.stringify({
      messages: [{ role: 'user', content: 'prepared' }], model: 'DeepSeek-V4.1-Flash', stream: true,
    }))
    await chat(credential, {
      model: 'DeepSeek-V4.1-Flash',
      // 故意给一份与 preparedBody 不同的 body：适配器必须以代算结果为准
      body: { messages: [{ role: 'user', content: 'ignored' }] },
      preparedBody,
      preparedBodySha256: await sha256Hex(preparedBody),
      signal: AbortSignal.timeout(5000),
    })
    const post = mock.calls.find((c) => c.pathname === '/v1/chat/completions')
    assert.equal(post?.bodyText, new TextDecoder().decode(preparedBody))
    assert.ok(await verifyWithDevicePublic(jwk, await canonicalOf(post, preparedBody), post?.headers['x-croli-signature'] ?? ''))
  } finally {
    mock.restore()
  }
})

test('chat：对话 Key 失效（401）时丢弃缓存、重新换取后再试一次', async () => {
  const jwk = await deriveDeviceJwk('user_chat_401', 'rt-chat-401')
  const credential = withDeviceKey(jwk, 'user_chat_401')
  let chatCalls = 0
  const mock = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') return relayResponse()
    if (call.pathname === '/v1/chat/completions') {
      chatCalls += 1
      return chatCalls === 1 ? new Response('{"error":"unauthorized"}', { status: 401 }) : sseResponse('data: [DONE]\n\n')
    }
    return new Response('', { status: 500 })
  })
  try {
    const response = await chat(credential, { model: 'DeepSeek-V4.1-Flash', body: { messages: [] }, signal: AbortSignal.timeout(5000) })
    assert.equal(response.status, 200)
    assert.equal(chatCalls, 2)
    assert.equal(mock.calls.filter((c) => c.pathname === '/relay/api/relay/search').length, 2, '第二次应强制重新换取 Key')
  } finally {
    mock.restore()
  }
})

test('chat：上游返回整包 JSON 时转成 OpenAI 风格的 SSE', async () => {
  const jwk = await deriveDeviceJwk('user_chat_json', 'rt-chat-json')
  const credential = withDeviceKey(jwk, 'user_chat_json')
  const mock = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') return relayResponse()
    if (call.pathname === '/v1/chat/completions') {
      return jsonResponse({
        id: 'chatcmpl-1',
        model: 'DeepSeek-V4.1-Flash',
        choices: [{ index: 0, message: { role: 'assistant', content: '整包结果' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 },
      })
    }
    return new Response('', { status: 500 })
  })
  try {
    const response = await chat(credential, { model: 'DeepSeek-V4.1-Flash', body: { messages: [] }, signal: AbortSignal.timeout(5000) })
    assert.match(response.headers.get('content-type') ?? '', /text\/event-stream/)
    const text = await response.text()
    const frames = text.split('\n\n').filter((f) => f.startsWith('data: ') && f !== 'data: [DONE]')
    assert.equal(frames.length, 2, '一帧增量 + 一帧收尾')
    const first = JSON.parse(frames[0]?.slice(6) ?? '{}') as { choices: Array<{ delta: { content: string } }> }
    assert.equal(first.choices[0]?.delta.content, '整包结果')
    const last = JSON.parse(frames[1]?.slice(6) ?? '{}') as {
      choices: Array<{ finish_reason: string }>
      usage: unknown
    }
    assert.equal(last.choices[0]?.finish_reason, 'stop')
    assert.deepEqual(last.usage, { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 })
    assert.ok(text.endsWith('data: [DONE]\n\n'))
  } finally {
    mock.restore()
  }
})

test('chat：没有设备钥匙时抛鉴权类错误（触发网关的续期/登记链路），不发任何请求', async () => {
  const mock = mockFetch(() => jsonResponse({}))
  try {
    const credential: ProviderCredential = {
      provider: CROLI_PROVIDER_ID, uid: 'user_chat_nodev', accessToken: 'at-nodev', refreshToken: 'rt-nodev',
      expiresAt: 0, nickname: 'n', extras: {},
    }
    const error = await rejects(
      () => chat(credential, { model: 'DeepSeek-V4.1-Flash', body: { messages: [] }, signal: AbortSignal.timeout(5000) }),
      /forbidden/,
    )
    assert.equal(error.httpStatus, 0, '不得伪造 403 状态码（会被当成出口 IP 被 WAF 拦截）')
    assert.equal(error.retryable, false)
    assert.equal(mock.calls.length, 0)
  } finally {
    mock.restore()
  }
})

test('chat：业务错误按状态码归类（额度类 → 402，可换号），HTML 拦截页 → 502', async () => {
  const jwk = await deriveDeviceJwk('user_chat_err', 'rt-chat-err')
  const credential = withDeviceKey(jwk, 'user_chat_err')
  let reply = (): Response => jsonResponse({ success: false, message: 'insufficient credits' })
  const mock = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') return relayResponse()
    if (call.pathname === '/v1/chat/completions') return reply()
    return new Response('', { status: 500 })
  })
  try {
    const request = { model: 'DeepSeek-V4.1-Flash', body: { messages: [] }, signal: AbortSignal.timeout(5000) }
    const quota = await rejects(() => chat(credential, request), /insufficient credits/)
    assert.equal(quota.httpStatus, 402)
    assert.equal(quota.retryable, true)

    reply = () => new Response('<html>blocked</html>', { status: 200, headers: { 'content-type': 'text/html' } })
    const html = await rejects(() => chat(credential, request), /HTML 拦截页/)
    assert.equal(html.httpStatus, 502)
    assert.equal(html.retryable, true)

    reply = () => jsonResponse({ error: { message: 'bad request' } }, 400)
    const bad = await rejects(() => chat(credential, request), /http=400/)
    assert.equal(bad.httpStatus, 400)
    assert.equal(bad.retryable, false)
  } finally {
    mock.restore()
  }
})

test('listModels：以 relay 下发的模型为准，不把签名接口里的图像模型混进对话目录', async () => {
  const jwk = await deriveDeviceJwk('user_models', 'rt-models')
  const credential = withDeviceKey(jwk, 'user_models')
  const mock = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') {
      return jsonResponse({ resources: [{ sk: CSK, url: GATEWAY, models: ['DeepSeek-V4.1-Flash'] }] })
    }
    if (call.pathname === '/v1/models') {
      // 实测签名接口还会列出图像生成模型（如 bytedance-seed/seedream-5-5）
      return jsonResponse({ data: [{ id: 'bytedance-seed/seedream-5-5' }, { id: 'gpt-5.6-luna' }] })
    }
    return new Response('', { status: 500 })
  })
  try {
    const models = await listModels(credential, AbortSignal.timeout(5000))
    assert.deepEqual(models.map((m) => m.id), ['DeepSeek-V4.1-Flash'], 'relay 给了模型 ⇒ 不再查询签名接口')
    assert.equal(models[0]?.contextWindow, 1_000_000, '已知模型沿用参考实现的上下文上限')
    assert.equal(mock.calls.filter((c) => c.pathname === '/v1/models').length, 0)
  } finally {
    mock.restore()
  }
})

test('listModels：relay 没给模型时才用签名 GET /models', async () => {
  const credential = withDeviceKey(await deriveDeviceJwk('user_models_signed', 'rt-models-signed'), 'user_models_signed')
  const mock = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') return jsonResponse({ resources: [{ sk: CSK, url: GATEWAY }] })
    if (call.pathname === '/v1/models') {
      return jsonResponse({ data: [{ id: 'gpt-5.6-luna' }, { id: 'extra-model', context_window: 32000 }] })
    }
    return new Response('', { status: 500 })
  })
  try {
    const models = await listModels(credential, AbortSignal.timeout(5000))
    assert.deepEqual(models.map((m) => m.id).sort(), ['extra-model', 'gpt-5.6-luna'].sort())
    assert.equal(models.find((m) => m.id === 'extra-model')?.contextWindow, 32000)
    const get = mock.calls.find((c) => c.pathname === '/v1/models')
    assert.equal(get?.method, 'GET')
    assert.ok((get?.headers['x-croli-signature'] ?? '') !== '', '模型目录请求同样要签名')
  } finally {
    mock.restore()
  }
})

test('listModels：上游一个模型都没给时回落到已知列表；对话 Key 不能发往非 croli.net 主机', async () => {
  const fallback = withDeviceKey(await deriveDeviceJwk('user_models_fallback', 'rt-models-fallback'), 'user_models_fallback')
  const empty = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') return jsonResponse({ resources: [{ sk: CSK, url: GATEWAY }] })
    return new Response('', { status: 500 })
  })
  try {
    const models = await listModels(fallback, AbortSignal.timeout(5000))
    assert.deepEqual(models.map((m) => m.id).sort(), [...CROLI_KNOWN_MODELS].map((m) => m.id).sort())
  } finally {
    empty.restore()
  }

  const evilUser = withDeviceKey(await deriveDeviceJwk('user_models_evil', 'rt-models-evil'), 'user_models_evil')
  const evil = mockFetch((call) => {
    if (call.pathname === '/relay/api/relay/search') {
      return jsonResponse({ resources: [{ sk: CSK, url: 'https://evil.example/v1' }] })
    }
    return new Response('', { status: 500 })
  })
  try {
    await rejects(() => listModels(evilUser, AbortSignal.timeout(5000)), /https:\/\/\*\.croli\.net/)
    assert.equal(evil.calls.length, 1, '发现地址不合法后不得继续发请求')
  } finally {
    evil.restore()
  }
})

// ─────────────────────────── 7. Refresh ───────────────────────────

function registerHandlers(challenge: string, registerResponse: () => Response): (call: CapturedCall) => Response | undefined {
  return (call) => {
    if (call.pathname === '/relay/api/device/challenge') return jsonResponse({ challenge })
    if (call.pathname === '/relay/api/device/register') return registerResponse()
    return undefined
  }
}

test('refresh：首次调用登记设备（签名可验证、幂等），令牌未临期时不轮换', async () => {
  const uid = 'user_refresh_first'
  const credential: ProviderCredential = {
    provider: CROLI_PROVIDER_ID, uid, accessToken: makeJwt({ sub: uid, exp: 1_900_000_000 }), refreshToken: 'rt-refresh-first',
    expiresAt: Date.now() + 6 * 3600 * 1000, nickname: 'n', extras: {},
  }
  const mock = mockFetch((call) => {
    const handled = registerHandlers('chal_first', () => jsonResponse({ success: true, deviceId: 'server-side-id' }))(call)
    return handled ?? new Response(`unexpected ${call.pathname}`, { status: 500 })
  })
  try {
    const out = await refresh(credential, AbortSignal.timeout(5000))
    assert.equal(out.accessToken, credential.accessToken, '离过期还有 6 小时，不应消耗一次性的 refresh token')
    assert.equal(mock.calls.some((c) => c.url.startsWith('https://clerk.croli.net/')), false, '不应调用续期接口')

    const storedJwk = JSON.parse(out.extras[CROLI_DEVICE_KEY_EXTRA] ?? '{}') as DeviceJwk
    assert.deepEqual(storedJwk, await deriveDeviceJwk(uid, 'rt-refresh-first'), '钥匙由账号确定性派生')
    assert.equal(out.extras[CROLI_DEVICE_ID_EXTRA], await sha256Hex(devicePoint(storedJwk)), '设备 id 用本地算出的值，不被服务端返回值覆盖')

    const challenge = mock.calls.find((c) => c.pathname === '/relay/api/device/challenge')
    assert.equal(challenge?.method, 'POST')
    assert.equal(challenge?.headers['authorization'], `Bearer ${credential.accessToken}`)
    assert.equal(challenge?.bodyText, '{}')

    const register = mock.calls.find((c) => c.pathname === '/relay/api/device/register')
    const sent = JSON.parse(register?.bodyText ?? '{}') as Record<string, unknown>
    const point = devicePoint(storedJwk)
    assert.equal(sent['deviceId'], await sha256Hex(point))
    assert.equal(sent['publicKey'], bytesToBase64Url(point))
    assert.equal(sent['challenge'], 'chal_first')
    assert.equal(sent['keyStorage'], 'keychain')
    assert.equal(
      await verifyWithDevicePublic(storedJwk, `croli-device-register\nchal_first\n${String(sent['machineHash'])}`, String(sent['signature'])),
      true,
      '登记签名 = ECDSA(croli-device-register\\n<challenge>\\n<machineHash>)',
    )

    // 第二次：已有钥匙 ⇒ 不再登记
    const again = await refresh(out, AbortSignal.timeout(5000))
    assert.equal(again, out, '凭据没有变化时原样返回，不必回写')
    assert.equal(mock.calls.filter((c) => c.pathname === '/relay/api/device/register').length, 1)
  } finally {
    mock.restore()
  }
})

test('refresh：登录令牌已过期时先轮换（一次性 refresh token 必须回传），再登记设备', async () => {
  const uid = 'user_refresh_rotate'
  const newToken = makeJwt({ sub: uid, exp: 2_000_000_000 })
  const credential: ProviderCredential = {
    provider: CROLI_PROVIDER_ID, uid, accessToken: makeJwt({ sub: uid, exp: 1_700_000_000 }), refreshToken: 'rt-old',
    expiresAt: Date.now() - 1000, nickname: 'n', extras: {},
  }
  const mock = mockFetch((call) => {
    if (call.url.startsWith('https://clerk.croli.net/oauth/token')) {
      return jsonResponse({ access_token: newToken, refresh_token: 'rt-new', expires_in: 86400 })
    }
    return registerHandlers('chal_rotate', () => jsonResponse({ success: true }))(call) ?? new Response('', { status: 500 })
  })
  try {
    const before = Date.now()
    const out = await refresh(credential, AbortSignal.timeout(5000))
    assert.equal(out.accessToken, newToken)
    assert.equal(out.refreshToken, 'rt-new')
    assert.ok(out.expiresAt >= before + 86400 * 1000 - 1000 && out.expiresAt <= Date.now() + 86400 * 1000)
    assert.notEqual(out.extras[CROLI_DEVICE_KEY_EXTRA], undefined, '轮换之后仍要完成设备登记')

    const form = new URLSearchParams(mock.calls.find((c) => c.url.startsWith('https://clerk.croli.net/'))?.bodyText ?? '')
    assert.equal(form.get('grant_type'), 'refresh_token')
    assert.equal(form.get('client_id'), CROLI_CLERK_CLIENT_ID)
    assert.equal(form.get('refresh_token'), 'rt-old')
  } finally {
    mock.restore()
  }
})

test('refresh：设备登记失败不吞掉已轮换的令牌；确定性失败会短暂缓存并如实说明', async () => {
  const uid = 'user_refresh_fail'
  const newToken = makeJwt({ sub: uid, exp: 2_000_000_000 })
  const credential: ProviderCredential = {
    provider: CROLI_PROVIDER_ID, uid, accessToken: makeJwt({ sub: uid, exp: 1_700_000_000 }), refreshToken: 'rt-fail',
    expiresAt: Date.now() - 1000, nickname: 'n', extras: {},
  }
  const originalWarn = console.warn
  console.warn = () => {}
  const mock = mockFetch((call) => {
    if (call.url.startsWith('https://clerk.croli.net/oauth/token')) return jsonResponse({ access_token: newToken, expires_in: 3600 })
    return registerHandlers('chal_fail', () => jsonResponse({ success: false, error: 'account_device_limit' }, 400))(call)
      ?? new Response('', { status: 500 })
  })
  try {
    const out = await refresh(credential, AbortSignal.timeout(5000))
    assert.equal(out.accessToken, newToken, '一次性的 refresh token 已被使用，新令牌必须回传给调用方落盘')
    assert.equal(out.extras[CROLI_DEVICE_KEY_EXTRA], undefined)
    assert.equal(mock.calls.filter((c) => c.pathname === '/relay/api/device/register').length, 1)

    // 之后发起对话：走「未注册」的鉴权类错误，且带上真实原因；不再重复打登记接口
    const error = await rejects(
      () => chat(out, { model: 'DeepSeek-V4.1-Flash', body: { messages: [] }, signal: AbortSignal.timeout(5000) }),
      /forbidden[\s\S]*account_device_limit/,
    )
    assert.equal(error.httpStatus, 0)
    assert.equal(error.retryable, false)
    assert.equal(mock.calls.filter((c) => c.pathname === '/relay/api/device/register').length, 1)
  } finally {
    mock.restore()
    console.warn = originalWarn
  }
})

test('refresh：服务端表示「设备已登记」时视为成功（多实例并发登记幂等）', async () => {
  const uid = 'user_refresh_dup'
  const credential: ProviderCredential = {
    provider: CROLI_PROVIDER_ID, uid, accessToken: 'at-dup', refreshToken: 'rt-dup',
    expiresAt: Date.now() + 6 * 3600 * 1000, nickname: 'n', extras: {},
  }
  const mock = mockFetch((call) => (
    registerHandlers('chal_dup', () => jsonResponse({ success: false, error: 'device_already_registered' }, 409))(call)
      ?? new Response('', { status: 500 })
  ))
  try {
    const out = await refresh(credential, AbortSignal.timeout(5000))
    assert.notEqual(out.extras[CROLI_DEVICE_KEY_EXTRA], undefined, '钥匙照常保存')
    assert.equal(out.accessToken, 'at-dup')
  } finally {
    mock.restore()
  }
})

test('refresh：续期被拒（refresh token 已被桌面端用掉）时明确提示重新登录，不返回半截凭据', async () => {
  const uid = 'user_refresh_rejected'
  const credential: ProviderCredential = {
    provider: CROLI_PROVIDER_ID, uid, accessToken: makeJwt({ sub: uid, exp: 1_700_000_000 }), refreshToken: 'rt-rejected',
    expiresAt: Date.now() - 1000, nickname: 'n', extras: {},
  }
  const mock = mockFetch(() => jsonResponse({ error: 'invalid_grant' }, 400))
  try {
    const error = await rejects(() => refresh(credential, AbortSignal.timeout(5000)), /invalid_grant[\s\S]*重新登录/)
    assert.equal(error.httpStatus, 400)
  } finally {
    mock.restore()
  }
})

// ─────────────────────────── 7b. 导入即预备（primeOnImport） ───────────────────────────

/** 只记录落盘调用的假账号池（不碰 Durable Object）。 */
function fakePool(): {
  puts: Array<{ uid: string; credential: ProviderCredential; now: number }>
  pool: { putCredential(uid: string, credential: unknown, now: number): Promise<void> }
} {
  const puts: Array<{ uid: string; credential: ProviderCredential; now: number }> = []
  return {
    puts,
    pool: {
      async putCredential(uid: string, credential: unknown, now: number): Promise<void> {
        puts.push({ uid, credential: credential as ProviderCredential, now })
      },
    },
  }
}

test('primeImportedCredential：供应商没声明 primeOnImport（或没有 refresh）时不做任何事', async () => {
  let refreshCalls = 0
  const never = async (): Promise<ProviderCredential> => {
    refreshCalls++
    throw new Error('不应被调用')
  }
  const base: ProviderCredential = {
    provider: 'lazy', uid: 'u', accessToken: 'a', refreshToken: 'r', expiresAt: 0, nickname: 'n', extras: {},
  }
  const quiet: Provider = { ...croliProvider, id: 'quiet', primeOnImport: undefined, refresh: never }
  const noRefresh: Provider = { ...croliProvider, id: 'norefresh', primeOnImport: true, refresh: undefined }

  for (const provider of [quiet, noRefresh]) {
    const { pool, puts } = fakePool()
    const out = await primeImportedCredential({ provider, storageUid: `${provider.id}:u`, credential: base, now: 7, pool })
    assert.equal(out.changed, false)
    assert.equal(out.credential, base, '原凭据原样返回')
    assert.equal(out.error, undefined)
    assert.equal(puts.length, 0, '没有变化就不该写账号池')
  }
  assert.equal(refreshCalls, 0)
})

test('primeImportedCredential：导入时登记设备，带钥匙的新凭据落盘；再导入已带钥匙的凭据则不重复写', async () => {
  const uid = 'user_prime_ok'
  const credential: ProviderCredential = {
    provider: CROLI_PROVIDER_ID, uid, accessToken: makeJwt({ sub: uid, exp: 1_900_000_000 }), refreshToken: 'rt-prime-ok',
    expiresAt: Date.now() + 6 * 3600 * 1000, nickname: 'n', extras: {},
  }
  const mock = mockFetch((call) => (
    registerHandlers('chal_prime', () => jsonResponse({ success: true }))(call) ?? new Response('', { status: 500 })
  ))
  try {
    const { pool, puts } = fakePool()
    const out = await primeImportedCredential({
      provider: croliProvider, storageUid: `croli:${uid}`, credential, now: 42, pool,
    })
    assert.equal(out.changed, true)
    assert.equal(out.error, undefined)
    assert.notEqual(out.credential.extras[CROLI_DEVICE_KEY_EXTRA], undefined, '导入即带上设备钥匙')
    assert.equal(out.credential.accessToken, credential.accessToken, '离过期还早，不消耗一次性的 refresh token')
    assert.equal(out.credential.expiresAt, credential.expiresAt)
    assert.equal(puts.length, 1, '带钥匙的凭据必须落盘')
    assert.equal(puts[0]?.uid, `croli:${uid}`)
    assert.equal(puts[0]?.now, 42)
    assert.equal(puts[0]?.credential, out.credential)
    assert.equal(mock.calls.some((c) => c.url.startsWith('https://clerk.croli.net/')), false)

    // 已带钥匙（例如沿用旧钥匙的重新导入）：原样返回，不再登记、不再写
    const again = await primeImportedCredential({
      provider: croliProvider, storageUid: `croli:${uid}`, credential: out.credential, now: 43, pool,
    })
    assert.equal(again.changed, false)
    assert.equal(again.credential, out.credential)
    assert.equal(puts.length, 1)
    assert.equal(mock.calls.filter((c) => c.pathname === '/relay/api/device/register').length, 1)
  } finally {
    mock.restore()
  }
})

test('primeImportedCredential：refresh 抛错（续期被拒）不算导入失败 —— 不落盘、返回原凭据并带回原因', async () => {
  const uid = 'user_prime_rejected'
  const credential: ProviderCredential = {
    provider: CROLI_PROVIDER_ID, uid, accessToken: makeJwt({ sub: uid, exp: 1_700_000_000 }), refreshToken: 'rt-prime-rejected',
    expiresAt: Date.now() - 1000, nickname: 'n', extras: {},
  }
  const warnings: unknown[][] = []
  const originalWarn = console.warn
  console.warn = (...args: unknown[]) => { warnings.push(args) }
  const mock = mockFetch(() => jsonResponse({ error: 'invalid_grant' }, 400))
  try {
    const { pool, puts } = fakePool()
    const out = await primeImportedCredential({
      provider: croliProvider, storageUid: `croli:${uid}`, credential, now: 1, pool,
    })
    assert.equal(out.changed, false)
    assert.equal(out.credential, credential, '原凭据已由调用方按原样存好，这里必须原样返回')
    assert.match(out.error ?? '', /invalid_grant[\s\S]*重新登录/)
    assert.equal(puts.length, 0, '失败时不写账号池')
    assert.equal(warnings.length, 1)
    assert.match(String(warnings[0]?.[0]), /\[import\] croli 导入后的账号预备未完成/)
  } finally {
    mock.restore()
    console.warn = originalWarn
  }
})

test('多账号：一次粘贴数组（或 {accounts:[...]}）时逐条识别为独立账号，和 buddy / gemini 走同一条导入通道', () => {
  const first = authJson('user_multi_first')
  const second = authJson('user_multi_second', { access_token: makeJwt({ sub: 'user_multi_second', exp: 1_950_000_000 }) })
  // 面板「导入凭据」表单对数组的包装形态，以及用户直接粘贴裸数组的形态，都要认。
  const shapes: unknown[] = [
    [first, second],
    { accounts: [first, second] },
    { provider: CROLI_PROVIDER_ID, accounts: [first, second] },
  ]
  for (const payload of shapes) {
    const entries = parseAuthPayload(payload)
    assert.equal(entries.length, 2, '两条凭据就是两个账号，不能被合并或丢掉')
    const found = entries.map((entry) => parseCredentialAnywhere(entry.raw, CROLI_PROVIDER_ID))
    assert.deepEqual(found.map((f) => f.provider.id), [CROLI_PROVIDER_ID, CROLI_PROVIDER_ID])
    assert.deepEqual(found.map((f) => f.credential.uid), ['user_multi_first', 'user_multi_second'], 'uid 取各自的 JWT sub')
    assert.deepEqual(found.map((f) => f.credential.refreshToken), ['rt-user_multi_first', 'rt-user_multi_second'])
  }
})

// ─────────────────────────── 8. 余额 / 签到 / 换号 ───────────────────────────

test('balance：可用总额 = 积分余额 + 试用期今日剩余免费额度', async () => {
  const credential = withDeviceKey(await deriveDeviceJwk('user_bal', 'rt-bal'), 'user_bal')
  const resetAt = Date.now() + 3600 * 1000
  const mock = mockFetch(() => jsonResponse({
    balance: 120,
    trial: { active: true, remainingCredits: 30, nextResetAt: resetAt, endsAt: resetAt + 86_400_000 },
  }))
  try {
    const result = await balance(credential, AbortSignal.timeout(5000))
    assert.equal(result.total, 150)
    assert.equal(result.expiring, 30)
    assert.equal(result.earliestExpiry, resetAt)
    assert.deepEqual(result.packages, [
      { name: '积分余额', amount: 120, expiry: 0 },
      { name: '今日免费额度', amount: 30, expiry: resetAt },
    ])
    assert.equal(mock.calls[0]?.url, 'https://ds.croli.net/credits/v1/account/balance')
    assert.equal(mock.calls[0]?.headers['authorization'], 'Bearer at-user_bal', '余额查询用登录令牌')
  } finally {
    mock.restore()
  }

  const noTrial = mockFetch(() => jsonResponse({ balance: 7, trial: { active: false, remainingCredits: 0 } }))
  try {
    const result = await balance(credential, AbortSignal.timeout(5000))
    assert.equal(result.total, 7)
    assert.equal(result.expiring, 0)
    assert.equal(result.packages.length, 1)
  } finally {
    noTrial.restore()
  }
})

const HOME_READY = {
  data: {
    enabled: true,
    programs: [{ id: 'p1', status: 'active', tasks: [{ id: 't1', key: 'daily-checkin', status: 'available' }] }],
  },
}
const HOME_CLAIMED = {
  data: { programs: [{ status: 'active', tasks: [{ id: 't1', key: 'daily-checkin', status: 'claimed' }] }] },
}

test('checkin：状态机（无活动 / 已签 / 验证码 / 不符合资格 / 活动暂停）', async () => {
  assert.equal(findCheckinTask({ data: { programs: [] } }), undefined)
  assert.equal(findCheckinTask({ data: { enabled: false, programs: HOME_READY.data.programs } }), undefined, '活动总开关关闭')
  assert.equal(checkinState(undefined), 'inactive')
  assert.equal(checkinState({ status: 'claimed' }), 'done')
  assert.equal(checkinState({ status: 'x', milestones: [{ status: 'completed' }] }), 'done', '里程碑完成也算已签')
  assert.equal(checkinState({ status: 'verification_required' }, { status: 'active' }), 'captcha')
  assert.equal(checkinState({ status: 'ineligible' }, { status: 'active' }), 'ineligible')
  assert.equal(checkinState({ status: 'available' }, { status: 'active' }), 'ready')
  assert.equal(checkinState({ status: 'available' }, { status: 'paused' }), 'inactive', '活动暂停时不签到')

  const credential = withDeviceKey(await deriveDeviceJwk('user_ci', 'rt-ci'), 'user_ci')
  let home: unknown = { data: { programs: [] } }
  const mock = mockFetch(() => jsonResponse(home))
  try {
    const none = await checkin(credential, AbortSignal.timeout(5000))
    assert.deepEqual(none, { alreadyDone: false, requiresManual: true, gained: 0, detail: 'Croli 当前没有每日签到活动' })

    for (const [program, task] of [['active', 'verification_required'], ['active', 'ineligible'], ['paused', 'available']]) {
      home = { data: { programs: [{ status: program, tasks: [{ id: 't1', key: 'daily-checkin', status: task }] }] } }
      const pending = await checkin(credential, AbortSignal.timeout(5000))
      assert.equal(pending.alreadyDone, false)
      assert.equal(pending.requiresManual, true)
      assert.equal(pending.gained, 0)
    }

    home = HOME_CLAIMED
    assert.deepEqual(await checkin(credential, AbortSignal.timeout(5000)), { alreadyDone: true, gained: 0, detail: '今日已签到' })
    assert.equal(mock.calls.length, 5)
    assert.ok(mock.calls.every((c) => c.method === 'GET'), '已签、无活动及需人工处理的情况都不提交签到')
  } finally {
    mock.restore()
  }
})

test('checkin：可签到时提交 taskId；409 回读确认为已签；成功但状态未变时报可重试错误；401 带状态码', async () => {
  const credential = withDeviceKey(await deriveDeviceJwk('user_ci2', 'rt-ci2'), 'user_ci2')
  const signal = () => AbortSignal.timeout(5000)

  // ① 正常签到成功
  const ok = mockFetch((call) => {
    if (call.url === HOME_URL) return jsonResponse(HOME_READY)
    if (call.url === CHECKIN_URL) return jsonResponse({ data: { alreadyCheckedIn: false, creditsAwarded: 15 } })
    return new Response('', { status: 500 })
  })
  try {
    assert.deepEqual(await checkin(credential, signal()), { alreadyDone: false, gained: 15, detail: '签到成功，+15 积分' })
    const post = ok.calls.find((c) => c.url === CHECKIN_URL)
    assert.equal(post?.method, 'POST')
    assert.deepEqual(JSON.parse(post?.bodyText ?? '{}'), { taskId: 't1' })
    assert.equal(ok.calls.filter((c) => c.url === HOME_URL).length, 1, '成功后不必再回读')
  } finally {
    ok.restore()
  }

  // ② 409：回读任务状态确认「已签到」，不报失败
  let homeCalls = 0
  const conflict = mockFetch((call) => {
    if (call.url === HOME_URL) {
      homeCalls += 1
      return jsonResponse(homeCalls === 1 ? HOME_READY : HOME_CLAIMED)
    }
    return new Response('{"error":"already checked in"}', { status: 409 })
  })
  try {
    assert.deepEqual(await checkin(credential, signal()), { alreadyDone: true, gained: 0, detail: '今日已签到' })
    assert.equal(homeCalls, 2, '409 后应回读一次任务状态')
  } finally {
    conflict.restore()
  }

  // ③ 接口回成功但没给积分、任务状态也没变 ⇒ 可重试错误（不记成已签到）
  const pending = mockFetch((call) => {
    if (call.url === HOME_URL) return jsonResponse(HOME_READY)
    return jsonResponse({ data: { alreadyCheckedIn: false, creditsAwarded: 0 } })
  })
  try {
    const error = await rejects(() => checkin(credential, signal()), /任务状态未变为已签到/)
    assert.equal(error.retryable, true)
  } finally {
    pending.restore()
  }

  // ④ 401：登录态失效，带状态码与提示
  const expired = mockFetch(() => new Response('{"message":"unauthorized"}', { status: 401 }))
  try {
    const error = await rejects(() => checkin(credential, signal()), /HTTP 401[\s\S]*重新导入凭据/)
    assert.equal(error.httpStatus, 401)
  } finally {
    expired.restore()
  }
})

test('shouldRotate：限流 / 额度值得换号，参数错误不值得，传输层失败不换号', () => {
  assert.equal(shouldRotate(429, ''), true)
  assert.equal(shouldRotate(402, ''), true)
  assert.equal(shouldRotate(400, ''), false)
  assert.equal(shouldRotate(404, ''), false)
  assert.equal(shouldRotate(0, 'insufficient credits'), true, '没有状态码的业务错误按文案归类')
  assert.equal(shouldRotate(500, ''), true)
  assert.equal(shouldRotate(503, ''), true)
  assert.equal(shouldRotate(401, '登录态已失效'), true, '该账号的登录态已废，换号有用')
  assert.equal(shouldRotate(0, 'Croli 对话请求网络失败：fetch failed'), false, '传输层失败换号无益')
})
