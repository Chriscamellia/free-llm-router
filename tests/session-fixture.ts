/**
 * 只面向隔离的 Node 测试库。使用真实注册和签发流程，面板会话与调用凭据互不通用。
 * 每个空库注册一次。同一数据库重启后应复用已签发的令牌。
 */
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import type { Env } from '../src/env.js'
import worker from '../src/index.js'

async function post(env: Env, path: string, body: Record<string, unknown>, token?: string) {
  const pending: Promise<unknown>[] = []
  const ctx = {
    waitUntil(p: Promise<unknown>) { pending.push(p) },
    passThroughOnException() {},
    props: {},
  } as unknown as ExecutionContext
  const response = await worker.fetch(new Request('http://localhost' + path, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(body),
  }), env, ctx)
  await Promise.all(pending)
  assert.equal(response.status, 200, '测试库初始化失败 ' + path + ' HTTP ' + response.status)
  return await response.json() as Record<string, unknown>
}

export async function registerTestAdmin(env: Env): Promise<string> {
  const { token } = await post(env, '/admin/auth/register', {
    username: 'test-admin',
    password: randomBytes(18).toString('base64url'),
  })
  assert.ok(typeof token === 'string' && token.length > 0)
  return token
}

export async function issueTestSession(env: Env): Promise<{ token: string; key: string }> {
  const token = await registerTestAdmin(env)
  const { key } = await post(env, '/admin/apikeys', { name: '测试客户端' }, token)
  assert.ok(typeof key === 'string' && key.startsWith('sk-'))
  return { token, key }
}
