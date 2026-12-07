#!/usr/bin/env node
// 赛拓客 Open API 零依赖客户端（Node.js 18+）
// 用法见 scripts/README.md。密钥只从参数、环境变量或本地 .env 读取，不打印。
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const http = require("node:http")
const https = require("node:https")
const { randomUUID } = require("node:crypto")

const DEFAULT_BASE = "https://aimkt.zhichitech.com/open/v1"

function parseArgs(argv) {
  const opts = {}
  const positional = []
  for (let i = 0; i < argv.length; i++) {
    const item = argv[i]
    if (item.startsWith("--")) {
      const key = item.slice(2)
      const next = argv[i + 1]
      if (next === undefined || next.startsWith("--")) {
        opts[key] = true
      } else {
        opts[key] = next
        i++
      }
    } else {
      positional.push(item)
    }
  }
  return { opts, positional }
}

function readEnvFile(file) {
  if (!file || !fs.existsSync(file)) return {}
  const values = {}
  const text = fs.readFileSync(file, "utf8")
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!match) continue
    let value = match[2]
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    values[match[1]] = value
  }
  return values
}

function resolveConfig(opts) {
  const config = Object.assign(
    {},
    readEnvFile(path.join(os.homedir(), ".env")),
    readEnvFile(path.join(os.homedir(), ".config", "saituoke", ".env")),
    readEnvFile(path.join(process.cwd(), ".env")),
    readEnvFile(opts["env-file"])
  )
  const apiKey = opts["api-key"] || process.env.SAITUOKE_API_KEY || config.SAITUOKE_API_KEY
  if (!apiKey) {
    const error = new Error("缺少 API Key：设置 SAITUOKE_API_KEY 或使用 --api-key。扫码小程序「我的 → AI 开放平台」创建。")
    error.code = "missing_api_key"
    throw error
  }
  const baseURL = opts["base-url"] || process.env.SAITUOKE_API_BASE || config.SAITUOKE_API_BASE || DEFAULT_BASE
  const timeout = Number(opts.timeout || process.env.SAITUOKE_TIMEOUT || 300000)
  return { apiKey: String(apiKey), baseURL: String(baseURL).replace(/\/+$/, ""), timeout }
}

function buildMultipart(filePath) {
  const boundary = "----saituoke-" + randomUUID()
  const name = path.basename(filePath).replace(/"/g, "")
  const data = fs.readFileSync(filePath)
  const ext = path.extname(name).toLowerCase()
  const mime = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif" }[ext] || "application/octet-stream"
  const head = Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: ${mime}\r\n\r\n`)
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`)
  return {
    buffer: Buffer.concat([head, data, tail]),
    contentType: `multipart/form-data; boundary=${boundary}`
  }
}

function request(config, method, apiPath, body, extra = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(config.baseURL + apiPath)
    const transport = target.protocol === "http:" ? http : https
    const headers = {
      Authorization: "Bearer " + config.apiKey,
      Accept: "application/json"
    }
    let payload
    if (extra.multipart) {
      headers["Content-Type"] = extra.multipart.contentType
      payload = extra.multipart.buffer
    } else if (body !== undefined) {
      payload = Buffer.from(JSON.stringify(body), "utf8")
      headers["Content-Type"] = "application/json"
    }
    if (payload) headers["Content-Length"] = String(payload.length)
    if (extra.idempotencyKey) headers["Idempotency-Key"] = String(extra.idempotencyKey)

    const req = transport.request(target, { method, headers, timeout: config.timeout }, response => {
      const chunks = []
      response.on("data", chunk => chunks.push(chunk))
      response.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8")
        let parsed
        try {
          parsed = JSON.parse(text)
        } catch {
          const error = new Error("响应不是合法 JSON（HTTP " + response.statusCode + "）")
          error.httpStatus = response.statusCode
          error.raw = text.slice(0, 500)
          reject(error)
          return
        }
        if (response.statusCode < 200 || response.statusCode >= 300 || parsed.code !== 0) {
          const error = new Error(parsed.message || "HTTP " + response.statusCode)
          error.code = parsed.code
          error.requestId = parsed.request_id
          error.httpStatus = response.statusCode
          reject(error)
          return
        }
        resolve({ data: parsed.data, request_id: parsed.request_id, http_status: response.statusCode })
      })
    })
    req.on("timeout", () => req.destroy(new Error("请求超时")))
    req.on("error", reject)
    if (payload) req.write(payload)
    req.end()
  })
}

function readBody(opts, positional) {
  if (opts.input && opts.input !== true) return JSON.parse(fs.readFileSync(String(opts.input), "utf8"))
  if (opts.data && opts.data !== true) return JSON.parse(String(opts.data))
  if (positional[0]) return JSON.parse(positional[0])
  return {}
}

async function main() {
  const { opts, positional } = parseArgs(process.argv.slice(2))
  const command = positional.shift()
  const config = resolveConfig(opts)
  const idem = opts["idempotency-key"] && opts["idempotency-key"] !== true ? opts["idempotency-key"] : undefined

  switch (command) {
    case "me":
      return request(config, "GET", "/me")
    case "capabilities":
      return request(config, "GET", "/capabilities")
    case "usage":
      return request(config, "GET", "/usage")
    case "copywriting":
      return request(config, "POST", "/ai/copywriting", readBody(opts, positional), { idempotencyKey: idem || randomUUID() })
    case "image":
      return request(config, "POST", "/ai/image/generate", readBody(opts, positional), { idempotencyKey: idem || randomUUID() })
    case "video":
      return request(config, "POST", "/ai/video/generate", readBody(opts, positional), { idempotencyKey: idem || randomUUID() })
    case "promotion":
      return request(config, "POST", "/ai/promotion/create", readBody(opts, positional), { idempotencyKey: idem || randomUUID() })
    case "task": {
      const taskId = encodeURIComponent(String(positional[0] || ""))
      if (!taskId) throw new Error("缺少 task_id")
      const suffix = opts.result ? "/result" : ""
      return request(config, "GET", "/tasks/" + taskId + suffix)
    }
    case "upload": {
      const filePath = String(positional[0] || "")
      if (!fs.existsSync(filePath)) throw new Error("文件不存在：" + filePath)
      return request(config, "POST", "/files/images", undefined, { multipart: buildMultipart(filePath) })
    }
    default:
      throw new Error("未知命令：" + command + "。可用：me, capabilities, usage, copywriting, image, video, promotion, task, upload")
  }
}

main().then(result => {
  process.stdout.write(JSON.stringify(result, null, 2) + "\n")
}).catch(error => {
  process.stderr.write(JSON.stringify({
    ok: false,
    code: error.code || "client_error",
    message: error.message,
    request_id: error.requestId,
    http_status: error.httpStatus,
    raw: error.raw
  }, null, 2) + "\n")
  process.exitCode = 1
})
