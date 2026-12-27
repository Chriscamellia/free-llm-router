import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogProxyRule } from '../src/server/catalog-proxy.js'
import { installUpstreamProxies } from '../src/server/cn-proxy.js'

test('本地目录只允许已配置的回环代理及明确的 HTTPS 目录地址，保留排除规则', () => {
  for (const bad of ['', 'proxy.test:8080', 'http://192.0.2.1:8080', '127.0.0.1:0', '127.0.0.1:67000', 'http://user@127.0.0.1:8888']) {
    assert.equal(catalogProxyRule(bad, ''), undefined)
  }
  const rule = catalogProxyRule('127.0.0.1:8118', '<local>;*.beatapi.io;api-inference.modelscope.cn')
  assert.ok(rule)
  const gh = 'https://raw.githubusercontent.com/RitOnchain/awesome-free-ai-apis/main/data/models.json'
  for (const url of [gh, 'https://aihubmix.com/v1/models', 'https://apihub.agnes-ai.com/v1/models']) {
    assert.equal(rule(new URL(url))?.href, 'http://127.0.0.1:8118/')
  }
  for (const url of [
    'https://api.beatapi.io/v1/models', 'https://api-inference.modelscope.cn/v1/models',
    'http://aihubmix.com/v1/models', 'https://aihubmix.com/v1/chat/completions',
    'https://aihubmix.com.example.org/v1/models', 'https://example.org/v1/models',
    'https://www.workbuddy.cn/v3/config', gh + '?anything', gh.replace('main', 'another'),
  ]) assert.equal(rule(new URL(url)), undefined)
})

test('本地目录分流不改变模型请求、子密钥或同步的出口', async (t) => {
  const calls: string[] = []
  t.mock.method(globalThis, 'fetch', async () => new Response('ok'))
  const installed = installUpstreamProxies({ catalogProxy: (url) => {
    calls.push(url.pathname)
    return undefined
  } })
  try {
    await fetch('https://aihubmix.com/v1/models')
    await fetch('https://aihubmix.com/v1/models', { method: 'POST' })
    await fetch(new Request('https://aihubmix.com/v1/chat/completions', { method: 'POST' }))
    await fetch('https://local.test/sync', { method: 'POST' })
    assert.deepEqual(calls, ['/v1/models'])
  } finally {
    installed.uninstall()
  }
})
