# Third-party notices

## free-llm-router

This edition is based on [NandaNg314/free-llm-router v2.3.13](https://github.com/NandaNg314/free-llm-router/tree/8b29eec47c87982624ab0da37ed4edde9e484b15).
The [upstream README](https://github.com/NandaNg314/free-llm-router/blob/8b29eec47c87982624ab0da37ed4edde9e484b15/README.md#usage-boundaries) identifies the software license as MIT.
The distribution retains the upstream notices below. The provider asset `src/providers/qoder-auth-wasm.wasm` is unchanged from that revision.

## Free model catalog

Awesome Free AI APIs by @RitOnchain - https://github.com/RitOnchain/awesome-free-ai-apis

The data in `web/src/data/free-api-models.ts` and `web/src/data/free-api-templates.ts` was adapted from the [catalog and quickstart at be44c5d](https://github.com/RitOnchain/awesome-free-ai-apis/tree/be44c5d654178be46d5e28854ef7d224fa5e30d1).
Entries were filtered for compatible endpoints, grouped by model and converted to TypeScript. Some provider links were updated. The optional live refresh reads the same project's current model catalog.
The data retains its [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/) under the [source terms](https://github.com/RitOnchain/awesome-free-ai-apis/blob/be44c5d654178be46d5e28854ef7d224fa5e30d1/LICENSE).

## ardeyouxipianyi/workbuddy2api-hub

来源：https://github.com/ardeyouxipianyi/workbuddy2api-hub

移植内容：`src/gateway/payload.ts` 中的请求体修复（含客户端指纹与「身份句 + 品牌」清洗规则、DeepSeek 思考档位补全）、`src/upstream/client.ts` 的 400 业务码分类、`src/upstream/webagent.ts` 的国际版网页端活跃打卡流程，以及 `src/gateway/models.ts` 的思考档位解析与 `web/src/lib/dsh.ts` 的 DSH 配置片段格式（参考其 `wb_agents.py` 一键配置）。

```text
MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

```
