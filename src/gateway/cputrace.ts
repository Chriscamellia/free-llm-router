/**
 * 请求级 CPU 追踪 + 流式**合并写出**（排查/缓解 503 · 1102「Worker exceeded resource limits」）。
 *
 * ## 背景（2026-12-11 线上实测）
 *
 * Workers Free 计划每次调用只有 **10 ms CPU**。云端实例在流式长回答上会被平台掐断
 * （面板表现为 503 / error 1102；流已开始时表现为「输出到一半没有 finish、没有 [DONE]」）。
 * 逐帧的 JS 处理本身很轻（见 `stream.ts` 的实测数据），**真正的开销在「每一帧一次
 * 网络写出」**：每次 `controller.enqueue` 一个几百字节的小块，运行时都要单独做一次
 * HTTP/2 分帧 + TLS 加密 + 系统调用。3000 帧就是 3000 次小写出。
 *
 * ## 两件事
 *
 * 1. **合并写出**（`batchMs > 0` 时生效）：帧先进内存缓冲，满 32 KiB 或每隔 `batchMs`
 *    毫秒合并成**一次** `enqueue`。慢速输出（每帧间隔 > `batchMs`）延迟最多增加 `batchMs`；
 *    快速输出则几乎无感（本来就来得快）。`batchMs = 0` 时逐帧写出，行为与改动前**完全一致**。
 * 2. **分段计时**（请求头 `x-flr-trace: 1` 时生效）：把各阶段耗时放进响应头 `x-flr-trace`，
 *    流式过程中每隔若干帧输出一条 SSE 注释（`: flr-trace ...`）—— 即使 Worker 随后被掐断，
 *    客户端也已经收到了掐断前的数据，可以据此判断瓶颈在请求准备还是流传输。
 *
 * ⚠️ 模块级状态在同一 isolate 内会被并发请求共享：计时只用于诊断（按请求头开启），
 *    并发时数字可能有少量串扰；`batchMs` 在流开始时即被读成局部常量，不受后续请求影响。
 */

/** 单次请求的诊断状态。 */
interface TraceState {
  /** 是否输出分段计时（请求头 `x-flr-trace` 存在时为 true）。 */
  trace: boolean
  /** 流式合并写出窗口（毫秒）；0 = 关闭（逐帧写出）。 */
  batchMs: number
  /** 各阶段耗时：`[名称, 毫秒]`。 */
  marks: Array<[string, number]>
  /** 流式阶段累计。 */
  stream: { chunks: number; frames: number; jsMs: number; startAt: number; lastAt: number; lastFrames: number }
}

let current: TraceState | undefined

/** 默认合并窗口（毫秒）。0 = 关闭。请求头 `x-flr-batch` 可覆盖（诊断用）。 */
let defaultBatchMs = 0

/** 设置默认合并窗口（部署时按需调整；单测用）。 */
export function setDefaultBatchMs(ms: number): void {
  defaultBatchMs = Number.isFinite(ms) && ms > 0 ? Math.min(ms, 500) : 0
}

function parseBatchMs(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 500) : undefined
}

/**
 * 请求入口调用：按请求头决定本次的合并窗口与是否计时。
 *
 * @returns 本次请求生效的合并窗口（毫秒，0 = 逐帧写出）
 */
export function traceStart(request: Request): number {
  const headerBatch = parseBatchMs(request.headers.get('x-flr-batch'))
  const batchMs = headerBatch ?? defaultBatchMs
  if (request.headers.get('x-flr-trace') === null && headerBatch === undefined && batchMs === 0) {
    current = undefined
    return 0
  }
  current = {
    trace: request.headers.get('x-flr-trace') !== null,
    batchMs,
    marks: [],
    stream: { chunks: 0, frames: 0, jsMs: 0, startAt: 0, lastAt: 0, lastFrames: 0 },
  }
  return batchMs
}

/** 请求结束时清掉引用（避免长时间持有）。 */
export function traceEnd(): void {
  current = undefined
}

/**
 * 给响应加上分段计时头（仅诊断请求）。**body 引用原样透传** —— 不读取、不缓冲、不包装流。
 * 未开启计时时原样返回同一个 Response 对象。
 */
export function traceWrap(response: Response): Response {
  const header = traceHeader()
  if (header === '') return response
  const headers = new Headers(response.headers)
  headers.set('x-flr-trace', header)
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

/** 记一个已测得的阶段耗时（未开启计时时空操作）。 */
export function traceAdd(name: string, ms: number): void {
  if (current !== undefined && current.trace) current.marks.push([name, ms])
}

/** 给一段**同步**代码计时。 */
export function traceSync<T>(name: string, fn: () => T): T {
  if (current === undefined || !current.trace) return fn()
  const t = performance.now()
  try {
    return fn()
  } finally {
    current.marks.push([name, performance.now() - t])
  }
}

/** 给一段**异步**代码计时（含其中的 I/O 等待 —— 是墙钟时间，不是纯 CPU）。 */
export async function traceAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
  // await 期间另一并发请求可能更换或清空 current，计时只能回写原请求的状态。
  const state = current
  if (state === undefined || !state.trace) return await fn()
  const t = performance.now()
  try {
    return await fn()
  } finally {
    state.marks.push([name, performance.now() - t])
  }
}

/** 响应头用的分段计时串（未开启或没有数据时返回空串）。 */
export function traceHeader(): string {
  if (current === undefined || !current.trace) return ''
  const total = current.marks.reduce((sum, [, ms]) => sum + ms, 0)
  const body = current.marks.map(([name, ms]) => `${name}=${ms.toFixed(2)}`).join(';')
  return body === '' ? '' : `${body};total=${total.toFixed(2)}`
}

/** 本次请求生效的流式合并窗口（毫秒；0 = 逐帧写出）。 */
export function traceBatchMs(): number {
  return current === undefined ? 0 : current.batchMs
}

/** 是否开启了分段计时。 */
export function traceActive(): boolean {
  return current !== undefined && current.trace
}

/**
 * 流式阶段：累计一次「读上游 + 处理」的 JS 耗时，并按需返回一条 SSE 注释用于向客户端汇报进度。
 *
 * @returns 需要写给客户端的注释行（不含换行），或 undefined
 */
export function traceStream(jsMs: number, interval = 25): string | undefined {
  const s = current?.stream
  if (current === undefined || !current.trace || s === undefined) return undefined
  s.chunks += 1
  s.jsMs += jsMs
  if (s.startAt === 0) s.startAt = performance.now()
  s.lastAt = performance.now()
  const due = s.frames - s.lastFrames >= interval
  if (!due) return undefined
  s.lastFrames = s.frames
  return `: flr-trace frames=${s.frames} chunks=${s.chunks} js=${s.jsMs.toFixed(2)}ms wall=${(s.lastAt - s.startAt).toFixed(0)}ms`
}

/** 流式阶段：帧计数 +1。 */
export function traceFrame(): void {
  if (current !== undefined && current.trace) current.stream.frames += 1
}
