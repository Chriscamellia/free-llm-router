# Free LLM Router

**简体中文** · [English](./README.md) · [本地启动](#快速开始) · [部署指南](./DEPLOY.md) · [MIT](./LICENSE)

把自己的模型账号接到一个 OpenAI 和 Anthropic 兼容网关。可以在本机运行，也可以部署到 Cloudflare Workers。面板支持 19 个渠道，客户端只需填写网关地址和一把受限子密钥。

本版基于 [NandaNg314/free-llm-router v2.3.13](https://github.com/NandaNg314/free-llm-router/tree/8b29eec47c87982624ab0da37ed4edde9e484b15)，由 [Chriscamellia](https://github.com/Chriscamellia) 独立维护。

| 想做什么 | 在面板里怎么做 |
| --- | --- |
| 一把 Key 调用多个模型 | 在「添加免费 API Key」或「编辑账号」勾选模型，为 `auto` 指定默认项 |
| 为不同应用分配权限 | 在「API Key」签发子密钥，按供应商、模型和额度限制使用范围 |
| 在本地和云端共用配置 | 自行配对后同步账号、路由和子密钥，两端分别记录用量 |
| 判断模型是否计费 | 查看模型目录和计费提示，实际额度与可用权限以供应商为准 |

> 请只使用自己有权访问的账号。仓库不提供模型额度、账号或预设密钥。面板登录使用账号和密码，外部调用不设主 API Key。

![管理面板：供应商与账号（深色）](docs/screenshots/providers-dark.png)

## 快速开始

### 方式 A：本地版（无需服务器）

安装 Node.js 22.19 或更高版本及 Git。在终端中依次运行以下命令。前端会在 `build:web` 时安装依赖并嵌入服务端。

```bash
git clone https://github.com/Chriscamellia/free-llm-router.git
cd free-llm-router
npm ci --legacy-peer-deps
npm run build:web
npm run build:node
node start-local.mjs --no-open
```

打开终端显示的面板地址，默认为 [127.0.0.1:11451/panel/](http://127.0.0.1:11451/panel/)。首次使用先设置管理员，再添加供应商账号，最后在「API Key」页签发子密钥。以后可直接使用 `start-windows.bat` 或 `./start-mac-linux.sh` 启动。升级时请保留原来的 `.env` 与 `data/`。

### 方式 B：VPS / NAS / Docker

先完成上面的构建，按[部署指南](./DEPLOY.md)准备 `.env` 和可写的 `data/` 目录，再运行 `docker compose up -d --build`。默认只在宿主机 [127.0.0.1:11452](http://127.0.0.1:11452/panel/) 提供面板。在开放外部访问前请先设置管理员。

### 方式 C：裸跑 Node.js / Cloudflare Workers

Node 可通过 `node start-local.mjs --no-open` 启动。Workers 需要先执行 `npm run build:web`，再执行 `npm run build:check` 验证构建。部署和设置密钥前请阅读 [Workers 配置](./DEPLOY.md#cloudflare-workers)。

**可选功能**　Gemini OAuth 续期和 Loomy 签名登录需要[自行配置授权信息](./DEPLOY.md#可选的服务端配置)。Gemini API Key 可直接使用。双向同步默认关闭，只有自行完成[离线配对](./DEPLOY.md#本地与云端配对)才会启用。

**开发验证**　构建面板后运行 `npm run typecheck` 和 `npm test`。测试脚本需要 Bash，Windows 可在 Git Bash 中运行 `bash scripts/test.sh`。

---

## 目录

- [核心特性](#核心特性)
- [支持的 19 个渠道](#支持的-19-个渠道)
- [快速开始](#快速开始)
  - [方式 A：本地版（无需服务器）](#方式-a本地版无需服务器)
  - [方式 B：VPS / NAS / Docker](#方式-bvps--nas--docker)
  - [方式 C：裸跑 Node.js / Cloudflare Workers](#方式-c裸跑-nodejs--cloudflare-workers)
- [客户端接入](#客户端接入)
- [媒体、混元 3D、语音与 MCP](#媒体混元-3d语音与-mcp)
- [SQLite 索引日志与积分账本](#sqlite-索引日志与积分账本)
- [可选国内分流出口代理](#可选国内分流出口代理)
- [API 一览](#api-一览)
- [上游参考项目与维护索引](#上游参考项目与维护索引)
- [使用边界](#使用边界)

---

## 核心特性

### 网关与协议兼容
- **三协议原生入口**：`/v1/models`、`/v1/balance-summary`、`/v1/chat/completions`、`/v1/responses`、`/v1/messages`（含 `/v1/messages/count_tokens`），完整支持流式 SSE、思考链、视觉图片输入和工具调用；兼容 `Bearer` 与 `x-api-key` 鉴权。
- **严格客户端流式兼容**：所有合成尾部 usage 帧与上游透传空 `choices: []` 壳帧统一补齐占位 delta（`choices: [{ index: 0, delta: {}, finish_reason: null }]`），杜绝严格 OpenAI 客户端报 `no choices in chunk`。
- **`11-128` 三阶渐进内容抢救 + LRU 缓存**：遇上游渠道拦截（`11-128` / `unapproved channel`）时不换号、不罚账号，独立预算按 `split_system → strip_system → neutral_minimal` 三阶渐进抢救，成功后写入 30 分钟 TTL / 1024 条 LRU 缓存。
- **`6004 / 14003` 模型逐级降级链**：面板可配（默认关闭，最多 3 跳，自动过滤 `auto`/`deep-model` 抽象别名、防成环、严格遵守子 API Key 模型白名单），降级成功附带 `X-FLR-Fallback-From` / `X-FLR-Served-Model` 头并精准归因计费。
- **出口感知统一模型映射 & 跨渠道聚合**：自定义统一别名（如 `claude-sonnet`、`coder-pro`）按在线可用出口自动路由；`aggregate/<规范模型名>` 跨多家供应商按临期优先自动调度与容灾。
- **出站清洗与高可用保护**：自动修复断裂工具配对、归一工具 Schema、流式截断自动续写（`AUTO_CONTINUATION=true`）；无业务码 HTTP 500 触发 5 分钟去重的 60 秒后台 OAuth 刷新。

### 账号池、防风控与自动化
- **四维正交状态机**：账号级冷却（`soft`/`hard`）、模型级冷却（`6004`/`14003`/`11102`）、熔断（`breakerUntil`）、降权（`degradeUntil`）严格正交；明确区分手动停用与 `needsRelogin` / `nonRenewable` / `refreshRevoked`（`invalid_grant` 自动停刷并展示「不可续期」徽章）。
- **零成本免费模型动态豁免**：自动叠加实时 `/v3/config` 中的 `x0.00` 免费模型，豁免永久积分锁与余额耗尽 `hard` 冷却。
- **WorkBuddy v2.5.2 协议同步**：国际版桌面身份升级至 `5.11.7 / CLI 2.176.0` 并规范携带 `workbuddy-ai` 三头；`deepseek-v4.1-flash` ↔ `-sg` 实时目录自适应；剔除已下线 `hy3` 与非对话媒体模型；修复无时区到期时间 UTC+8 偏差 Bug。
- **智能任务剪枝与防风控巡检**：成长任务根据 `listTasks` 实时快照自动 **0 请求跳过**老号未下发/已领任务；国内签到支持瞬时错误 `5–10s` 单次退避重试；整点余额刷新跳过停用/吊销号并降频至 `≥ 2 小时`；支持 `cnTaskJitter`（`08:00–10:00` 错峰执行）。

### SQLite 原生索引与真实扣分账本
- **原生索引表 `request_logs`**：取代传统 200 条整块 JSON 覆写，单行 `INSERT` 保留最近 **10,000 条**日志，按 `(realm, time)`、`(realm, model, time)`、`(realm, uid, time)` 建立索引，支持 `/admin/logs` 秒级多维筛选与分页。
- **真实积分账本 `credit_snapshots`**：自动沉淀余额快照，通过 `/admin/credits/analytics` 精确区分每号「真实扣分（`burned`）」与「签到增分（`gained`）」，并按模型实测计算 **每 100M Token 消耗积分**。
- **生产级 SQLite PRAGMA 调优**：Node 运行时自动启用 `WAL`、`synchronous=NORMAL`、`busy_timeout=5000`、`cache_size=16MB`、`temp_store=MEMORY`。

---

## 支持的 19 个渠道

本地 Node.js 与云端 Cloudflare Workers 共用同一套适配器。除上游的 17 个渠道外，本定制版保留 Croli 和通用 OpenAI 兼容端点。

| # | 供应商 ID | 平台名称 | 登录 / 导入方式 | 余额 | 签到 / 任务 | 协议与模型亮点 |
|---:|---|---|---|---|---|---|
| 1 | `buddy` | CodeBuddy / WorkBuddy（国内版） | 设备码 / 粘贴凭据 | 支持 | 支持（动态剪枝） | 默认渠道，完整成长任务/旅行/盲盒，支持 3D/语音/检索 |
| 2 | `workbuddy` | WorkBuddy（国际版） | 设备码 / 粘贴凭据 | 支持 | 支持（网页活跃） | `5.11.7` 桌面身份、`-sg` 实时自适应、生图/视频/3D |
| 3 | `doubaowork` | **字节豆包工作（DoubaoWork）** | 扫码登录 / Cookie 导入 | 支持 | 只读查询（防作废） | `0.01x` DeepSeek V4.1 Flash / 豆包 2.1 Lite、HTTP 200 额度墙拦截 |
| 4 | `raccoon` | 商汤小浣熊（Raccoon） | 微信扫码 / 凭据导入 | 支持 | 支持（+3000 登录奖励 / 人工签到日去重） | `v1.3.0` + `box-agent` 对话头（剥离设备 ID）、Kimi-K3 采样约束、`200009`/`1000007`/`100041` |
| 5 | `zcode` | 智谱 ZCode（`z.ai`） | 凭据导入 / OAuth | 支持 | — | `4.2.0` + 4.0 同代身份块防 3012、CDN `GLM-5.4`（512K/128K） |
| 6 | `qoder` | 阿里 Qoder（国际版） | PKCE 设备码 | 支持 | 可选 | COSY `1.1.79`、合并 `app` 场景解锁 `QoDuck`/`HungerG`、身份句清洗 |
| 7 | `qodercn` | 阿里 Qoder（中国版） | PKCE 设备码 | 支持 | 支持 | 真实国内目录键（`qfmodel`/`qmodel_38max`/`dfmodel`/`gmodel`） |
| 8 | `codearts` | 华为云 CodeArts | 凭据导入 / STS+DPoP | 支持 | 支持（含活动 34） | 官方 UA 防 WAF、DPoP `iat-60s`、CloudWAF/参数/`top_p` 护栏、9.5 MiB 图片护栏 |
| 9 | `trae` | 字节 TRAE SOLO（国内版） | 凭据导入 | 支持 | 支持 | 补 `session_id` 修 `2001`、工具 Schema 根级 `object` 修 `4027`、`4011` 限流退避 |
| 10 | `minimax` | MiniMax Code（国内版） | 用户码 / 导入 | 支持 | 支持 | `page_size=100` 修复余额分页截断少算 |
| 11 | `lobsterai` | 有道龙虾（LobsterAI） | 凭据导入 | 支持 | 支持 | 动态版本、`40302` 受限隔离、按账号 singleflight 续期防互相作废 |
| 12 | `loomy` | 讯飞办公助手（Loomy） | 短信 / 微信扫码 | 支持 | 支持 | `deepseek-v4.1-flash-1214` wire ID 对齐（`1017` 已下线过滤） |
| 13 | `cline` | Cline（WorkOS） | 用户码 / `workos:` | 支持 | — | 免费模型含 `cline-free/minimax-m3.1-flash`（128K 输出） |
| 14 | `opencode` | OpenCode Zen | 匿名 / API Key | — | — | 迁移 `/inference` + `opencode/latest/2.1.1/cli` UA、清理废弃模型 |
| 15 | `gemini` | Google Gemini / Code Assist | API Key（`AIza...`）/ OAuth | — | — | 官方 OpenAI 兼容 + Cloud Code Assist 双线 |
| 16 | `modelscope` | 魔搭社区（国内 / 国际） | Token（`ms-...`） | 支持 | — | 过滤 8 条僵尸模型、补 `include_usage`、支持 `.cn` 与 `.ai` 站 |
| 17 | `meoo` | 阿里秒悟（Meoo） | AK（`meoo_...`）/ Cookie | 支持 | Cookie / 只读 | 清理不兼容模型，仅保留兼容网关真实支持模型 |
| 18 | `croli` | Croli | 网页授权 / 凭据导入 | 支持 | 支持 | 遇到验证码时提示手动操作 |
| 19 | `openai-compatible` | OpenAI 兼容端点 | 服务地址和 API Key | — | — | 免费 API 模板、按账号发现模型、同一把 Key 多选优先模型并指定默认项 |

**同一把 Key 使用多个模型**

在「添加免费 API Key」里选好首个模型和供应商，或打开供应商账号行的「… → 编辑账号」。点击「多选模型」，在当前端点勾选多个 ID，用圆点指定默认项，再保存。可以搜索、筛选「仅免费」或手动添加目录中没有的上游 ID。每个型号单独标注计费，公开目录无法确认这把 Key 的调用权限。

- 请求 `openai-compatible/<模型 ID>` 时，优先使用勾选该 ID 的账号。未勾选的型号仍按原目录和选路规则处理。明确指定账号、停用开关和子密钥权限继续生效。
- 请求 `openai-compatible/auto` 时，使用选中账号的默认模型。移除默认项且仍有其他选项时，需要重新点选一个。编辑时也可以清空全部，此后调用该账号需明确指定型号。
- 同一端点重新添加相同的 Key 会合并已选 ID 并采用本次默认项。取消优先请使用「编辑账号」。只改模型可将密钥框留空。

Gemini、魔搭和 OpenCode 原生 API Key 也可在「编辑账号」中多选模型。调用时使用对应的供应商前缀，例如 `gemini/auto`。未配置默认项时沿用该渠道原有规则，扫码或网页登录账号的设置不变。

豆包工作只用文本对话和豆包原生生图。路由器会移除 WorkBuddy 工具、执行结果和工作区提示，不会调用 WorkBuddy 的绘图工具。豆包返回的图片以 Markdown 显示，有原图时附原图链接。上游明确提示额度耗尽后，路由器返回 HTTP 402，在上游给定的恢复时间前拦截该账号的后续请求。若没有可靠恢复时间，先暂停五分钟。

豆包工作刷新余额时，如果上游未提供额度窗口或次数卡，面板显示「未返回明细」。这种结果不会写入零余额采样。

> 本地和云端各自保存数据。已配对时，账号、模型配置和子密钥随本地服务运行双向同步，离线改动在重连后补齐。模型调用和用量统计各自独立。升级时请保留各自的配置和数据库，并用合并后的源码构建。

---

## 客户端接入

适用于 Claude Code、OpenCode、Codex CLI、Cursor、Cline、Cherry Studio、AstrBot 等所有主流客户端：

- **OpenAI Base URL**：`http://127.0.0.1:11451/v1`（或 `https://你的域名/v1`）
- **Anthropic Base URL**：`http://127.0.0.1:11451`（自动走 `/v1/messages`）
- 在面板的 **API Key** 页签发子密钥，可按需绑定供应商。客户端使用 `Authorization: Bearer <子密钥>` 或 `x-api-key: <子密钥>`。面板密码和会话令牌请勿填入客户端。
- **模型命名规范**：
  - 裸模型名 → 默认走国内 `buddy`（如 `deepseek-v4.1-flash`）
  - 指定渠道 → `<供应商>/<模型名>`（如 `workbuddy/kimi-k3`、`doubaowork/seed-lite-7b`、`zcode/GLM-5.4`）
  - 跨渠道聚合 → `aggregate/deepseek-v4-1-flash`、`aggregate/auto`
  - 统一模型别名 → 在面板「配置 → 统一模型映射」中自定义

---

## 媒体、混元 3D、语音与 MCP

- **生图 / 改图**：`POST /v1/images/generations`、`POST /v1/images/edits`（支持 JSON 与 OpenAI SDK multipart；国际版 `hy-image-3.5`、国内版 `hunyuan-image-alpha` / 改图自动 `hunyuan-image-alpha-edit`；支持 `response_format=b64_json`）
- **视频生成**：`POST /v1/videos/generations`、`GET /v1/videos/tasks`
- **混元 3D**：`POST /v1/3d/generations`、`GET /v1/3d/tasks`、`GET /v1/3d/:jobId`（支持 `GLB` / `OBJ` / `FBX` / `STL` / `USDZ`）
- **语音合成 / 识别**：`POST /v1/audio/speech`（TTS）、`POST /v1/audio/transcriptions`（ASR）
- **联网检索与抓取**：`POST /v1/search`、`POST /v1/fetch`、伪模型 `wb-search` / `wb-fetch` / `wb-search-fetch`，及 Anthropic / Responses 托管网页工具自动预检索注入
- **MCP 服务**：`/mcp` 原生暴露 8 项工具供 Agent 自动发现调用

---

## SQLite 索引日志与积分账本

- **统一存储表结构（`src/store/db.ts`）**：`accounts`、`credentials`（AES-GCM 加密落盘）、`sessions`、`task_progress`、`login_sessions`、`request_logs`（万条索引日志表）与 `credit_snapshots`（30 天积分快照账本）。
- **日志多维筛选与分页接口**：
  ```http
  GET /admin/logs?realm=cn&limit=100&offset=0&model=glm-5.4&status=error&q=6004
  ```
- **真实扣分与模型烧分换算接口**：
  ```http
  GET /admin/credits/analytics?realm=cn&days=1
  ```
  直接返回各号区间 `{ startCredits, endCredits, burned, gained, netDelta }` 与各模型 `creditsPer100MTokens`（每 100M Token 实测耗分）。

---

## 可选国内分流出口代理

如果在海外 VPS 同时托管国内版（`workbuddy.cn`）与国际版（`workbuddy.ai`）账号，可通过环境变量仅将国内上游域名分流至国内 HTTP CONNECT 代理（例如经 SSH 隧道映射的国内机本地端口），国际版保持海外直连零绕路：

```bash
CN_UPSTREAM_PROXY=http://127.0.0.1:18118
```

仅对 `*.workbuddy.cn`、`*.codebuddy.cn`、`copilot.tencent.com`、`acc.tencent.com` 生效；国际服与本机回环流量始终直连。

---

## API 一览

| 分类 | 核心端点 |
|---|---|
| **数据面** | `GET /v1/models`、`GET /v1/balance-summary`、`POST /v1/chat/completions`、`POST /v1/responses`、`POST /v1/messages`、`POST /v1/messages/count_tokens` |
| **媒体与工具** | `/v1/images/*`、`/v1/videos/*`、`/v1/3d/*`、`/v1/audio/*`、`/v1/search`、`/v1/fetch`、`/mcp` |
| **管理与观测** | `/admin/accounts`、`/admin/accounts/balance`、`/admin/packages`、`/admin/logs`、`/admin/credits/analytics`、`/admin/usage`、`/admin/apikeys`、`/admin/config/routing`、`/admin/config/unified-models`、`/admin/permanent-locks`、`/admin/checkin/all`、`/admin/campaign` |
| **健康探测** | `GET /health`、`GET /healthz`、`GET /version` |

---

## 上游参考项目与维护索引

本项目各渠道的协议适配、风控对策与模型目录持续追踪以下开源项目，汇总于此便于后续版本巡检与维护：

| 对应渠道 / 模块 | GitHub 上游参考仓库 | 同步基线与参考要点 |
|---|---|---|
| **WorkBuddy / Buddy / 网关 / 小浣熊** | [`niyouqianma/workbuddy2api-hub`](https://github.com/niyouqianma/workbuddy2api-hub) | 已同步至 `v2.8.1`（2026-12-20）：`5.11.7` 国际版头、`11-128` 三阶抢救、`6004` 降级链、小浣熊 `v1.3.0` + `box-agent`（对话头剥离设备 ID、Kimi-K3 采样约束、`200009`/`1000007`/`100041`、0 分账单跳过）、CodeArts CloudWAF/参数/`top_p` 护栏、`/v1/messages` 顶层 `effort` + `adaptive` 思考、裸 `cch=` 清洗 |
| **多供应商核心母本** | [`iJetLi/dsh-providers-hub`](https://github.com/iJetLi/dsh-providers-hub) | 已同步至 2026-12-20：LobsterAI `40302` 受限隔离与续期 singleflight、Raccoon `iam/confirm`、ZCode `4.2.0` + CDN `GLM-5.4`、Qoder `1.1.79`、CodeArts UA/DPoP/TM 错误码、TRAE `session_id`/tools/`4011`、MiniMax `page_size=100`、ModelScope `.ai` 与僵尸模型过滤、OpenCode `/inference`、Cline 与 Loomy 更新 |
| **字节豆包工作（DoubaoWork）** | [`niyouqianma/doubaowork2api`](https://github.com/niyouqianma/doubaowork2api)<br>[`miaocell/magpie-doubao-work-auth`](https://github.com/miaocell/magpie-doubao-work-auth)<br>[`yyydsz/doubao2api`](https://github.com/yyydsz/doubao2api) | 已同步至 2026-12-17：Cookie 导入默认 web 档（`aid=497858`）、扫码 `2156` 频控可重试、`launch` 补齐 `web_id`/`ttwid`、`brief_list` + `/chat/` SSR `modeSelectData` 目录、纯文本对话与原生图片回传、SSE `10040/10000` 分离、HTTP 200 额度墙拦截、三接口额度聚合、只读签到（`requiresManual`） |
| **阿里 Qoder / QoderCN** | [`shuishuipingan/qoder2api-hub`](https://github.com/shuishuipingan/qoder2api-hub)<br>[`EchoPing07/Qoder-2API-Go`](https://github.com/EchoPing07/Qoder-2API-Go)<br>[`Zhengyuuuui/qoder2api`](https://github.com/Zhengyuuuui/qoder2api) | 已同步至 2026-12-17：`112`/`pricingUrl` 归额度族（不再误触发续期）、排队预算 300s 且不封顶单次等待、`Cosy-Version: 0.4.8`、国际版最小机器头重试 + 国内版 `/daily-check-in` 兜底 |
| **智谱 ZCode** | [`dengyie/zcode2api`](https://github.com/dengyie/zcode2api)<br>[`D3-vin/Zcode2Api`](https://github.com/D3-vin/Zcode2Api) | `v2.7.96` / `v1.1.5`（2026-12-16）：`4.2.0` 三段版本、CDN `GLM-5.4`、`3012` 分类 |
| **华为云 CodeArts** | [`HITZY2002/codearts2api`](https://github.com/HITZY2002/codearts2api)<br>[`hulibuld/dsh-get-it-for-free`](https://github.com/hulibuld/dsh-get-it-for-free) | `2026-12-20`：活动 ID `34`、`deepseek-v4.1-flash-1017`、`maas_type: benefit` 回退、CloudWAF/参数/`top_p` 护栏 |
| **字节 TRAE** | [`NextAgentX/qoder-trae-workbuddy-switch`](https://github.com/NextAgentX/qoder-trae-workbuddy-switch)<br>[`shuishuipingan/trae2api-hub`](https://github.com/shuishuipingan/trae2api-hub) | `2026-12-18` / `v1.11.0`：SOLO 通道扩展、下线模型过滤、`4011` 限流提示与轮换 |
| **阿里秒悟 Meoo** | [`rsfree/meoo2api`](https://github.com/rsfree/meoo2api)<br>[`LazyBonesLZY/meoo2api`](https://github.com/LazyBonesLZY/meoo2api) | `v0.0.27`（2026-11-23）：兼容网关模型白名单与 Cookie/AK 签到边界 |
| **Loomy / OpenCode / Gemini** | [`xingluoyuankong/loomy2api`](https://github.com/xingluoyuankong/loomy2api)<br>[`Nystic-Shadow/Opencode2api`](https://github.com/Nystic-Shadow/Opencode2api)<br>[`router-for-me/CLIProxyAPI`](https://github.com/router-for-me/CLIProxyAPI) | `2026-12-20`：Loomy `1214` wire ID（`1017` 下线）、OpenCode `/inference`、Gemini 流式 usage 兼容 |

第三方协议声明详见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

---

## 使用边界

- 仅接入本人拥有且合法授权的账号。
- 严禁把同一套带一次性 OAuth `refreshToken` 的账号同时跑在多个开启自动续期的实例上（会互相吊销会话）。
- 严禁向公开仓库提交 `.env`、`data/router.db`、API 密钥或真实服务器隐私信息。
- 代码按 [MIT](./LICENSE) 发布。模型目录数据使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，详见[来源与授权](./THIRD_PARTY_NOTICES.md)。
