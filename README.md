# Free LLM Router

**[简体中文](./README.zh-CN.md)** · [Quick start](#quick-start) · [Deployment guide (中文)](./DEPLOY.md) · [MIT](./LICENSE)

一个可自建的模型网关，支持 19 个渠道、一把 Key 多选模型、受限子密钥和可选的本地与云端同步。[中文安装说明 →](./README.zh-CN.md#快速开始)

Connect your own accounts to one OpenAI- and Anthropic-compatible gateway. Run it locally with Node.js or deploy it on Cloudflare Workers. Give each client a separate subkey and manage access from the web console.

[Chriscamellia](https://github.com/Chriscamellia) maintains this independent edition based on [NandaNg314/free-llm-router v2.3.13](https://github.com/NandaNg314/free-llm-router/tree/8b29eec47c87982624ab0da37ed4edde9e484b15).

| Task | How it works |
| --- | --- |
| Use several models with one key | Select models on an account and set a default for `auto` |
| Limit a client’s access | Issue a subkey with provider, model and quota restrictions |
| Share settings between two instances | Pair your own deployments to sync accounts, routes and subkeys while keeping usage separate |
| Check model costs | Review catalog labels and confirm pricing and availability with the provider |

> Use only accounts you are authorized to access. This repository provides no hosted service, credits, accounts or preset keys. Sign in to the panel with a password. API clients use subkeys. There is no master API key.

![Admin Console: Providers & Accounts (Dark)](docs/screenshots/providers-dark.png)

## Quick Start

### Option A: Local Desktop Edition (No Server Needed)

Install Git and Node.js 22.19 or later. The web build installs its own dependencies and embeds the console in the server.

```bash
git clone https://github.com/Chriscamellia/free-llm-router.git
cd free-llm-router
npm ci --legacy-peer-deps
npm run build:web
npm run build:node
node start-local.mjs --no-open
```

Open the address printed by the launcher, normally [127.0.0.1:11451/panel/](http://127.0.0.1:11451/panel/). Set up your administrator account before enabling remote access. Add a provider and issue a subkey under **API Key**. For later starts use `start-windows.bat` or `./start-mac-linux.sh`. Keep your own `.env` and `data/` across upgrades.

### Option B: VPS / NAS / Docker

Build the server as above, prepare an untracked `.env` and a writable `data/` directory, then run `docker compose up -d --build`. Compose binds to [127.0.0.1:11452](http://127.0.0.1:11452/panel/) on the host. See the [deployment guide](./DEPLOY.md) for storage and reverse proxy setup.

### Option C: Bare Node.js / Cloudflare Workers

Use `node start-local.mjs --no-open` for local startup. For Workers, run `npm run build:web` followed by `npm run build:check`. Before deploying, restrict access to the initial admin setup and configure your own [Worker secrets](./DEPLOY.md#cloudflare-workers). Keep the same credential encryption key across upgrades.

**Optional features.** Gemini OAuth refresh needs `GEMINI_CLIENT_ID` and `GEMINI_CLIENT_SECRET`. Gemini API keys work independently. Loomy signed login needs `LOOMY_ACCESS_KEY_ID` and `LOOMY_ACCESS_KEY_SECRET`. Use your own authorized values on the server. Sync is off by default and requires [offline pairing](./DEPLOY.md#本地与云端配对) between instances you control. There is no preset peer or pairing UI.

**Development.** After the web build, run `npm run typecheck` and `npm test`. The test script requires Bash. Windows users can run `bash scripts/test.sh` in Git Bash.

---

## Table of Contents

- [Highlights](#highlights)
- [Supported Providers (19)](#supported-providers-19)
- [Quick Start](#quick-start)
  - [Option A: Local Desktop Edition (No Server Needed)](#option-a-local-desktop-edition-no-server-needed)
  - [Option B: VPS / NAS / Docker](#option-b-vps--nas--docker)
  - [Option C: Bare Node.js / Cloudflare Workers](#option-c-bare-nodejs--cloudflare-workers)
- [Client Integration](#client-integration)
- [Media, 3D, Audio & MCP](#media-3d-audio--mcp)
- [SQLite Storage & Observability](#sqlite-storage--observability)
- [Optional CN Egress Proxy](#optional-cn-egress-proxy)
- [API Reference](#api-reference)
- [Upstream References & Maintenance Index](#upstream-references--maintenance-index)
- [Usage Boundaries](#usage-boundaries)

---

## Highlights

### Gateway & Protocol Compatibility
- **Native OpenAI + Anthropic + Responses Entrypoints**: `/v1/models`, `/v1/balance-summary`, `/v1/chat/completions`, `/v1/responses`, `/v1/messages` (including `/v1/messages/count_tokens`), supporting streaming SSE, reasoning chains, vision inputs, and tool calling.
- **Strict Client Compatibility**: Synthesized trailing usage frames and passthrough SSE usage shells always include an empty placeholder delta (`choices: [{ index: 0, delta: {}, finish_reason: null }]`), eliminating `no choices in chunk` errors in strict clients.
- **`11-128` Progressive Content Rescue & LRU Cache**: When upstream triggers channel validation (`11-128` / `unapproved channel`), the gateway performs 3-stage progressive rescue (`split_system → strip_system → neutral_minimal`) under an independent budget without rotating accounts or triggering cooldowns, caching winning stages (30 min TTL / 1024 LRU).
- **`6004 / 14003` Model Fallback Chain**: Configurable per-model fallback maps (off by default, up to 3 hops, cycle-safe, abstract alias filtering, strictly enforcing sub-key model whitelists) with `X-FLR-Fallback-From` / `X-FLR-Served-Model` response headers and accurate model attribution.
- **Unified Exit-Aware Model Mapping & Aggregate Routing**: Map custom aliases (e.g. `claude-sonnet`, `coder-pro`) across available exits, or route `aggregate/<canonical-model>` across multiple providers with earliest-expiry priority and automatic cross-provider failover.
- **Outbound Sanitization & Auto-Continuation**: Repairs broken tool call pairings, normalizes tool schemas, strips client fingerprint noise, supports `AUTO_CONTINUATION=true` for truncated long outputs, and triggers deduplicated 60s background OAuth refresh on codeless HTTP 500s.

### Account Pool, Resilience & Anti-Risk
- **4-Dimensional Orthogonal State Machine**: Independently tracks account cooldown (`soft`/`hard`), per-model cooldown (`6004`/`14003`/`11102`), circuit breaker (`breakerUntil`), and degradation (`degradeUntil`), plus `needsRelogin` / `nonRenewable` / `refreshRevoked` diagnosis (`invalid_grant` stops useless background polling until re-login).
- **Zero-Cost Model Exemption**: Confirmed `0x` free models (including real-time `/v3/config` `x0.00` models) automatically bypass permanent credit locks and `hard` exhausted cooldowns.
- **WorkBuddy v2.5.2 Alignment**: International desktop identity upgraded to `5.11.7 / CLI 2.176.0` with `workbuddy-ai` client headers; automatic `deepseek-v4.1-flash` ↔ `-sg` live catalog adaptation; retired `hy3` & non-chat media models filtered; UTC+8 expiry timestamp parsing fixed.
- **Dynamic Task Pruning & Anti-Risk Cron**: Growth tasks dynamically prune unavailable/already-claimed tasks via `listTasks` (0 wasted requests for veteran accounts), check-ins retry transient failures (`5–10s` backoff), balance polling skips disabled/revoked accounts and throttles healthy accounts (`>= 2h`), and `cnTaskJitter` spreads CN daily check-ins across `08:00–10:00 UTC+8`.

### SQLite Native Indexing & Credit Ledger
- **Indexed `request_logs` Table**: Replaces legacy 200-entry JSON blob rewrites with single-row `INSERT`s supporting up to **10,000 logs**, indexed by `(realm, time)`, `(realm, model, time)`, and `(realm, uid, time)` for fast multi-dimensional filtering & pagination via `/admin/logs`.
- **Real Credit Ledger (`credit_snapshots`)**: Automatically records balance snapshots and exposes `/admin/credits/analytics` to compute exact credits burned vs. earned (check-in rewards) per account plus empirical **credits per 100M tokens** per model.
- **Production SQLite Pragmas**: Node runtime automatically enables `WAL`, `synchronous=NORMAL`, `busy_timeout=5000`, `cache_size=16MB`, and `temp_store=MEMORY`.

---

## Supported Providers (19)

The local Node.js service and Cloudflare Workers share the same adapters. This build keeps Croli and custom OpenAI-compatible endpoints alongside the 17 upstream providers.

| # | Provider ID | Platform | Auth / Import | Balance | Check-in / Tasks | Highlights |
|---:|---|---|---|---|---|---|
| 1 | `buddy` | CodeBuddy / WorkBuddy (CN) | Device Code / Paste JSON | Yes | Yes (Dynamic Pruning) | Default provider, full growth/checkin/travel tasks, 3D/TTS/ASR/Search |
| 2 | `workbuddy` | WorkBuddy (Global) | Device Code / Paste JSON | Yes | Yes (`intlDaily`) | `5.11.7` desktop identity, `-sg` live adaptation, Image/Video/3D |
| 3 | `doubaowork` | DoubaoWork (ByteDance) | QR Login / Cookie Import | Yes | Read-only Status | `0.01x` DeepSeek V4.1 Flash & Doubao 2.1 Lite, HTTP 200 quota-wall guard |
| 4 | `raccoon` | SenseTime Raccoon | WeChat QR / Import | Yes | Yes (+3000 login reward / daily manual guard) | `v1.3.0` + `box-agent` chat headers (device ID stripped), Kimi-K3 sampling clamp, `200009`/`1000007`/`100041` |
| 5 | `zcode` | Zhipu ZCode (`z.ai`) | Import / OAuth | Yes | — | `4.2.0` + 4.0 Desktop Context block, CDN `GLM-5.4` (512K/128K), `3012` guard |
| 6 | `qoder` | Alibaba Qoder (Global) | PKCE Device Code | Yes | Optional | COSY `1.1.79`, `chat`+`app` catalog (`QoDuck`/`HungerG`), prompt sanitization |
| 7 | `qodercn` | Alibaba Qoder (CN) | PKCE Device Code | Yes | Yes | Real CN catalog keys (`qfmodel`/`qmodel_38max`/`dfmodel`/`gmodel`) |
| 8 | `codearts` | Huawei Cloud CodeArts | Import / STS+DPoP | Yes | Yes (Act 34) | Official UA, DPoP `iat-60s`, CloudWAF/param guards, `top_p` check, 9.5 MiB image & context guards |
| 9 | `trae` | ByteDance TRAE SOLO (CN) | Import | Yes | Yes | `session_id` promo fix (`2001`), tool schema root `object` fix (`4027`), `4011` rate-limit retry |
| 10 | `minimax` | MiniMax Code (CN) | User Code / Import | Yes | Yes | `page_size=100` full credit package aggregation |
| 11 | `lobsterai` | Youdao LobsterAI | Import | Yes | Yes | Dynamic client version, `40302` restriction isolation, singleflight token refresh |
| 12 | `loomy` | iFlytek Loomy | SMS / WeChat QR | Yes | Yes | `deepseek-v4.1-flash-1214` wire ID normalization (`1017` retired) |
| 13 | `cline` | Cline (WorkOS) | User Code / `workos:` | Yes | — | Free models incl. `cline-free/minimax-m3.1-flash` (128K max tokens) |
| 14 | `opencode` | OpenCode Zen | Anonymous / API Key | — | — | Upgraded to `/inference` + `opencode/latest/2.1.1/cli` UA |
| 15 | `gemini` | Google Gemini / Code Assist | API Key (`AIza...`) / OAuth | — | — | Dual-track official OpenAI-compat + Cloud Code Assist |
| 16 | `modelscope` | ModelScope (CN / Intl) | Token (`ms-...`) | Yes | — | Filters 8 retired zombie models, `include_usage`, `.cn` & `.ai` regions |
| 17 | `meoo` | Alibaba Meoo | AK (`meoo_...`) / Cookie | Yes | Cookie / Read-only | Compatible gateway whitelist (`qwen3.6-plus`, `deepseek-v3.2`) |
| 18 | `croli` | Croli | Browser sign-in / import | Yes | Yes | Prompts for manual action if a CAPTCHA appears |
| 19 | `openai-compatible` | Custom OpenAI endpoint | Base URL and API key | — | — | Free API templates, per-account model discovery, multiple preferred models and one default per key |

**Use multiple models with one key**

In the free API key dialog, pick a starting model and provider. For an existing compatible account, open the row menu and choose Edit account. Use the model checkboxes for that endpoint, select one default with the radio button and save. Check the price of each model. Public listings do not guarantee access for a given key.

- An explicit `openai-compatible/<model ID>` request prefers accounts that selected that ID. Other models remain available through the existing routing rules. Account pins, disabled models and subkey permissions still apply.
- `openai-compatible/auto` uses the chosen account's default. If you remove the default and keep other choices, pick another default before saving. Clearing every selection in the editor means requests to this account need an explicit model ID.
- Adding the same key at the same endpoint merges the selections and sets the submitted default. Use the editor to remove preferences. Leave the key blank when only changing models.

The account editor also supports multiple models for native Gemini, ModelScope and OpenCode API keys. Use the matching provider prefix, for example `gemini/auto`. Without a configured default the original provider behavior applies. Browser and QR sign-ins keep their existing settings.

DoubaoWork accepts text chat and native image requests. The adapter omits client tools, tool results and WorkBuddy workspace instructions. It returns generated images in Markdown with a link to the original when available. It does not call WorkBuddy image tools. A confirmed quota wall returns HTTP 402. The router blocks further requests for that account until the reported reset time. If no reliable time is available it pauses for five minutes.

DoubaoWork may return no quota details. The panel distinguishes this from a confirmed zero balance and skips the balance sample.

> Each instance stores its own data. Paired instances sync accounts, model settings and subkeys while the local service runs, including pending changes after reconnecting. Inference and usage accounting remain local to each instance. Keep both databases and configurations when upgrading and build from the merged sources.

---

## Client Integration

Point any OpenAI- or Anthropic-compatible client (Claude Code, OpenCode, Codex CLI, Cursor, Cline, Cherry Studio, AstrBot, etc.) to your instance:

- **OpenAI Base URL**: `http://127.0.0.1:11451/v1` (or `https://your-domain/v1`)
- **Anthropic Base URL**: `http://127.0.0.1:11451` (uses `/v1/messages`)
- Create a subkey in the panel's **API Key** tab. You can bind it to one provider. Send `Authorization: Bearer <subkey>` or `x-api-key: <subkey>` from the client. Keep your panel password and session token private.
- **Model Naming**:
  - Bare model name → defaults to `buddy` (e.g. `deepseek-v4.1-flash`)
  - Explicit provider → `<provider>/<model>` (e.g. `workbuddy/kimi-k3`, `doubaowork/seed-lite-7b`, `zcode/GLM-5.4`)
  - Cross-provider aggregate → `aggregate/deepseek-v4-1-flash`, `aggregate/auto`
  - Unified aliases → custom aliases defined in **Config → Unified Model Mapping**

---

## Media, 3D, Audio & MCP

- **Images**: `POST /v1/images/generations`, `POST /v1/images/edits` (JSON and OpenAI SDK multipart; global `hy-image-3.5`, CN `hunyuan-image-alpha` / edit auto-maps to `hunyuan-image-alpha-edit`; supports `response_format=b64_json`)
- **Videos**: `POST /v1/videos/generations`, `GET /v1/videos/tasks`
- **Hunyuan 3D**: `POST /v1/3d/generations`, `GET /v1/3d/tasks`, `GET /v1/3d/:jobId` (`GLB` / `OBJ` / `FBX` / `STL` / `USDZ`)
- **Audio**: `POST /v1/audio/speech` (TTS), `POST /v1/audio/transcriptions` (ASR)
- **Web Search & Fetch**: `POST /v1/search`, `POST /v1/fetch`, plus pseudo-models `wb-search` / `wb-fetch` / `wb-search-fetch` and automatic Anthropic/Responses web tool injection
- **MCP Endpoint**: `/mcp` exposing 8 built-in tools for MCP-compatible agents

---

## SQLite Storage & Observability

- **Unified Schema (`src/store/db.ts`)**: `accounts`, `credentials` (AES-GCM encrypted), `sessions`, `task_progress`, `login_sessions`, `request_logs` (10,000-row indexed table), and `credit_snapshots` (30-day credit delta ledger).
- **Log Filtering & Pagination**:
  ```http
  GET /admin/logs?realm=cn&limit=100&offset=0&model=glm-5.4&status=error&q=6004
  ```
- **Credit Burn Analytics & Per-100M-Token Cost**:
  ```http
  GET /admin/credits/analytics?realm=cn&days=1
  ```
  Returns per-account `{ startCredits, endCredits, burned, gained, netDelta }` and per-model `creditsPer100MTokens`.

---

## Optional CN Egress Proxy

When hosting on an overseas VPS with both global (`workbuddy.ai`) and CN (`workbuddy.cn`) accounts, you can isolate CN outbound traffic through a domestic HTTP CONNECT proxy (e.g., an encrypted SSH local tunnel to a domestic node) while keeping global traffic direct:

```bash
CN_UPSTREAM_PROXY=http://127.0.0.1:18118
```

Only `*.workbuddy.cn`, `*.codebuddy.cn`, `copilot.tencent.com`, and `acc.tencent.com` traverse `CN_UPSTREAM_PROXY`; international endpoints and loopback requests remain completely direct.

---

## API Reference

| Category | Endpoints |
|---|---|
| **Data Plane** | `GET /v1/models`, `GET /v1/balance-summary`, `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, `POST /v1/messages/count_tokens` |
| **Media & Tools** | `/v1/images/*`, `/v1/videos/*`, `/v1/3d/*`, `/v1/audio/*`, `/v1/search`, `/v1/fetch`, `/mcp` |
| **Admin & Ops** | `/admin/accounts`, `/admin/accounts/balance`, `/admin/packages`, `/admin/logs`, `/admin/credits/analytics`, `/admin/usage`, `/admin/apikeys`, `/admin/config/routing`, `/admin/config/unified-models`, `/admin/permanent-locks`, `/admin/checkin/all`, `/admin/campaign` |
| **Health** | `GET /health`, `GET /healthz`, `GET /version` |

---

## Upstream References & Maintenance Index

This project tracks protocol specifications and community best practices from the following open-source repositories. Maintaining this index simplifies future upstream audits and protocol updates:

| Provider / Module | Upstream Reference Repository | Sync Baseline / Focus |
|---|---|---|
| **WorkBuddy / Buddy / Gateway / Raccoon** | [`niyouqianma/workbuddy2api-hub`](https://github.com/niyouqianma/workbuddy2api-hub) | Synced to `v2.8.1` (2026-12-20): `5.11.7` intl headers, `11-128` 3-stage rescue, `6004` fallback chain, Raccoon `v1.3.0` + `box-agent` (strip device ID on chat, Kimi-K3 sampling clamp, `200009`/`1000007`/`100041`, `points<=0` bill skip), CodeArts CloudWAF/param/`top_p` guards, `/v1/messages` top-level `effort` + `adaptive` thinking, bare `cch=` strip |
| **Multi-Provider Core Hub** | [`iJetLi/dsh-providers-hub`](https://github.com/iJetLi/dsh-providers-hub) | Synced 2026-12-20: LobsterAI `40302` restriction isolation + singleflight refresh, Raccoon `iam/confirm`, ZCode `4.2.0` + CDN `GLM-5.4`, Qoder `1.1.79`, CodeArts UA/DPoP/TM codes, TRAE `session_id`/tools/`4011` fix, MiniMax `page_size=100`, ModelScope `.ai` & retired list, OpenCode `/inference`, Cline & Loomy updates |
| **DoubaoWork (豆包工作)** | [`niyouqianma/doubaowork2api`](https://github.com/niyouqianma/doubaowork2api)<br>[`miaocell/magpie-doubao-work-auth`](https://github.com/miaocell/magpie-doubao-work-auth)<br>[`yyydsz/doubao2api`](https://github.com/yyydsz/doubao2api) | Synced 2026-12-17: web default (`aid=497858`), QR `2156` rate-limit retry, `launch` context enrichment (`web_id`/`ttwid`), `brief_list` + `/chat/` SSR `modeSelectData` catalog, text chat and native image replies, SSE `10040/10000` parsing, HTTP 200 quota-wall guard, 3-endpoint balance, read-only check-in (`requiresManual`) |
| **Qoder / QoderCN** | [`shuishuipingan/qoder2api-hub`](https://github.com/shuishuipingan/qoder2api-hub)<br>[`EchoPing07/Qoder-2API-Go`](https://github.com/EchoPing07/Qoder-2API-Go)<br>[`Zhengyuuuui/qoder2api`](https://github.com/Zhengyuuuui/qoder2api) | Synced 2026-12-17: `112`/`pricingUrl` billing classification (no spurious refresh), queue budget 300s without per-wait cap, `Cosy-Version: 0.4.8`, intl minimal machine headers + CN `/daily-check-in` fallback |
| **ZCode** | [`dengyie/zcode2api`](https://github.com/dengyie/zcode2api)<br>[`D3-vin/Zcode2Api`](https://github.com/D3-vin/Zcode2Api) | `v2.7.96` / `v1.1.5` (2026-12-16): `4.2.0` semver, `GLM-5.4` CDN config, `3012` classification |
| **CodeArts** | [`HITZY2002/codearts2api`](https://github.com/HITZY2002/codearts2api)<br>[`hulibuld/dsh-get-it-for-free`](https://github.com/hulibuld/dsh-get-it-for-free) | `2026-12-20`: Activity ID `34`, `deepseek-v4.1-flash-1017`, `maas_type: benefit` fallback, CloudWAF/param/`top_p` guards |
| **TRAE** | [`NextAgentX/qoder-trae-workbuddy-switch`](https://github.com/NextAgentX/qoder-trae-workbuddy-switch)<br>[`shuishuipingan/trae2api-hub`](https://github.com/shuishuipingan/trae2api-hub) | `2026-12-18` / `v1.11.0`: SOLO channels, offline model filtering, `4011` rate-limit hint & rotation |
| **Meoo** | [`rsfree/meoo2api`](https://github.com/rsfree/meoo2api)<br>[`LazyBonesLZY/meoo2api`](https://github.com/LazyBonesLZY/meoo2api) | `v0.0.27` (2026-11-23): Compatible gateway model whitelist & Cookie vs. AK check-in boundary |
| **Loomy / OpenCode / Gemini** | [`xingluoyuankong/loomy2api`](https://github.com/xingluoyuankong/loomy2api)<br>[`Nystic-Shadow/Opencode2api`](https://github.com/Nystic-Shadow/Opencode2api)<br>[`router-for-me/CLIProxyAPI`](https://github.com/router-for-me/CLIProxyAPI) | `2026-12-20`: Loomy `1214` wire ID (`1017` retired), OpenCode `/inference`, Gemini SSE usage compatibility |

See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for license attributions.

---

## Usage Boundaries

- Only connect accounts you own and have authorized.
- Do not run multiple instances with auto-refresh enabled on the same OAuth refresh token (single-use rotation will revoke the other instance).
- Never commit `.env`, `data/router.db`, API keys, or private credentials to public repositories.
- The code is available under [MIT](./LICENSE). Adapted catalog data retains [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [notices and credits](./THIRD_PARTY_NOTICES.md).
