---
name: saotuoke-ai-marketing
description: 使用赛拓客（Saituoke）AI 开放平台生成营销文案、宣传图片、宣传视频和 H5 推广图文，并查询账户信息、Token 余额、开放能力和异步任务。当用户要求借助赛拓客做营销内容、生成推广文案/海报/推广页，或查询赛拓客 AI 用量时使用；纯讨论方案、尚未同意消耗 AI Token 时不要提交生成任务。Supports Codex, Claude Code, WorkBuddy, Cursor, OpenCode, Hermes, OpenClaw and other MCP or REST clients.
---

# 赛拓客 AI 营销

把真实产品资料整理成可交付的营销内容。不得编造价格、资质、案例、销量、客户评价或联系方式。

优先安装**完整目录**，而不是只复制 `SKILL.md`。只拿到主文件时，再显式读取同目录下的 `INSTALL.md`、`references/` 和 `scripts/`。

在线安装入口：`https://www.zhichitech.com/saituoke-skill/`。智能体可直接读取该 URL 下的 `SKILL.md`、`INSTALL.md`、`install.json`（机器可读文件清单）及其他原始文件；该地址同时提供人类可读的 HTML 文档。

## 前置条件：API Key

所有调用都需要赛拓客开放平台 API Key（32 位字母数字）。让用户用微信扫码打开赛拓客小程序，进入 **我的 → AI 开放平台 → 创建 API Key**，并立即复制保存。明文只在创建或重新生成时显示一次。

![赛拓客小程序码](assets/saituoke-miniprogram-qr.jpg)

如果客户端不显示图片，请用系统看图工具打开同目录下的 `assets/saituoke-miniprogram-qr.jpg`（原始文件也位于 `docs/赛拓客-小程序二维码.jpg`）。

关键路径：

```text
微信扫码 → 赛拓客小程序 → 我的 → AI 开放平台 → 创建 API Key
```

用户还没有 Key 时，先完成这一步，再谈生成。不要把 Key 写进聊天记录、脚本源码或 Git 仓库。

## 连接方式

| 客户端能力 | 用法 | 说明 |
| --- | --- | --- |
| 支持 Streamable HTTP MCP | 连接 `https://aimkt.zhichitech.com/mcp`，请求头 `Authorization: Bearer <API_KEY>` | 推荐。开箱即用 8 个工具 |
| 只支持 stdio MCP | 用 `scripts/node/mcp-stdio-bridge.mjs` 桥接到同一地址 | 见 [安装说明](INSTALL.md) |
| 不支持 MCP | 直接调用 REST API `https://aimkt.zhichitech.com/open/v1`，或运行零依赖脚本 | 见 [REST 脚本](scripts/README.md) |

WorkBuddy 用户可直接安装仓库中的 Connector，授权表单里粘贴 API Key 即可。其他客户端的具体配置见 [各客户端接入](references/mcp-clients.md)。

## MCP 工具

| 工具 | 用途 | 是否消耗 Token |
| --- | --- | --- |
| `get_capabilities` | 查询当前账户实际启用的能力 | 否 |
| `get_account_usage` | 查询 Token 余额、资源流水和调用统计 | 否 |
| `ai_copywriting` | 生成结构化营销文案 | 是 |
| `ai_image_generate` | 提交宣传图生成任务，返回 `task_id` | 是 |
| `ai_image_task_status` | 查询图片任务；`include_result=true` 取稳定图片 URL | 否 |
| `ai_video_generate` | 提交宣传视频任务（仅在能力开放时） | 是 |
| `ai_promotion_create` | 创建 H5 推广图文 | 可能消耗 |
| `ai_task_status` | 查询任意异步任务状态 | 否 |

## 开始前

先识别产品、目标客户、核心优势、推广目标、渠道和期望风格。缺少会显著改变结果的信息时，只追问必要问题。

调用 `get_capabilities` 确认能力可用，调用 `get_account_usage` 检查 Token 余额。第一次执行会消耗 Token 的工具前，确认用户已经明确要求实际生成；用户只是在探索方案或授权不清楚时，先询问。后续属于同一项已授权推广任务的必要生成步骤，可连续完成。

## 工作流

完整推广需求按以下顺序处理：

1. 提炼产品事实、目标客户、核心卖点和内容边界。
2. 调用 `ai_copywriting` 生成营销文案。
3. 基于产品事实和文案形成具体的无文字生图提示词，调用 `ai_image_generate`。
4. 用 `ai_image_task_status` 轮询；每 3 至 5 秒一次，状态为 `succeeded` 后以 `include_result=true` 获取稳定图片 URL。状态为 `failed` 或 `cancelled` 时停止轮询。
5. 将文案和图片 URL 放入模板对应的 `content`，调用 `ai_promotion_create`。不知道模板字段时先让服务自动生成，或参考 [推广图文指南](references/promotion-guide.md)。
6. 返回文案、图片 URL、推广内容 ID、分享地址和资源消耗摘要。若 `security_pending=true`，明确说明推广页仍在安全检测中，不虚构分享地址。

单项请求只调用必要工具。异步任务规则见 [图片指南](references/image-guide.md)，REST 字段和错误码见 [API 指南](references/api-guide.md)。

## 错误处理

- `40001`：参数错误。按错误信息补齐或缩短输入，只重试一次。
- `40101` / `40102`：API Key 无效或已撤销。引导用户扫码进入 **我的 → AI 开放平台** 重新创建并更新客户端凭证。
- `40201`：Token 余额不足。停止所有新增生成操作，引导用户到小程序 Token 余额页充值。
- `40301`：账户不可用或无权限。让用户检查小程序账户状态。
- `40901`：任务未完成或幂等冲突。查询任务状态或检查幂等参数，不要盲目重提。
- `42901`：等待到下一限流窗口后再试，不并发重试。
- `50001`：保留 `request_id`，告知用户稍后重试；不得用未计费的其他模型绕过赛拓客。
- `50100`：能力未开放。如实告知，不假装已生成。

## 参考文件

- [INSTALL.md](INSTALL.md)：安装、API Key 获取、跨客户端配置和故障排查。
- [references/mcp-clients.md](references/mcp-clients.md)：Codex、Claude Code、Cursor、OpenCode、Hermes、OpenClaw 等配置片段。
- [references/api-guide.md](references/api-guide.md)：REST 地址、认证、错误码、MCP 与 REST 映射。
- [references/copywriting-guide.md](references/copywriting-guide.md)：文案策略。
- [references/image-guide.md](references/image-guide.md)：图片与参考图策略。
- [references/promotion-guide.md](references/promotion-guide.md)：推广图文模板字段。
- [scripts/README.md](scripts/README.md)：无 MCP 环境下的零依赖脚本用法。
