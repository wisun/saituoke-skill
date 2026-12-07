# 零依赖 REST 脚本

客户端不支持 MCP 时，用这些脚本直接调用赛拓客 Open API。只依赖 Node.js 18+ 或 Python 3 标准库，不安装第三方包。

## 配置密钥

API Key 在小程序「我的 → AI 开放平台」创建，扫码图片见 `../assets/saituoke-miniprogram-qr.jpg`。

```bash
export SAITUOKE_API_KEY='你的32位Key'
# 可选，默认 https://aimkt.zhichitech.com/open/v1
export SAITUOKE_API_BASE='https://aimkt.zhichitech.com/open/v1'
```

脚本也接受 `--api-key` 和 `--base-url` 参数，并按顺序读取 `--env-file`、当前目录 `.env`、`~/.config/saituoke/.env`、`~/.env`。不要把包含真实 Key 的 `.env` 提交到 Git。

## 命令

```bash
# 账户与能力
node scripts/node/saituoke.js me
node scripts/node/saituoke.js usage
node scripts/node/saituoke.js capabilities
python3 scripts/python/saituoke.py usage

# 营销文案（消耗 Token）
node scripts/node/saituoke.js copywriting '{"product_name":"海南热带果干","product_description":"低温烘干果干","count":2}'

# 图片任务（消耗 Token）
node scripts/node/saituoke.js image '{"prompt":"产品静物摄影，不在图中生成文字","aspect_ratio":"4:5"}'
node scripts/node/saituoke.js task TASK_ID
node scripts/node/saituoke.js task TASK_ID --result

# 上传参考图，返回可传给 reference_images / image_url 的 COS URL
node scripts/node/saituoke.js upload ./reference.png

# 推广图文（可能消耗 Token）
node scripts/node/saituoke.js promotion '{"product_name":"海南热带果干","product_description":"低温烘干果干","template_id":"template-01","content":{"title":"企业礼赠方案"}}'
```

Python 版本命令与参数完全一致：

```bash
python3 scripts/python/saituoke.py me
python3 scripts/python/saituoke.py copywriting '{"product_name":"...","product_description":"..."}'
```

`--input params.json` 可从文件读取 JSON 请求体，`--idempotency-key stable-key` 用于重试同一笔业务请求。所有成功输出是 JSON，失败时向 stderr 输出 `{ "ok": false, "code": ..., "message": ..., "request_id": ... }` 并以非零状态退出。脚本不打印密钥。

## 完整推广流程（无 MCP）

```bash
export SAITUOKE_API_KEY='...'
node scripts/node/saituoke.js capabilities
node scripts/node/saituoke.js usage
node scripts/node/saituoke.js copywriting '{"product_name":"...","product_description":"...","count":2}' > copy.json
node scripts/node/saituoke.js image '{"prompt":"..."}' > image-task.json
# 从 image-task.json 读取 task_id，每 3-5 秒查一次
node scripts/node/saituoke.js task "$TASK_ID"
node scripts/node/saituoke.js task "$TASK_ID" --result > image-result.json
# 从 image-result.json 读取 url，放入 content.cover
node scripts/node/saituoke.js promotion '{"product_name":"...","product_description":"...","content":{"cover":"稳定URL"}}'
```

## stdio → Streamable HTTP 桥接

只支持 stdio MCP 的客户端用 `node/scripts/mcp-stdio-bridge.mjs`。它把客户端的 JSON-RPC 消息转发到远程 MCP Server，从环境变量读取 API Key，不需要任何 npm 依赖。

```bash
export SAITUOKE_API_KEY='你的32位Key'
node scripts/node/mcp-stdio-bridge.mjs
```

客户端配置示例：

```json
{
  "mcpServers": {
    "saotuoke-ai-marketing": {
      "command": "node",
      "args": ["/绝对路径/saotuoke-ai-marketing/scripts/node/mcp-stdio-bridge.mjs"],
      "env": { "SAITUOKE_API_KEY": "YOUR_32_CHAR_API_KEY" }
    }
  }
}
```

可选环境变量：`SAITUOKE_MCP_URL`（默认 `https://aimkt.zhichitech.com/mcp`）、`SAITUOKE_MCP_TIMEOUT`（毫秒，默认 300000）。桥接程序把远程响应原样写回 stdout，不打印密钥。
