import { after, mock, test } from 'node:test'
import { DOUBAO_IMAGE_HOST } from '../src/providers/doubao-images.ts'
import assert from 'node:assert/strict'
import { describeDoubaoTurn, finishDoubaoTurn, type DoubaoTurn } from '../src/providers/doubao-conversation.ts'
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

test('豆包工具及系统提示保持原样，标题仅取实际用户问题，忽略工具结果和敏感上下文', () => {
  const built = buildDoubaoWorkChatPayload(parseDoubaoWorkCredential('sessionid=<placeholder>'), 'seed-2-2-preview', {
    ...prompt, messages: [...prompt.messages, { role: 'tool', content: '不应成为标题' }],
  })
  assert.equal(built.turn.title, '生成一张山水画')
  assert.ok(built.turn.imageRequest)
  assert.ok(built.promptText.startsWith('工具传输协议'))
  for (const field of ['find_city', '系统提示保留', userText, '不应成为标题']) assert.ok(built.promptText.includes(field))
  assert.equal(describeDoubaoTurn('只聊天', false).title, '')
  for (const text of ['<project_context>private</project_context>', '密码：<placeholder>', '访问 https://example.invalid/']) {
    assert.equal(describeDoubaoTurn(text, true).title, '')
  }
  assert.equal(Array.from(describeDoubaoTurn('风景'.repeat(40), true).title).length, 28)
})

const turn: DoubaoTurn = {
  botId: 'bot', localConversationId: 'local_fresh', localMessageId: 'only-this-request',
  started: 100000, title: '绘制示意图', imageRequest: true,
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
  const reply = await finishDoubaoTurn(turn, '0', true, async (path, params) => {
    calls.push(path.split('/').at(-1) + ':' + (params.conversation_id ?? ''))
    if (path.endsWith('/list')) {
      return { data: { thread_list: [['1', 10], ['2', 103], ['3', 101]].map(([id, t]) => ({
        conversation: { conversation_id: id, bot_id: turn.botId, update_time: t },
      })) } }
    }
    if (path.endsWith('/info')) return { data: { conversation: params.conversation_id === '3' ? conversation('3') : conversation('2', 'another') } }
    if (path.endsWith('/update')) {
      assert.deepEqual(params, { bot_id: 'bot', conversation_id: '3', name: '绘制示意图' })
      calls.push('renamed')
      return {}
    }
    assert.deepEqual(params, { request_list: [{ conversation_id: '3', message_index: 0, count: 2 }] })
    return { data: { message_map: { '3': messages('3') } } }
  })
  assert.equal(reply?.message_id, '73')
  assert.deepEqual(calls, ['list:', 'info:2', 'info:3', 'latest_messagelist:', 'update:3', 'renamed'])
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
    const result = await finishDoubaoTurn(turn, '42', true, async path => {
      calls.push(path.split('/').at(-1)!)
      return { data: { conversation: record, message_map: { '42': messages('42', 'unrelated') } } }
    })
    assert.equal(result, undefined)
    assert.deepEqual(calls, expected)
  }
  let sent = false
  await finishDoubaoTurn({ ...turn, title: '' }, '', false, async () => { sent = true; return {} })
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

test('豆包带工具回复先解 JSON 再回图，只有预览时按当前请求补全，尾帧顺序保持不变', async () => {
  const packets = packet('SSE_ACK', { conversation_id: '42' }) + packet('STREAM_CHUNK', {
    message_id: '70', patch_op: [{ patch_object: 1, patch_type: 2, patch_value: { content_block: [
      { block_id: 'answer', block_type: 10000, content: { text_block: { text: '{"content":"已完成"}' } } },
      { ...preview, content: { image_block: { tool_name: 'image_gen', images: [{ full_size_url: [second + '~small'] }] } } },
    ] } }],
  }) + packet('SSE_REPLY_END', { end_type: 3 })
  const { text, calls, chunks } = await fakeChat(packets, true)
  assert.ok(text.startsWith('已完成\n\n![') && text.includes(second) && !text.includes('~small'))
  assert.equal((text.match(/!\[/g) ?? []).length, 1)
  assert.deepEqual(calls, ['completion', 'info', 'latest_messagelist', 'update'])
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
  assert.deepEqual(fallback.calls, ['completion', 'info'])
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
  const call = withCalls.chunks.find(c => c.choices[0].delta.tool_calls)?.choices[0].delta.tool_calls[0]
  assert.equal(call.function.name, 'find_city')
  assert.deepEqual(JSON.parse(call.function.arguments), { x: 3 })
  assert.ok(withCalls.text.includes(original) && withCalls.text.startsWith('执行'))
  assert.equal(withCalls.chunks.at(-2).choices[0].finish_reason, 'tool_calls')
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
