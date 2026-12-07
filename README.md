# Saituoke AI Marketing Skill

> 赛拓客 AI 营销 · 智能体开放平台
> One-line marketing content for AI agents — copywriting, images, videos, and H5 promo pages.

**Official docs:** https://www.zhichitech.com/saituoke-skill/

---

## What is this

**Saituoke (赛拓客)** is an AI marketing platform. This repository is its open-platform Skill package. It lets mainstream AI agents call Saituoke's marketing capabilities through natural language — **no coding required**.

Available capabilities:

- **AI copywriting** — social posts, slogans, product descriptions
- **AI image generation** — product photos, posters
- **AI video generation**
- **H5 promotional pages**
- **Account info & AI token balance** queries

Supported agents: **WorkBuddy, Codex, Claude Code, Cursor, OpenCode, Hermes, Gemini CLI, Windsurf, Cline**, and other agents that support MCP.

---

## Quick start — 3 steps

### 1. Get your API Key

Scan the WeChat mini-program QR code (`assets/saituoke-miniprogram-qr.jpg`) → **Me (我的)** → **AI Open Platform (AI 开放平台)** → **Create API Key**. Copy it right away — the plaintext is shown **only once**.

### 2. Ask your AI agent to install it

Send the following message to your agent, replacing the placeholder with your key:

```text
I want to use the Saituoke AI Marketing Skill.
Please read https://www.zhichitech.com/saituoke-skill/ and install the full Skill package, configure the MCP connection, then verify by checking my account balance.
My API Key is: <paste-your-key-here>
Install it and let me know when it is ready. From now on, when I say "use Saituoke ...", just do it.
```

### 3. Just talk

```
"Write 3 social media posts for dried fruit with Saituoke"
"Generate a 4:5 product poster with Saituoke"
"Create an H5 promo page for my new product"
"Check my Saituoke balance"
```

---

## MCP endpoint

| Field | Value |
| --- | --- |
| URL | `https://aimkt.zhichitech.com/mcp` |
| Transport | Streamable HTTP |
| Authorization | `Authorization: Bearer <API_KEY>` |
| Machine-readable manifest | [`install.json`](install.json) |

Client-specific config snippets: [`references/mcp-clients.md`](references/mcp-clients.md)

---

## Repository layout

```
SKILL.md / SKILL.html          Skill entry: triggers, tools, workflow
INSTALL.md / INSTALL.html      Full installation & troubleshooting
references/                    Client configs, API guide, content guides
scripts/                       Zero-dependency REST clients + stdio bridge
assets/saituoke-miniprogram-qr.jpg   QR code to get your API Key
install.json                   Machine-readable install manifest for agents
```

---

## Security

- Keep your API Key private. Never paste it into a public chat or commit it to a repository.
- The plaintext key is shown only once. Regenerate it in the mini-program if lost.
- Copywriting, images, and videos all consume AI tokens. Check your balance in the mini-program.

---

## 中文说明

**赛拓客 AI 营销 Skill** 让 WorkBuddy、Codex、Claude Code、Cursor 等主流智能体直接用大白话调用赛拓客的营销能力：文案、宣传图、视频、H5 推广页，以及账户余额查询。

**三步开始**：微信扫码（见 `assets/saituoke-miniprogram-qr.jpg`）→「我的 → AI 开放平台 → 创建 API Key」（明文只显示一次）；把上面的安装口令发给智能体，它会自动读官网、装技能、配连接；装好后直接说「用赛拓客写 3 条文案」即可。

**完全不懂技术也没关系**：全程只跟 WorkBuddy 对话，不用碰代码和配置文件。

完整文档：https://www.zhichitech.com/saituoke-skill/
