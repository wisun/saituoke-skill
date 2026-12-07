# 安装赛拓客 AI 营销技能包

适用于 Codex、Claude Code、WorkBuddy、Cursor、OpenCode、Hermes、OpenClaw、Gemini CLI 及其他支持 MCP 或可执行脚本的智能体。

## 1. 安装完整目录

在线安装入口：`https://www.zhichitech.com/saituoke-skill/`。让客户端读取该地址下的完整目录；`install.json` 列出了全部文件与用途。客户端不能自动下载目录时，逐个读取：

```text
https://www.zhichitech.com/saituoke-skill/SKILL.md
https://www.zhichitech.com/saituoke-skill/INSTALL.md
https://www.zhichitech.com/saituoke-skill/install.json
https://www.zhichitech.com/saituoke-skill/references/mcp-clients.md
https://www.zhichitech.com/saituoke-skill/references/api-guide.md
https://www.zhichitech.com/saituoke-skill/scripts/README.md
```

本地部署时请让客户端下载并保存**整个目录**，不要只保存 `SKILL.md`。目录结构必须保持：

```text
saotuoke-ai-marketing/
├── SKILL.md
├── INSTALL.md
├── package.json
├── agents/openai.yaml
├── assets/saituoke-miniprogram-qr.jpg
├── references/
│   ├── api-guide.md
│   ├── mcp-clients.md
│   ├── copywriting-guide.md
│   ├── image-guide.md
│   └── promotion-guide.md
└── scripts/
    ├── README.md
    ├── node/
    │   ├── mcp-stdio-bridge.mjs
    │   └── saituoke.js
    └── python/saituoke.py
```

常见安装位置：

| 客户端 | Skill 目录 |
| --- | --- |
| Codex | `~/.codex/skills/saotuoke-ai-marketing` |
| Claude Code | `~/.claude/skills/saotuoke-ai-marketing` |
| WorkBuddy | 安装本仓库的 `workbuddy-connector` Connector，自带 Skill |
| OpenCode | `~/.config/opencode/skills/saotuoke-ai-marketing` 或项目 `.opencode/skills/` |
| Hermes | `~/.hermes/skills/saotuoke-ai-marketing` |
| OpenClaw | 客户端设置中支持的 skill / knowledge 目录 |
| 其他 | 各自设置中的 skill、rules 或 knowledge 目录 |

客户端不能自动下载目录时，逐个读取并写入上述文件。缺少 `references/` 或 `scripts/` 时，智能体仍能工作，但无法处理跨客户端配置和无 MCP 场景。

## 2. 创建 API Key

用微信扫码打开赛拓客小程序：

![赛拓客小程序码](assets/saituoke-miniprogram-qr.jpg)

图片打不开时，用系统看图工具打开 `assets/saituoke-miniprogram-qr.jpg`（原始文件：`docs/赛拓客-小程序二维码.jpg`）。

进入：

```text
我的 → AI 开放平台 → 创建 API Key
```

API Key 是 32 位字母数字字符串，明文只在创建或重新生成成功时显示一次。复制后放进客户端配置。不要粘贴到聊天记录、脚本源码或 Git 仓库。

## 3. 配置 MCP Server（推荐）

服务端地址：

```text
https://aimkt.zhichitech.com/mcp
```

传输方式：Streamable HTTP。鉴权：`Authorization: Bearer <API_KEY>`。

通用配置（多数现代客户端）：

```json
{
  "mcpServers": {
    "saotuoke-ai-marketing": {
      "type": "streamableHttp",
      "url": "https://aimkt.zhichitech.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_32_CHAR_API_KEY" }
    }
  }
}
```

各客户端的字段写法不同，直接复制 [各客户端接入](references/mcp-clients.md) 中对应片段。

客户端只支持 stdio MCP 时，用内置桥接脚本，把 Key 放进环境变量：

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

脚本只依赖 Node.js 18+，不安装第三方包。Key 从环境变量读取，不写入任何配置文件以外的位置。

## 4. 安装 WorkBuddy Connector

1. 扫码打开赛拓客小程序，进入 **我的 → AI 开放平台** 创建 API Key。
2. 在 WorkBuddy 安装「赛拓客 AI 营销」Connector（目录：`workbuddy-connector`）。
3. 授权表单粘贴 API Key，点击连接。
4. 连接后先问一句「查询我的赛拓客 AI Token 余额」验证。

## 5. 验证安装

对智能体说：

```text
用赛拓客查询我的账户和 AI Token 余额
```

预期依次调用 `get_capabilities` 和 `get_account_usage`，返回账户信息、余额和调用统计。能返回余额说明 Key、网络和 MCP 连接全部正常。

没有 MCP 时，直接运行脚本验证：

```bash
export SAITUOKE_API_KEY='你的32位Key'
node scripts/node/saituoke.js me
python3 scripts/python/saituoke.py me
```

## 6. 无 MCP 客户端

任何能执行 Node.js 或 Python 的智能体都能直接用零依赖脚本调用 REST API，完成文案、图片、任务轮询和推广图文全流程。用法见 [scripts/README.md](scripts/README.md)。REST 地址与字段见 [API 指南](references/api-guide.md)。

## 7. 安全说明

- 请求只发往 `https://aimkt.zhichitech.com`；API Key 只放在 `Authorization` 请求头，不放 URL、Query 或请求体。
- Key 明文无法找回，遗失只能在小程序重新生成。重新生成后所有客户端的旧 Key 立即失效，要同步更新。
- 不要在反向代理访问日志中记录 Authorization。
- 脚本和桥接程序不会把 Key 打印到 stdout/stderr。

## 8. 故障排查

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 40101 | Key 复制不完整或环境未生效 | 重新复制，重启客户端 |
| 40102 | Key 已撤销 | 扫码进小程序重新创建并更新所有客户端 |
| 40201 | Token 余额不足 | 小程序内充值后重试 |
| 42901 | 超过每分钟 60 次限流 | 等待下一分钟，不并发重试 |
| 50100 | 能力未开放 | 以 `get_capabilities` 结果为准，不要假设视频可用 |
| 连接超时 | 客户端配置缺少 `type` 或用了错误传输名 | 对照客户端配置片段；stdio 客户端改用桥接脚本 |
| 工具列表为空 | Skill 与 MCP 是两件事 | 先按第 3 步配置 MCP，再装 Skill |
| 图片生成后没有 URL | 任务未完成或已失败 | 用 `ai_image_task_status` 查询；成功后再 `include_result=true` |
