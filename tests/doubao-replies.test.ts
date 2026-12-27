import { after, mock, test } from 'node:test'
import { DOUBAO_IMAGE_HOST } from '../src/providers/doubao-images.ts'
import assert from 'node:assert/strict'
import { readDoubaoImageReply, type DoubaoTurn } from '../src/providers/doubao-conversation.ts'
import { DoubaoWorkSseParser, buildDoubaoWorkChatPayload, chat, parseDoubaoWorkCredential } from '../src/providers/doubaowork.ts'

// 测试仅使用保留域名；替换域名匹配器，不更改签名、URL 解析、角色与媒体校验。
const trusted = mock.method(DOUBAO_IMAGE_HOST, 'test', (name: string) => /^p\d+\.example\.com$/.test(name))
after(() => trusted.mock.restore())

const thumb = 'https://p1.example.com/demo/one~preview.png?size=small'
const original = 'https://p2.example.com/demo/one~large.png?size=large&v=a%2Bb'
const second = 'https://p2.example.com/demo/two~large.png'
const icon = 'https://p2.example.com/demo/icon.png'
const sampleTool = { type: 'function', function: { name: 'find_city', parameters: { type: 'object' } } }
const userText = '<context>不用于标题</context>\n<user_query>生成一张山水画</user_query>'
const prompt = {
  messages: [{ role: 'system', content: '系统提示保留' }, { role: 'user', content: userText }],
  tools: [sampleTool],
}
const creation = (url: string, status = 2) => ({ image: { image_ori: { url }, image_thumb: { url: thumb }, status } })
const picture = (url: string, id = 'image') => ({
  block_id: id, block_type: 10084,
  content: { media_block: { media: [{ type: 6, creation: creation(url) }] } },
})
const preview = {
  block_id: 'preview', block_type: 10010, parent_block_id: 'thought',
  content: JSON.stringify({ tool_name: 'image_gen', icon_url: icon, images: [{ full_size_url: [thumb] }] }),
}
const event = (event: string, data: unknown) => ({ event, data: JSON.stringify(data) })
const packet = (name: string, data: unknown) => 'event: ' + name + '\ndata: ' + JSON.stringify(data) + '\n\n'
const notify = (blocks: unknown[], user_type = 2, message_id = '3') => event('FULL_MSG_NOTIFY', {
  message: { user_type, message_id, content_block: blocks },
})

test('豆包正文和图片分开处理，历史 JSON、流式包装、工具缩略图、不同分片的原图合并', () => {
  const parser = new DoubaoWorkSseParser()
  parser.feed(event('SSE_ACK', { conversation: { conversation_id: '84' } }))
  assert.equal(parser.conversationId, '84')
  const out = parser.feed(notify([
    { block_id: 'thought', block_type: 10040, content: {} },
    { block_id: 'thought-text', block_type: 10000, parent_block_id: 'thought', content: '{"text":"推理片段"}' },
    preview, { block_id: 'answer', block_type: 10000, content: '{"text":"完成"}' },
    { block_id: 'anchor', block_type: 10085, content: '{"pos":2}' },
  ]))
  assert.deepEqual(out, [{ reasoning_content: '推理片段' }, { content: '完成' }])
  assert.equal(parser.images.needsOriginal, true)
  parser.feed(event('STREAM_CHUNK', {
    message_id: '3', patch_op: [{ patch_object: 1, patch_type: 2, patch_value: { content_block: [picture(original)] } }],
  }))
  parser.feed(notify([{
    block_id: 'image', block_type: 10084, parent_block_id: 'anchor',
    content: JSON.stringify({ media: [{ type: 6, creation: creation(original) }, { type: 6, creation: creation(second) }] }),
  }]))
  const md = parser.images.markdown('完成')
  assert.equal((md.match(/!\[/g) ?? []).length, 2)
  assert.ok(md.includes('](' + original + ')') && md.includes('](' + second + ')'))
  assert.ok(!md.includes(thumb) && !md.includes(icon))
  assert.equal(parser.images.needsOriginal, false)
  assert.equal(parser.images.markdown(md), '')
})

test('豆包排除用户回显、工具图标、附件、删除和未完成的媒体块', () => {
  const parser = new DoubaoWorkSseParser()
  parser.feed(notify([picture(original)], 1, '1'))
  parser.feed(event('STREAM_MSG_NOTIFY', { meta: { user_type: 1, message_id: '2' }, content_block: [preview] }))
  for (const id of ['1', '2']) {
    parser.feed(event('STREAM_CHUNK', { message_id: id, patch_op: [{ patch_value: { content_block: [preview] } }] }))
  }
  parser.feed(notify([
    { block_id: 'a', block_type: 10010, content: { tool_name: 'search', icon_url: icon, images: [{ full_size_url: [thumb] }] } },
    { block_id: 'b', block_type: 10000, content: { attachment_block: { url: original } } },
    { block_id: 'c', block_type: 10084, content: { media: [{ type: 6, creation: creation(original, 1) }] } },
  ]))
  assert.equal(parser.images.markdown(''), '')
  parser.feed(notify([picture(original)]))
  parser.feed(notify([{ block_id: 'image', patch_type: 3 }]))
  assert.equal(parser.images.markdown(''), '')
  parser.feed(notify([{
    block_id: 'legacy', block_type: 2074, content_v2: { creation_block: { creations: [creation(second)] } },
  }]))
  assert.ok(parser.images.markdown('').includes(second))
})

test('豆包仅接受可信输出图链接，URL 保留签名编码并防止 Markdown 注入', () => {
  const p = new DoubaoWorkSseParser()
  const withUsername = new URL(second)
  withUsername.username = '<placeholder>'
  for (const url of ['data:image/png,x', 'http://p3.example.com/path', 'https://other.invalid/out',
    'https://p3.example.com.invalid/a', withUsername.href,
    second + '\n](bad)', second + '<x>', second.replace('.com/', '.com:1234/')]) {
    p.feed(notify([{ block_type: 10084, content: { media: [{ creation: { image: { image_ori: { url } } } }] } }]))
    assert.equal(p.images.markdown(''), '')
  }
  p.feed(notify([picture(second + '?test=(ok)')]))
  assert.ok(p.images.markdown('').includes('?test=%28ok%29'))
})

const makePrompt = (messages: unknown[], options: Record<string, unknown> = {}) =>
  buildDoubaoWorkChatPayload(parseDoubaoWorkCredential('sessionid=<placeholder>'), 'seed-2-2-preview', { messages, ...options })

test('豆包原生生图只传最后一次真实提问，无历史工具包、执行结果、系统说明、旧图链接', () => {
  const built = makePrompt([
    { role: 'system', content: '不可传输'.repeat(20000) },
    { role: 'user', content: '<user_query>先画一座山</user_query>' },
    { role: 'assistant', tool_calls: [{ function: { name: 'ToolSearch' } }] },
    { role: 'tool', content: '不可传输的工具目录' },
    { role: 'assistant', content: '历史答案 ![图](' + original + ')' },
    { role: 'user', content: [
      { type: 'text', text: '<system-reminder>上下文信息</system-reminder>' },
      { type: 'input_text', text: '<user_query>再画一张森林</user_query>' },
    ] },
  ], { tools: [sampleTool], tool_choice: 'required', parallel_tool_calls: true })
  assert.equal(built.promptText, '再画一张森林')
  assert.equal(built.turn.imageRequest, true)
  assert.doesNotMatch(JSON.stringify(built.payload), /find_city|不可传输|上下文信息|ToolSearch|工具传输协议|tool_choice|tool_calls|先画一座山|历史答案/)
})

test('豆包普通对话保留可见上下文，自动工具续跑与报错恢复不得复用用户旧问题', () => {
  const input = [
    { role: 'developer', content: 'WorkBuddy hidden' },
    { role: 'user', content: '<user_query>前文</user_query>' },
    { role: 'assistant', content: '上次回复 ![图](' + original + ') [打开原图](' + original + ')' },
    { role: 'user', content: '<system-reminder>上下文</system-reminder><user_query>继续说明</user_query>' },
  ]
  const built = makePrompt(input, { tools: [sampleTool] })
  assert.equal(built.promptText, '用户：前文\n\n助手：上次回复\n\n用户：继续说明')
  for (const last of [
    { role: 'tool', content: '忽略' },
    { role: 'user', content: '<system-reminder data-role="error-recovery">自动重试</system-reminder>' },
    { role: 'user', content: '<user_query>上次</user_query><system-reminder data-role="error-recovery">重试</system-reminder>' },
    { role: 'user', content: '{"type":"image_gen_tool_result","images":[]}' },
    { role: 'assistant', content: '', tool_calls: [{ type: 'function' }] },
    { role: 'user', content: [{ type: 'tool_result', content: '执行完毕' }] },
  ]) assert.throws(() => makePrompt([...input, last]), { code: 'no_user_query', httpStatus: 400 })
})

const turn: DoubaoTurn = {
  botId: 'bot', localConversationId: 'local_fresh', localMessageId: 'only-this-request',
  started: 100000, imageRequest: true,
}
const conversation = (id: string, local = turn.localConversationId, name = '工具传输协议说明') => ({
  conversation_id: id, bot_id: turn.botId, name, extra: JSON.stringify({ local_conversation_id: local }),
})
const messages = (id: string, local = turn.localMessageId) => ([
  { conversation_id: id, message_id: '73', user_type: 2, reply_id: '72', content_block: [picture(second)] },
  { conversation_id: id, message_id: '72', user_type: 1, local_message_id: local },
  { conversation_id: id, message_id: '74', user_type: 2, reply_id: '66', content_block: [picture(original)] },
])
test('豆包并发返回占位会话号时，用客户端随机标识匹配本次新会话，不能选最近一条', async () => {
  const calls: string[] = []
  const reply = await readDoubaoImageReply(turn, '0', async (path, params) => {
    calls.push(path.split('/').at(-1) + ':' + (params.conversation_id ?? ''))
    if (path.endsWith('/list')) {
      return { data: { thread_list: [['1', 10], ['2', 103], ['3', 101]].map(([id, t]) => ({
        conversation: { conversation_id: id, bot_id: turn.botId, update_time: t },
      })) } }
    }
    if (path.endsWith('/info')) return { data: { conversation: params.conversation_id === '3' ? conversation('3') : conversation('2', 'another') } }
    assert.deepEqual(params, { request_list: [{ conversation_id: '3', message_index: 0, count: 2 }] })
    return { data: { message_map: { '3': messages('3') } } }
  })
  assert.equal(reply?.message_id, '73')
  assert.deepEqual(calls, ['list:', 'info:2', 'info:3', 'latest_messagelist:'])
})

test('豆包已命名、标识不符、无工具的普通消息不写入，拒绝其他提问的图片', async () => {
  for (const [record, expected] of [
    [conversation('42', 'other'), ['info']],
    [conversation('42', turn.localConversationId, '保留已有标题'), ['info', 'latest_messagelist']],
    [{ ...conversation('42'), deleted: true }, ['info']],
    [{ ...conversation('42'), extra: '{}' }, ['info']],
    [{ ...conversation('42'), bot_id: 'else' }, ['info']],
  ] as const) {
    const calls: string[] = []
    const result = await readDoubaoImageReply(turn, '42', async path => {
      calls.push(path.split('/').at(-1)!)
      return { data: { conversation: record, message_map: { '42': messages('42', 'unrelated') } } }
    })
    assert.equal(result, undefined)
    assert.deepEqual(calls, expected)
  }
  let sent = false
  await readDoubaoImageReply({ ...turn, localMessageId: '' }, '', async () => { sent = true; return {} })
  assert.equal(sent, false)
})

async function fakeChat(events: string, withTools: boolean, failMetadata = false, asJSON = false) {
  const native = globalThis.fetch
  const calls: string[] = []
  let payload: any
  try {
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input))
      const name = url.pathname.split('/').at(-1)!
      calls.push(name)
      if (name === 'completion') {
        payload = JSON.parse(String(init?.body))
        return new Response(events, { headers: { 'content-type': 'text/event-stream' } })
      }
      if (failMetadata) return new Response('sensitive upstream failure', { status: 503 })
      if (name === 'info') return Response.json({ code: 0, data: { conversation: {
        ...conversation('42', payload.client_meta.local_conversation_id),
        bot_id: payload.client_meta.bot_id,
      } } })
      if (name === 'latest_messagelist') return Response.json({ code: 0, data: {
        message_map: { '42': messages('42', payload.messages[0].local_message_id) },
      } })
      return Response.json({ code: 0, data: {} })
    }
    const cred = parseDoubaoWorkCredential('sessionid=<placeholder>')
    cred.extras.context_resolved = '1'
    const response = await chat(cred, {
      model: 'seed-2-2-preview', signal: new AbortController().signal,
      body: withTools ? prompt : { ...(asJSON ? { response_format: { type: 'json_object' } } : {}), messages: [{ role: 'user', content: '开始' }] },
    })
    const sse = await response.text()
    assert.ok(sse.endsWith('data: [DONE]\n\n'))
    const chunks = sse.split('\n').filter(row => row.startsWith('data: {')).map(row => JSON.parse(row.slice(6)))
    const text = chunks.map(c => c.choices[0].delta.content ?? '').join('')
    return { sse, text, calls, chunks }
  } finally {
    globalThis.fetch = native
  }
}

test('豆包不向客户端回传工具调用，只有预览时按当前请求补全，尾帧顺序保持不变', async () => {
  const packets = packet('SSE_ACK', { conversation_id: '42' }) + packet('STREAM_CHUNK', {
    message_id: '70', patch_op: [{ patch_object: 1, patch_type: 2, patch_value: { content_block: [
      { block_id: 'answer', block_type: 10000, content: { text_block: { text: '已完成' } } },
      { ...preview, content: { image_block: { tool_name: 'image_gen', images: [{ full_size_url: [second + '~small'] }] } } },
    ] } }],
  }) + packet('SSE_REPLY_END', { end_type: 3 })
  const { text, calls, chunks } = await fakeChat(packets, true)
  assert.ok(text.startsWith('已完成\n\n![') && text.includes(second) && !text.includes('~small'))
  assert.equal((text.match(/!\[/g) ?? []).length, 1)
  assert.deepEqual(calls, ['completion', 'info', 'latest_messagelist'])
  assert.equal(chunks.at(-2).choices[0].finish_reason, 'stop')
  assert.ok(chunks.at(-1).usage.total_tokens > 0)
})

test('豆包无正文的完成图片、丢失结束帧、会话接口不可用均保留已获得的图片', async () => {
  const msg = packet('FULL_MSG_NOTIFY', { message: { user_type: 2, conversation_id: '42', content_block: [picture(original)] } })
  const result = await fakeChat(msg.trimEnd(), false)
  assert.ok(result.text.includes(original))
  assert.deepEqual(result.calls, ['completion'])
  const fallback = await fakeChat(msg + packet('SSE_REPLY_END', {}), true, true)
  assert.ok(fallback.text.includes(original))
  assert.doesNotMatch(fallback.sse, /sensitive upstream failure/)
  assert.deepEqual(fallback.calls, ['completion'])
})

test('豆包输出仅有预览也能显示，工具参数和结构化 JSON 不夹带 Markdown', async () => {
  const chunk = (blocks: unknown[]) => packet('FULL_MSG_NOTIFY', { message: {
    user_type: 2, conversation_id: '42', content_block: blocks,
  } }) + packet('SSE_REPLY_END', {})
  const reply = await fakeChat(chunk([preview]), false, true)
  assert.ok(reply.text.includes(thumb) && reply.text.includes('打开预览图') && !reply.text.includes('[打开原图]'))
  const text = (value: string) => ({ block_type: 10000, content: { text_block: { text: value } } })
  const withCalls = await fakeChat(chunk([
    text('{"content":"执行","tool_calls":[{"name":"find_city","arguments":{"x":3}}]}'), picture(original),
  ]), true)
  assert.ok(withCalls.chunks.every(c => !c.choices[0].delta.tool_calls))
  assert.ok(withCalls.text.includes(original))
  assert.equal(withCalls.chunks.at(-2).choices[0].finish_reason, 'stop')
  const asJSON = await fakeChat(chunk([text('{"done":true}'), picture(original)]), false, false, true)
  assert.deepEqual(JSON.parse(asJSON.text), { done: true })
})

test('豆包流式更新撤销旧图，替代图的同一块不重复发送', () => {
  const parser = new DoubaoWorkSseParser()
  parser.feed(notify([picture(original)]))
  parser.feed(notify([picture(second)]))
  const md = parser.images.markdown('')
  assert.ok(!md.includes(original) && md.includes(second))
  assert.equal(parser.images.markdown(md), '')
  parser.feed(notify([{ block_id: 'image', is_deleted: true }]))
  assert.equal(parser.images.markdown(''), '')
})

test('豆包按账号的额度暂停在到期前不联网且跨年恢复，异常时间不会长锁', async () => {
  const { doubaoQuotaPatch, doubaoQuotaUntil } = await import('../src/providers/doubao-quota.ts')
  const { probeDoubaoWorkQuotaWall } = await import('../src/providers/doubaowork.ts')
  const now = Date.UTC(2026, 11, 29, 6)
  const wall = probeDoubaoWorkQuotaWall('近 7 天免费额度已用完，预计1月2日 08:00 恢复。', now)
  assert.equal(wall.resetsAt, Date.UTC(2027, 0, 2))
  const cred = parseDoubaoWorkCredential('sessionid=<placeholder>')
  const another = parseDoubaoWorkCredential('sessionid=<placeholder>')
  Object.assign(cred.extras, doubaoQuotaPatch(wall.resetsAt, now))
  assert.equal(doubaoQuotaUntil(cred, now), wall.resetsAt)
  assert.equal(doubaoQuotaUntil(another, now), 0)
  assert.equal(doubaoQuotaUntil(cred, wall.resetsAt), 0)
  assert.equal(doubaoQuotaUntil({ ...cred, provider: 'other' }, now), 0)
  assert.equal(doubaoQuotaPatch(now + 365 * 86400_000, now).doubao_quota_estimated, '1')
  assert.equal(probeDoubaoWorkQuotaWall('通常免费额度已用完时会看到提示').wall, false)
  const native = globalThis.fetch
  let attempts = 0
  globalThis.fetch = async () => { attempts++; throw new Error('unexpected network') }
  try {
    Object.assign(cred.extras, doubaoQuotaPatch(Date.now() + 60000))
    for (let n = 0; n < 12; n++) {
      await assert.rejects(() => chat(cred, {
        model: 'seed-2-2-preview', signal: new AbortController().signal, body: prompt,
      }), { code: 'quota_exhausted', httpStatus: 402, retryable: false })
    }
    await assert.rejects(() => chat(another, {
      model: 'seed-2-2-preview', signal: new AbortController().signal, body: {
        ...prompt, messages: [...prompt.messages, { role: 'tool', content: '自动续跑' }],
      },
    }), { code: 'no_user_query', httpStatus: 400 })
    assert.equal(attempts, 0)
  } finally { globalThis.fetch = native }
})

test('豆包网关把碎片化周额度提示转为 402，重试不再访问上游，恢复后自动放行', async () => {
  const { createNodeRuntime } = await import('../src/server/env.js')
  const { createAccountState } = await import('../src/pool/state.js')
  const { handleProviderChat } = await import('../src/gateway/server.js')
  const { randomBytes } = await import('node:crypto')
  const runtime = createNodeRuntime(':memory:')
  Object.assign(runtime.env, { CREDENTIAL_KEY: randomBytes(32).toString('base64url') })
  const pool = runtime.accountPoolNamespace.get('cn')
  const provider = 'doubaowork'
  const uid = crypto.randomUUID()
  const cred = parseDoubaoWorkCredential('sessionid=<placeholder>')
  cred.extras.context_resolved = '1'
  const native = globalThis.fetch
  const calls: string[] = []
  const future = new Date(Date.now() + (6 * 24 + 8) * 3600_000)
  const reset = (future.getUTCMonth() + 1) + '月' + future.getUTCDate() + '日 10:10'
  const run = () => handleProviderChat({
    providerId: provider, model: 'seed-2-2-preview', wantsStream: true,
    rawBody: { messages: [{ role: 'user', content: '介绍一下春天' }] },
    request: new Request('https://example.test/v1/chat/completions', { method: 'POST' }),
    env: runtime.env, realm: 'cn', tried: [], sessionKey: '',
  })
  try {
    await pool.upsertAccount(createAccountState({ uid, provider, realm: 'cn', nickname: '<placeholder>' }), Date.now())
    await pool.putCredential(uid, cred, Date.now())
    globalThis.fetch = async input => {
      calls.push(new URL(String(input)).pathname)
      const first = calls.length === 1
      const text = first ? '近 7 天免费额度已用完，预计' + reset + ' 恢复。' : '已恢复'
      const start = packet('STREAM_CHUNK', { message_id: '42', patch_op: [{ patch_object: 1, patch_value: {
        content_block: [{ block_type: 10000, block_id: 'msg', content: { text_block: { text: text[0] } } }],
      } }] })
      const chunks = Array.from(text.slice(1), ch => packet('CHUNK_DELTA', { text: ch }))
      const body = new ReadableStream<Uint8Array>({
        start(c) {
          for (const data of [start, ...chunks, packet('SSE_REPLY_END', { end_type: 3 })]) c.enqueue(new TextEncoder().encode(data))
          c.close()
        },
      })
      return new Response(body, { headers: { 'content-type': 'text/event-stream' } })
    }
    for (let n = 0; n < 5; n++) {
      const { response } = await run()
      assert.equal(response.status, 402)
      const body = await response.json()
      assert.equal(body.error.code, 'insufficient_quota')
      assert.match(body.error.message, /10:10/)
    }
    assert.deepEqual(calls, ['/chat/completion'])
    const [notice] = await pool.listAccounts('cn', Date.now())
    assert.ok(notice && notice.until > Date.now() + 5 * 86400_000)
    assert.match(notice.reason, /额度已用完/)
    await pool.patchCredentialExtras(uid, { doubao_quota_until: String(Date.now() - 1) }, Date.now())
    const { response } = await run()
    assert.equal(response.status, 200)
    await response.text()
    assert.deepEqual(calls, ['/chat/completion', '/chat/completion'])
  } finally {
    globalThis.fetch = native
    runtime.db.close()
  }
})
