import { doubaoFields } from './doubao-images.js'

type Fields = Record<string, unknown>
type Post = (path: string, body: Fields) => Promise<Fields>

export interface DoubaoTurn {
  botId: string
  localConversationId: string
  localMessageId: string
  started: number
  imageRequest: boolean
}

export function isDoubaoImageRequest(query: string): boolean {
  return /(?:生成|画|绘|制作|做|出|改|换|来).{0,24}(?:[张幅图画照]|头像|壁纸|海报|插图)|生图|^(?:请|帮我|给我|再)*画|(?:draw|paint)\b|(?:create|generate|make|render).{0,36}(?:image|photo|picture|illustration|artwork)/i.test(query.slice(0, 480))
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

// 只读本次请求的生成图，永远不改名、不写历史、不按最新一条猜测归属。
export async function readDoubaoImageReply(
  turn: DoubaoTurn, streamId: string, post: Post,
): Promise<Fields | undefined> {
  if (!turn.localConversationId || !turn.localMessageId) return
  const conversation = await lookup(turn, streamId, post)
  if (!conversation) return
  return readReply(turn, conversationId(conversation.conversation_id), post)
}
