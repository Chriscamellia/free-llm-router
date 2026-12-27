/**
 * Croli 网页版 OAuth 登录（授权码 + PKCE）核心逻辑单测。
 *
 * 覆盖：
 * - 授权 URL 带齐 client_id / code_challenge(S256) / redirect_uri / state / scope；
 * - code_verifier 与 code_challenge 的 S256 关系正确；
 * - code→token 用 code_verifier + redirect_uri 换令牌，校验 JWT 签发方；
 * - 拒绝非 Croli 签发的 access_token。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  buildCroliConsentUrl,
  startCroliWebLogin,
  completeCroliWebLogin,
  CROLI_CLERK_CLIENT_ID,
} from '../src/providers/croli.js'

const b64url = (o: unknown): string => Buffer.from(JSON.stringify(o)).toString('base64url')
function fakeJwt(iss: string, clientId: string, exp: number): string {
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ iss, client_id: clientId, sub: 'user_test', exp })}.sig`
}

test('startCroliWebLogin：授权 URL 参数齐全 + challenge 是 verifier 的 S256', async () => {
  const callback = 'https://buddy.example.com/login/croli/callback'
  const started = await startCroliWebLogin(callback)
  assert.equal(started.callbackUrl, callback)
  assert.ok(started.state.length >= 20, 'state 足够长（不可猜）')
  assert.ok(started.verifier.length >= 40, 'verifier 足够长')
  const u = new URL(started.authUrl)
  assert.equal(u.origin + u.pathname, 'https://croli.net/desktop/consent/')
  assert.equal(u.searchParams.get('client_id'), CROLI_CLERK_CLIENT_ID)
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256')
  assert.equal(u.searchParams.get('redirect_uri'), callback)
  assert.equal(u.searchParams.get('response_type'), 'code')
  assert.equal(u.searchParams.get('scope'), 'profile email offline_access')
  assert.equal(u.searchParams.get('state'), started.state)
  // challenge = base64url(SHA256(verifier))
  const expected = createHash('sha256').update(started.verifier).digest('base64url')
  assert.equal(u.searchParams.get('code_challenge'), expected)
})

test('buildCroliConsentUrl：quote 特殊字符正确编码', () => {
  const url = buildCroliConsentUrl({ codeChallenge: 'a+b/c=', state: 's t', callbackUrl: 'https://x/cb?a=1&b=2' })
  const u = new URL(url)
  assert.equal(u.searchParams.get('redirect_uri'), 'https://x/cb?a=1&b=2')
  assert.equal(u.searchParams.get('state'), 's t')
})

test('completeCroliWebLogin：用 code_verifier + redirect_uri 换令牌并校验 JWT', async () => {
  const jwt = fakeJwt('https://clerk.croli.net', CROLI_CLERK_CLIENT_ID, 2000000000)
  const originalFetch = globalThis.fetch
  let seen: URLSearchParams | undefined
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    assert.equal(String(input), 'https://clerk.croli.net/oauth/token')
    seen = new URLSearchParams(String(init?.body ?? ''))
    return new Response(JSON.stringify({ access_token: jwt, refresh_token: 'rt_123', expires_in: 86400 }), { status: 200 })
  }) as typeof fetch
  try {
    const cb = 'https://buddy.example.com/login/croli/callback'
    const got = await completeCroliWebLogin({ code: 'THE_CODE', verifier: 'verifier-xyz', callbackUrl: cb })
    assert.equal(seen?.get('grant_type'), 'authorization_code')
    assert.equal(seen?.get('client_id'), CROLI_CLERK_CLIENT_ID)
    assert.equal(seen?.get('code'), 'THE_CODE')
    assert.equal(seen?.get('code_verifier'), 'verifier-xyz')
    assert.equal(seen?.get('redirect_uri'), cb)
    assert.equal(got.access_token, jwt)
    assert.equal(got.refresh_token, 'rt_123')
    assert.equal(got.expires_at, 2000000000)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('completeCroliWebLogin：拒绝非 Croli 签发的 access_token 响应', async () => {
  const badJwt = fakeJwt('https://evil.example', 'other-client', 2000000000)
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ access_token: badJwt, refresh_token: 'rt' }), { status: 200 })) as typeof fetch
  try {
    await assert.rejects(
      completeCroliWebLogin({ code: 'c', verifier: 'v', callbackUrl: 'https://x/cb' }),
      /不是有效的登录令牌/,
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('completeCroliWebLogin：上游拒绝时抛出可读错误', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: 'invalid_grant', error_description: 'code expired' }), { status: 400 })) as typeof fetch
  try {
    await assert.rejects(
      completeCroliWebLogin({ code: 'bad', verifier: 'v', callbackUrl: 'https://x/cb' }),
      /code expired/,
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})
