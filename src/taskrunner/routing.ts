/**
 * 「账号 → 该跑哪个任务计划」的判定（**纯函数**，不依赖 DO / 网络）。
 *
 * ## 为什么单独一个文件
 *
 * 这条判定同时被四处用到：任务中心的「执行每日任务」、定时调度、
 * 手动触发（`/admin/tasks/run` 与 `/admin/tasks/start`）。此前它内联在
 * `src/index.ts` 里，只区分「国际版 / 其它」两种情况 ——
 * 于是 Croli 这类供应商的账号被派去跑国内版 WorkBuddy 协议的 `daily` 计划，
 * 三步全部鉴权失败，而面板上看不出原因。
 *
 * 抽成纯函数后可以被单测直接钉住每一条路由规则。
 *
 * ## 三类账号，三条路
 *
 * | 账号 | 判据 | 计划 |
 * |---|---|---|
 * | 国际版（workbuddy.ai） | `provider === 'workbuddy'` 且在 `global` 分片 | `intlDaily`（网页端活跃打卡） |
 * | 其它供应商（Croli、Qoder、Cline…） | 既不是默认供应商，也不是国际版 | `providerDaily`（供应商通用签到 + 余额） |
 * | 国内版 WorkBuddy | 其余（含升级前存成 `provider: 'workbuddy'` 的老账号） | 调用方请求的计划，原样 |
 */

import { DEFAULT_PROVIDER } from '../providers/index.js'
import { WORKBUDDY_INTL } from '../providers/buddy.js'
import type { PlanName } from './plans.js'

/** 判定路由所需的账号字段（`AccountState` 的子集）。 */
export interface RoutingAccount {
  /** 账号的供应商标识；缺省（升级前的老账号）即默认供应商。 */
  provider?: string
  /** 账号所在的凭据分片。 */
  realm: string
}

/**
 * 是否国际版 workbuddy.ai 账号。
 *
 * ⚠️ 必须同时看 realm：升级前的老账号状态缺省 `provider: 'workbuddy'`
 *（`pool/state.ts::createAccountState`），它们其实是 cn 分片里的国内版账号。
 */
export function isIntlWorkbuddy(account: RoutingAccount): boolean {
  return account.provider === WORKBUDDY_INTL.id && account.realm === 'global'
}

/**
 * 是否 WorkBuddy 家族（国内版 buddy / 国际版 / 升级前的国内版老账号）。
 *
 * 只有这一家族的账号才有「任务列表、成长任务、活动」这些专用协议；
 * 其它供应商一律走 `providerDaily`。
 */
export function isWorkbuddyFamily(account: RoutingAccount): boolean {
  const id = account.provider ?? DEFAULT_PROVIDER
  return id === DEFAULT_PROVIDER || id === WORKBUDDY_INTL.id
}

/**
 * 该账号在本次请求下**实际应执行**的计划。
 *
 * - 国际版：只有网页端活跃打卡一个计划（`daily`/`growth` 是国内版协议，对它只会白跑一轮失败）。
 * - 其它供应商：`providerDaily`。**请求什么计划都一样** —— 那些计划里的动作
 *   没有一个是它能执行的；供应商通用计划内部再按能力声明裁剪步骤。
 * - 国内版 WorkBuddy：原样返回 `requested`（行为与此前完全一致）。
 */
export function effectivePlan(account: RoutingAccount, requested: PlanName): PlanName {
  if (isIntlWorkbuddy(account)) return 'intlDaily'
  if (!isWorkbuddyFamily(account)) return 'providerDaily'
  return requested
}
