/** 豆包的同一张图可先以工具预览出现，随后在最终媒体块里交付原图。 */
type Fields = Record<string, unknown>

export function doubaoFields(value: unknown): Fields {
  if (typeof value === 'string' && value.trimStart().startsWith('{')) {
    try { value = JSON.parse(value) } catch { return {} }
  }
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Fields : {}
}

interface Picture {
  url: string
  key: string
  rank: number
}

// 只识别上游输出图片的 CDN。签名留在给调用方的链接内，不代取图片、不转发凭据。
export const DOUBAO_IMAGE_HOST = /^p\d+-flow-imagex(?:-sign)?\.byteimg\.com$/i

function picture(value: unknown, rank: number): Picture | undefined {
  if (typeof value !== 'string' || value.length > 8192 || /[\s<>"\\\p{Cc}\p{Cf}]/u.test(value)) return
  try {
    const u = new URL(value)
    if (u.protocol !== 'https:' || !value.startsWith(u.origin + '/') || !DOUBAO_IMAGE_HOST.test(u.hostname)
      || u.username || u.password || u.port || u.hash || u.pathname.length < 2) return
    // 同一对象的不同裁剪尺寸、分片域名及签名共用对象路径。
    const key = u.pathname.split('~')[0]!
    if (key.length < 2) return
    return { url: value, key, rank }
  } catch { return }
}

function firstPicture(input: unknown, rank: number): Picture | undefined {
  for (const item of Array.isArray(input) ? input : [input]) {
    const found = picture(typeof item === 'string' ? item : doubaoFields(item).url, rank)
    if (found) return found
  }
  return
}

function putCreation(images: Picture[], item: unknown): void {
  const creation = doubaoFields(item)
  const image = doubaoFields(creation.image)
  if (image.status != null && Number(image.status) !== 2) return
  const pic = firstPicture(image.image_ori, 3) ?? firstPicture(image.image_preview, 2)
    ?? firstPicture(image.image_thumb, 1)
  if (pic) images.push(pic)
}

function readImages(content: Fields, type: number, images: Picture[]): boolean {
  let hint = content.tool_name === 'image_gen'
  if ((type === 10084 || type === 2074) && Array.isArray(content.media)) {
    for (const item of content.media) {
      const media = doubaoFields(item)
      if (media.type != null && Number(media.type) !== 6) continue
      if (doubaoFields(media.creation).image) hint = true
      putCreation(images, media.creation)
    }
  }
  if (Array.isArray(content.creations) && (type === 2074 || type === 10084)) {
    for (const item of content.creations) {
      if (doubaoFields(item).image) hint = true
      putCreation(images, item)
    }
  }
  if (type === 10010 && content.tool_name === 'image_gen' && Array.isArray(content.images)) {
    for (const item of content.images) {
      const p = doubaoFields(item)
      const pic = firstPicture(p.full_size_url, 1) ?? firstPicture(p.thumb_url, 1)
      if (pic) images.push(pic)
    }
  }
  return hint
}

/** 只在流结束后输出图片，避免提前发送缩略图，或把 Markdown 拼进工具参数。 */
export class DoubaoImages {
  private readonly blocks = new Map<string, Picture[]>()

  delete(key: string): void {
    this.blocks.delete(key)
  }

  observe(key: string, type: number, block: Fields, append = false): void {
    if (type !== 10084 && type !== 10010 && type !== 2074) {
      this.delete(key)
      return
    }
    const images: Picture[] = []
    let hint = false
    for (const raw of [block.content, block.content_v2]) {
      const obj = doubaoFields(raw)
      // 流式消息有一层类型包装，持久化的 content 则是 JSON 字符串。
      for (const [name, value] of Object.entries(obj)) {
        if (name.endsWith('_block')) hint = readImages(doubaoFields(value), type, images) || hint
      }
      hint = readImages(obj, type, images) || hint
    }
    if (append && this.blocks.has(key)) {
      if (images.length) this.blocks.set(key, [...this.blocks.get(key)!, ...images].slice(-64))
    } else if (hint || images.length) {
      this.blocks.set(key, images)
    } else if (block.content != null || block.content_v2) {
      this.delete(key)
    }
  }

  get indicated(): boolean { return this.blocks.size > 0 }

  private best(): Picture[] {
    const found = new Map<string, Picture>()
    for (const items of this.blocks.values()) {
      for (const item of items) {
        if ((found.get(item.key)?.rank ?? 0) <= item.rank) found.set(item.key, item)
      }
    }
    return [...found.values()]
  }

  get needsOriginal(): boolean {
    const images = this.best()
    return !images.length || images.some(pic => pic.rank < 3)
  }

  markdown(text: string): string {
    const out: string[] = []
    for (const { url, rank } of this.best()) {
      const safe = url.replaceAll('(', '%28').replaceAll(')', '%29')
      if (text.includes('](' + safe + ')') || text.includes('](<' + safe + '>)')) continue
      const label = rank === 3 ? '打开原图' : '打开预览图'
      out.push('![豆包生成图片 ' + (out.length + 1) + '](' + safe + ')\n\n[' + label + '](' + safe + ')')
    }
    return out.length ? '\n\n' + out.join('\n\n') + '\n' : ''
  }
}
