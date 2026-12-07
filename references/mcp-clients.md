# 各客户端接入配置

赛拓客 MCP Server：`https://aimkt.zhichitech.com/mcp`，Streamable HTTP，鉴权头 `Authorization: Bearer <API_KEY>`。

完整 Skill 包在线地址：`https://www.zhichitech.com/saituoke-skill/`，智能体可直接从该地址读取本文件和其他原始文档。

所有配置中的 `YOUR_32_CHAR_API_KEY` 替换为小程序「我的 → AI 开放平台」创建的 32 位 Key。扫码图片见 `assets/saituoke-miniprogram-qr.jpg`。

**通用规则**：客户端支持自定义 HTTP 请求头时直连；不支持时改用本包 `scripts/node/mcp-stdio-bridge.mjs` 的 stdio 配置。工具调用失败先查 Key、再查 `type`/`transport` 字段。

## WorkBuddy

优先安装本仓库 `workbuddy-connector` Connector，授权表单粘贴 Key 即可。

手动配置 MCP 时编辑 `~/.workbuddy/mcp.json`，合并到 `mcpServers`：

```json
{
  "mcpServers": {
    "saotuoke-ai-marketing": {
      "type": "streamableHttp",
      "url": "https://aimkt.zhichitech.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_32_CHAR_API_KEY" },
      "timeout": 30000
    }
  }
}
```

保存后在连接器管理页信任新服务器。Connector 目录里的 Skill 会随连接器一起加载。

## Codex

编辑 `~/.codex/config.toml`，用环境变量传递 Key，避免明文落盘：

```toml
[mcp_servers."saotuoke-ai-marketing"]
url = "https://aimkt.zhichitech.com/mcp"
bearer_token_env_var = "SAITUOKE_API_KEY"
```

启动终端前设置：

```bash
export SAITUOKE_API_KEY='你的32位Key'
```

`bearer_token_env_var` 让 Codex 自动发送 `Authorization: Bearer <环境变量值>`。IDE 扩展里也可以选择 Streamable HTTP 并填 URL 与鉴权头。验证：`codex mcp list`，TUI 里用 `/mcp` 查看工具。

## Claude Code

命令行：

```bash
claude mcp add --transport http saotuoke-ai-marketing \
  https://aimkt.zhichitech.com/mcp \
  --header "Authorization: Bearer YOUR_32_CHAR_API_KEY"
```

项目级 `.mcp.json` 或用户级 `~/.claude.json`：

```json
{
  "mcpServers": {
    "saotuoke-ai-marketing": {
      "type": "http",
      "url": "https://aimkt.zhichitech.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_32_CHAR_API_KEY" }
    }
  }
}
```

`type` 必须是 `http`（`streamable-http` 是等价别名）。只有 `url` 没有 `type` 会被当成 stdio 并跳过。验证：`claude mcp list`。

## OpenCode

编辑 `~/.config/opencode/opencode.json`（或项目 `opencode.jsonc`）：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "saotuoke-ai-marketing": {
      "type": "remote",
      "url": "https://aimkt.zhichitech.com/mcp",
      "oauth": false,
      "headers": { "Authorization": "Bearer {env:SAITUOKE_API_KEY}" },
      "enabled": true
    }
  }
}
```

`{env:SAITUOKE_API_KEY}` 从环境变量读取，避免 Key 写进配置文件。设置 `oauth: false` 防止客户端把 401 误判为需要 OAuth 登录。验证：`opencode mcp list`。

## Hermes

编辑 `~/.hermes/config.yaml`：

```yaml
mcp_servers:
  saotuoke-ai-marketing:
    url: "https://aimkt.zhichitech.com/mcp"
    headers:
      Authorization: "Bearer ${env:SAITUOKE_API_KEY}"
    enabled: true
    timeout: 120
```

修改后用 `/reload-mcp` 重新加载。工具名形如 `mcp_saotuoke_ai_marketing_ai_copywriting`。Hermes 也支持 stdio 桥接：`command: "node"`，`args: ["/绝对路径/scripts/node/mcp-stdio-bridge.mjs"]`，`env: { SAITUOKE_API_KEY: "..." }`。

## Cursor

编辑 `~/.cursor/mcp.json`（全局）或项目 `.cursor/mcp.json`：

```json
{
  "mcpServers": {
    "saotuoke-ai-marketing": {
      "url": "https://aimkt.zhichitech.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_32_CHAR_API_KEY" }
    }
  }
}
```

如果当前 Cursor 版本不接受 `headers`，改用 stdio 桥接配置。调试：输出面板选择「MCP Logs」。

## Gemini CLI

编辑 `~/.gemini/settings.json`：

```json
{
  "mcpServers": {
    "saotuoke-ai-marketing": {
      "httpUrl": "https://aimkt.zhichitech.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_32_CHAR_API_KEY" }
    }
  }
}
```

不同版本字段名可能是 `url` 或 `httpUrl`；以客户端报错提示为准，失败时改用桥接。

## Windsurf / Cline / Continue 等 IDE 插件

先尝试通用 JSON：

```json
{
  "mcpServers": {
    "saotuoke-ai-marketing": {
      "url": "https://aimkt.zhichitech.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_32_CHAR_API_KEY" }
    }
  }
}
```

插件配置文件位置由客户端决定（如 Windsurf 的 `~/.codeium/windsurf/mcp_config.json`）。字段不支持 `headers` 时一律用桥接：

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

## OpenClaw 及其他智能体

客户端有 MCP 配置界面时，选择 Streamable HTTP / Remote，填 URL `https://aimkt.zhichitech.com/mcp`，鉴权头 `Authorization: Bearer <API_KEY>`。

只能配置本地命令时，用上面的 stdio 桥接。完全没有 MCP 时，直接执行 `scripts/node/saituoke.js` 或 `scripts/python/saituoke.py` 调用 REST API，见 [scripts/README.md](../scripts/README.md)。

## 常见问题

| 问题 | 排查 |
| --- | --- |
| 工具列表为空 | 先配置 MCP，再装 Skill；两者独立 |
| 报 `url but no type` | Claude Code 的 JSON 缺 `"type": "http"` |
| 40101 / 40102 | Key 复制错误或已撤销，回小程序重新创建 |
| 连接超时 | 确认网络可访问 `aimkt.zhichitech.com`，代理未拦截 |
| 超时发生在图片生成 | 单次工具调用很快，图片是异步任务；用任务状态工具轮询 |
| 想换 Key | 小程序重新生成后，同步更新所有客户端配置并重启 |
