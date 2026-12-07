# API 指南

## 获取 API Key

微信扫码打开赛拓客小程序（图片：`assets/saituoke-miniprogram-qr.jpg`），进入 **我的 → AI 开放平台 → 创建 API Key**。明文只在创建或重新生成时显示一次。

## 两种入口

| 入口 | 地址 | 认证 |
| --- | --- | --- |
| MCP（首选） | `https://aimkt.zhichitech.com/mcp` | `Authorization: Bearer <API_KEY>` |
| REST | `https://aimkt.zhichitech.com/open/v1` | `Authorization: Bearer <API_KEY>` |

MCP 使用 Streamable HTTP。各客户端配置见 [mcp-clients.md](mcp-clients.md)。REST 客户端可运行 `scripts/` 下的零依赖脚本。

禁止在 URL、Query 参数或请求正文中传递 API Key。禁止提交 `user_id`；用户身份完全由 API Key 确定。

## REST 接口

| 方法 | 路径 | 用途 | 消耗 Token |
| --- | --- | --- | --- |
| GET | `/me` | 当前用户与资源概况 | 否 |
| GET | `/capabilities` | 实际启用的开放能力 | 否 |
| GET | `/usage` | Token 钱包、权威流水、调用统计 | 否 |
| POST | `/files/images` | 上传参考图到腾讯 COS（multipart，字段 `file`，单图 ≤ 10 MB） | 否 |
| POST | `/ai/copywriting` | 生成营销文案 | 是 |
| POST | `/ai/image/generate` | 提交图片生成任务 | 是 |
| POST | `/ai/video/generate` | 提交视频生成任务（能力开放时） | 是 |
| POST | `/ai/promotion/create` | 创建 H5 推广图文 | 可能消耗 |
| GET | `/tasks/{task_id}` | 查询任务状态 | 否 |
| GET | `/tasks/{task_id}/result` | 成功任务的稳定结果 URL | 否 |

默认限流：每个 API Key 每分钟 60 次。

## MCP 工具与 REST 映射

| MCP Tool | 对应 REST API |
| --- | --- |
| `get_capabilities` | `GET /capabilities` |
| `get_account_usage` | `GET /usage` |
| `ai_copywriting` | `POST /ai/copywriting` |
| `ai_image_generate` | `POST /ai/image/generate` |
| `ai_image_task_status` | `GET /tasks/{id}` 或 `/result` |
| `ai_video_generate` | `POST /ai/video/generate` |
| `ai_promotion_create` | `POST /ai/promotion/create` |
| `ai_task_status` | `GET /tasks/{id}` |

## 响应结构

```json
{ "code": 0, "message": "success", "data": {}, "request_id": "..." }
```

业务成功的判定：**HTTP 2xx 且 `code === 0`**。失败时保留 `request_id` 便于排障。查询成功一般为 200，创建任务或内容为 201。

## 错误码

| code | HTTP | 含义 | 处理 |
| --- | ---: | --- | --- |
| `40001` | 400 | 参数错误 | 检查必填字段、长度和取值，只重试一次 |
| `40101` | 401 | API Key 无效 | 检查 Key 是否复制完整 |
| `40102` | 401 | API Key 已撤销 | 重新创建并更新客户端配置 |
| `40201` | 402 | AI Token 余额不足 | 停止生成，引导用户充值 |
| `40301` | 403 | 账户不可用或无权限 | 检查用户状态 |
| `40901` | 409 | 任务未完成或幂等冲突 | 查询任务状态，检查幂等参数 |
| `42901` | 429 | 请求频率超限 | 等待下一分钟窗口，不并发重试 |
| `50001` | 500/502/503 | 内部或上游异常 | 保存 `request_id`，稍后重试 |
| `50100` | 501 | 当前能力未开放 | 以 `get_capabilities` 为准 |

## 幂等和重试

写操作携带 `Idempotency-Key`（≤ 128 字符）：同一业务请求重试必须复用同一值，不同业务操作不能复用，同一 Key 不能配合不同参数。网络超时不代表任务没创建；图片或视频提交超时后先按幂等 Key 或任务 ID 查询，避免重复扣费。

异步任务状态：`pending`、`processing`、`succeeded`、`failed`、`cancelled`。图片任务每 3 至 5 秒查询一次，最多等 10 分钟；成功后用 `/result` 的稳定 URL，不用上游临时地址。

## 参考图

REST 客户端先用 `POST /files/images`（multipart 字段 `file`）把本地图片上传到赛拓客 COS，再把返回的 `data.url` 传入图片生成的 `reference_images` 或视频生成的 `image_url`。不传图片时仍可纯提示词生成。图片结果已转存到赛拓客对象存储，可直接用于推广图文 `content.cover`。
