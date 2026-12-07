#!/usr/bin/env node
// 赛拓客 MCP stdio -> Streamable HTTP 桥接（零依赖，Node.js 18+）
// 把本地 stdio 客户端的 JSON-RPC 消息转发到远程 MCP Server。
// 密钥只从 SAITUOKE_API_KEY 环境变量读取，不打印。
import http from "node:http"
import https from "node:https"
import readline from "node:readline"

const URL_ENDPOINT = process.env.SAITUOKE_MCP_URL || "https://aimkt.zhichitech.com/mcp"
const API_KEY = process.env.SAITUOKE_API_KEY || ""
const TIMEOUT = Number(process.env.SAITUOKE_MCP_TIMEOUT || 300000)

if (!API_KEY) {
  process.stderr.write("缺少 SAITUOKE_API_KEY 环境变量。扫码打开赛拓客小程序，进入「我的 → AI 开放平台」创建 API Key。\n")
  process.exit(1)
}

let sessionId = null

function emit(value) {
  process.stdout.write(JSON.stringify(value) + "\n")
}

function emitError(id, message, code = -32000) {
  emit({ jsonrpc: "2.0", id: id ?? null, error: { code, message } })
}

function parseSSEFrames(text, onEvent) {
  const normalized = text.replace(/\r\n/g, "\n")
  const frames = normalized.split("\n\n")
  for (const frame of frames) {
    const data = frame
      .split("\n")
      .filter(line => line.startsWith("data:"))
      .map(line => line.slice(5).trimStart())
      .join("\n")
      .trim()
    if (!data || data === "[DONE]") continue
    try {
      onEvent(JSON.parse(data))
    } catch {
      // 非 JSON 事件忽略，避免污染 stdio 通道
    }
  }
}

function forward(message) {
  return new Promise(resolve => {
    const target = new URL(URL_ENDPOINT)
    const transport = target.protocol === "http:" ? http : https
    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: "Bearer " + API_KEY,
    }
    if (sessionId) headers["Mcp-Session-Id"] = sessionId

    const payload = Buffer.from(JSON.stringify(message), "utf8")
    headers["Content-Length"] = String(payload.length)

    const req = transport.request(target, { method: "POST", headers, timeout: TIMEOUT }, response => {
      const chunks = []
      response.on("data", chunk => chunks.push(chunk))
      response.on("end", () => {
        const newSession = response.headers["mcp-session-id"]
        if (newSession) sessionId = Array.isArray(newSession) ? newSession[0] : newSession

        const status = response.statusCode || 0
        const raw = Buffer.concat(chunks).toString("utf8")
        if (status === 202 || !raw.trim()) {
          resolve()
          return
        }
        if (status < 200 || status >= 300) {
          let detail = raw.slice(0, 500)
          try {
            const parsed = JSON.parse(raw)
            detail = parsed.error?.message || parsed.message || detail
          } catch {
            // 非 JSON 错误体，直接使用原文片段
          }
          emitError(message.id, "MCP HTTP " + status + ": " + detail)
          resolve()
          return
        }

        const contentType = String(response.headers["content-type"] || "")
        try {
          if (contentType.includes("text/event-stream")) {
            parseSSEFrames(raw, emit)
          } else {
            emit(JSON.parse(raw))
          }
        } catch (error) {
          emitError(message.id, "无法解析 MCP 响应：" + error.message)
        }
        resolve()
      })
    })

    req.on("timeout", () => {
      req.destroy()
      emitError(message.id, "MCP 请求超时（" + TIMEOUT + "ms）")
      resolve()
    })
    req.on("error", error => {
      emitError(message.id, "MCP 连接失败：" + error.message)
      resolve()
    })
    req.write(payload)
    req.end()
  })
}

const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
// 串行转发：initialize 必须先完成并拿到 Mcp-Session-Id，后续请求才能复用会话。
let queue = Promise.resolve()

lines.on("line", line => {
  const text = line.trim()
  if (!text) return
  let message
  try {
    message = JSON.parse(text)
  } catch {
    emitError(null, "stdin 不是合法 JSON-RPC 消息")
    return
  }
  queue = queue.then(() => forward(message))
})

lines.on("close", async () => {
  await queue
  process.exit(0)
})
