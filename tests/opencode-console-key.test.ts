/**
 * OpenCode Console API key（oc_sk_ 前缀，2026-12 现行）的导入兼容。
 *
 * 背景：官方文档 console/api#api-keys 显示 Console 生成的个人/service key
 * 前缀是 `oc_sk_`，而旧适配器只认 `sk-` / `public` —— 会导致用户申请到新 key
 * 却无法导入。这里钉住：新旧两种前缀、裸字符串与对象形态都能解析。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCredential, isOpencodeApiKey, opencodeProvider } from '../src/providers/opencode.js'

const NEW_KEY = 'oc_sk_1a2b3c4d5e6f_abcdefghijklmnop'
const OLD_KEY = 'sk-abcdefghijklmnopqrstuvwx'

test('isOpencodeApiKey：认 oc_sk_ / sk- / public，拒绝其它', () => {
  assert.equal(isOpencodeApiKey(NEW_KEY), true)
  assert.equal(isOpencodeApiKey(OLD_KEY), true)
  assert.equal(isOpencodeApiKey('public'), true)
  assert.equal(isOpencodeApiKey('gsk_1234567890'), false)
  assert.equal(isOpencodeApiKey('AIzaSyABCDEFGHIJK'), false)
  assert.equal(isOpencodeApiKey('oc_sk_short'), false)
})

test('parseCredential：裸 oc_sk_ key 直接导入', () => {
  const cred = parseCredential(NEW_KEY)
  assert.equal(cred.provider, 'opencode')
  assert.equal(cred.accessToken, NEW_KEY)
  assert.equal(cred.refreshToken, '')
  assert.equal(cred.expiresAt, 0) // 静态 key 不过期
  assert.ok(cred.uid.startsWith('key-'))
  assert.notEqual(cred.uid, NEW_KEY, 'uid 必须是指纹，不能是 key 原文')
})

test('parseCredential：对象形态 {api_key: oc_sk_...}', () => {
  const cred = parseCredential({ api_key: NEW_KEY })
  assert.equal(cred.accessToken, NEW_KEY)
  assert.equal(cred.provider, 'opencode')
})

test('parseCredential：裸 sk- 旧 key 仍可用（向后兼容）', () => {
  const cred = parseCredential(OLD_KEY)
  assert.equal(cred.accessToken, OLD_KEY)
})

test('matchesShape / bareStringPattern 与 isOpencodeApiKey 一致', () => {
  assert.equal(opencodeProvider.matchesShape?.({ api_key: NEW_KEY }), true)
  assert.match(NEW_KEY, opencodeProvider.bareStringPattern!)
  assert.match(OLD_KEY, opencodeProvider.bareStringPattern!)
  assert.match('public', opencodeProvider.bareStringPattern!)
  assert.doesNotMatch('gsk_1234567890', opencodeProvider.bareStringPattern!)
})
