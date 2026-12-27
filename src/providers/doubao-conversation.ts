import { doubaoFields } from './doubao-images.js'

type Fields = Record<string, unknown>
type Post = (path: string, body: Fields) => Promise<Fields>

export interface DoubaoTurn {
  botId: string
  localConversationId: string
  localMessageId: string
  started: number
  title: string
  imageRequest: boolean
}

/** 提取 WorkBuddy 的实际提问。此处只生成会话元数据，发送给模型的系统指令和工具定义保持原样。 */
export function describeDoubaoTurn(text: string, hasToolPrompt: boolean): Pick<DoubaoTurn, 'title' | 'imageRequest'> {
  const tag = '<user_query>'
  const start = text.lastIndexOf(tag)
  const end = text.indexOf('</user_query>', start + tag.length)
  const query = (start >= 0 && end > start ? text.slice(start + tag.length, end) : text).trim()
  const imageRequest = /(?:生成|生图|画|绘|制作|做|出|改|重[画绘]|换).{0,24}(?:[张幅图画照]|头像|壁纸|海报|插图)|^(?:请|帮我|给我|再)*画|(?:draw|paint)\b|(?:create|generate|make|render).{0,36}(?:image|photo|picture|illustration|artwork)/i.test(query.slice(0, 480))
  const first = query.split(/[\r\n]/, 1)[0]?.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim() ?? ''
  // 不从 XML 上下文、工具日志或明显包含凭据/本机路径的文字生成侧栏标题。
  const unsafe = /^(?:[<[{]|工具传输协议|系统指令|可用工具|tool_calls)|https?:\/\/|[a-z]:[\\/]|(?:\/Users\/|\/home\/)|[\w.+-]+@[\w.-]+|(?:bearer\s|sk-|[a-z0-9_-]{24,}|(?:密钥|密码|token|cookie|api[_ -]?key)\s*[:=：])/i
  const title = hasToolPrompt && first && !unsafe.test(first) ? Array.from(first.slice(0, 128)).slice(0, 28).join('').trim() : ''
  return { title, imageRequest }
}

function conversationId(value: unknown): string {
  return typeof value === 'string' && /^[1-9]\d{0,23}$/.test(value) ? value : ''
}

export function readDoubaoConversationId(data: Fields): string {
  for (const obj of [data, data.conversation, data.meta, data.message, data.ack, data.conversation_ack]) {
    const id = conversationId(doubaoFields(obj).conversation_id)
    if (id) return id
  }
  return ''
}

async function lookup(turn: DoubaoTurn, streamId: string, post: Post): Promise<Fields | undefined> {
  let ids = [conversationId(streamId)].filter(Boolean)
  if (!ids.length) {
    // 某些流始终回显 "0"。时间只用于缩小候选范围，绝不按“最近一条”猜测归属。
    const response = await post('/samantha/im/conversation/list', { batch_size: 6 })
    const threads = doubaoFields(response.data).thread_list
    if (!Array.isArray(threads)) return
    ids = threads.map(row => doubaoFields(doubaoFields(row).conversation))
      .filter(row => row.bot_id === turn.botId && Number(row.update_time) * 1000 >= turn.started - 5000)
      .map(row => conversationId(row.conversation_id)).filter(Boolean).slice(0, 3)
  }
  for (const id of ids) {
    const info = await post('/alice/conversation/info', { conversation_id: id, bot_id: turn.botId })
    const record = doubaoFields(doubaoFields(info.data).conversation)
    if (record.conversation_id !== id || record.bot_id !== turn.botId || record.deleted) continue
    if (doubaoFields(record.extra).local_conversation_id === turn.localConversationId) return record
  }
  return
}

async function readReply(turn: DoubaoTurn, id: string, post: Post): Promise<Fields | undefined> {
  const response = await post('/alice/conversation/latest_messagelist', {
    request_list: [{ conversation_id: id, message_index: 0, count: 2 }],
  })
  const entries = doubaoFields(doubaoFields(response.data).message_map)[id]
  if (!Array.isArray(entries)) return
  const messages = entries.map(doubaoFields).filter(m => m.conversation_id === id)
  const question = messages.find(m => Number(m.user_type) === 1 && m.local_message_id === turn.localMessageId)
  if (!question || !conversationId(question.message_id)) return
  return messages.find(m => Number(m.user_type) === 2 && m.reply_id === question.message_id)
}

/** 只处理本请求新建且已核实的会话。两个可选操作互不依赖，失败不破坏已成功的流。 */
export async function finishDoubaoTurn(
  turn: DoubaoTurn, streamId: string, needPicture: boolean, post: Post,
): Promise<Fields | undefined> {
  if ((!turn.title && !needPicture) || !turn.localConversationId || !turn.localMessageId) return
  const conversation = await lookup(turn, streamId, post)
  if (!conversation) return
  const id = conversationId(conversation.conversation_id)
  const name = typeof conversation.name === 'string' ? conversation.name.trim() : undefined
  const rename = turn.title && name !== undefined && /^(?:工具传输协议(?:说明|介绍|详解|解析|规范)?)?$/.test(name)
  const [image, title] = await Promise.allSettled([
    needPicture ? readReply(turn, id, post) : undefined,
    rename ? post('/alice/conversation/update', { conversation_id: id, bot_id: turn.botId, name: turn.title }) : undefined,
  ])
  if (title.status === 'rejected') console.warn('[doubaowork] 更新本次会话标题失败')
  if (image.status === 'rejected') console.warn('[doubaowork] 读取本次生成图片失败')
  return image.status === 'fulfilled' ? image.value : undefined
}
