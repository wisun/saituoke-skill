#!/usr/bin/env python3
"""赛拓客 Open API 零依赖客户端（Python 3 标准库）。用法见 scripts/README.md。"""
import json
import os
import sys
import uuid
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

DEFAULT_BASE = "https://aimkt.zhichitech.com/open/v1"


def parse_args(argv):
    opts, positional = {}, []
    i = 0
    while i < len(argv):
        item = argv[i]
        if item.startswith("--"):
            key = item[2:]
            nxt = argv[i + 1] if i + 1 < len(argv) else None
            if nxt is None or nxt.startswith("--"):
                opts[key] = True
            else:
                opts[key] = nxt
                i += 1
        else:
            positional.append(item)
        i += 1
    return opts, positional


def read_env_file(path):
    values = {}
    try:
        lines = Path(path).read_text(encoding="utf-8").splitlines()
    except OSError:
        return values
    for line in lines:
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        key, value = key.strip(), value.strip()
        if not key or not key.replace("_", "").isalnum():
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        values[key] = value
    return values


def resolve_config(opts):
    config = {}
    for file in (
        Path.home() / ".env",
        Path.home() / ".config" / "saituoke" / ".env",
        Path.cwd() / ".env",
    ):
        config.update(read_env_file(file))
    if opts.get("env-file") and opts["env-file"] is not True:
        config.update(read_env_file(opts["env-file"]))

    api_key = opts.get("api-key") or os.environ.get("SAITUOKE_API_KEY") or config.get("SAITUOKE_API_KEY")
    if not api_key:
        raise RuntimeError("缺少 API Key：设置 SAITUOKE_API_KEY 或使用 --api-key。扫码小程序「我的 → AI 开放平台」创建。")
    base_url = (
        opts.get("base-url")
        or os.environ.get("SAITUOKE_API_BASE")
        or config.get("SAITUOKE_API_BASE")
        or DEFAULT_BASE
    )
    timeout = int(opts.get("timeout") or os.environ.get("SAITUOKE_TIMEOUT") or 300000)
    return str(api_key), str(base_url).rstrip("/"), timeout


def multipart_body(file_path):
    boundary = "----saituoke-" + uuid.uuid4().hex
    file = Path(file_path)
    name = file.name.replace('"', "")
    mime = {
        ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
        ".webp": "image/webp", ".gif": "image/gif",
    }.get(file.suffix.lower(), "application/octet-stream")
    head = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{name}"\r\n'
        f"Content-Type: {mime}\r\n\r\n"
    ).encode()
    tail = f"\r\n--{boundary}--\r\n".encode()
    return head + file.read_bytes() + tail, f"multipart/form-data; boundary={boundary}"


def request(config, method, api_path, body=None, idempotency_key=None, multipart=None):
    api_key, base_url, timeout = config
    headers = {"Authorization": "Bearer " + api_key, "Accept": "application/json"}
    if multipart:
        payload, content_type = multipart
        headers["Content-Type"] = content_type
    elif body is not None:
        payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    else:
        payload = None
    if idempotency_key:
        headers["Idempotency-Key"] = str(idempotency_key)

    req = urllib.request.Request(
        base_url + api_path, data=payload, method=method, headers=headers
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout / 1000) as response:
            status = response.status
            text = response.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        status = exc.code
        text = exc.read().decode("utf-8", errors="replace")

    try:
        parsed = json.loads(text)
    except json.JSONDecodeError:
        error = RuntimeError("响应不是合法 JSON（HTTP " + str(status) + "）")
        error.raw = text[:500]
        error.http_status = status
        raise error
    if status < 200 or status >= 300 or parsed.get("code") != 0:
        error = RuntimeError(parsed.get("message") or ("HTTP " + str(status)))
        error.code = parsed.get("code")
        error.request_id = parsed.get("request_id")
        error.http_status = status
        raise error
    return {"data": parsed.get("data"), "request_id": parsed.get("request_id"), "http_status": status}


def read_body(opts, positional):
    if opts.get("input") and opts["input"] is not True:
        return json.loads(Path(opts["input"]).read_text(encoding="utf-8"))
    if opts.get("data") and opts["data"] is not True:
        return json.loads(str(opts["data"]))
    if positional:
        return json.loads(positional[0])
    return {}


def main():
    opts, positional = parse_args(sys.argv[1:])
    command = positional.pop(0) if positional else ""
    config = resolve_config(opts)
    idem = opts.get("idempotency-key") if opts.get("idempotency-key") is not True else None

    if command == "me":
        result = request(config, "GET", "/me")
    elif command == "capabilities":
        result = request(config, "GET", "/capabilities")
    elif command == "usage":
        result = request(config, "GET", "/usage")
    elif command in ("copywriting", "image", "video", "promotion"):
        paths = {
            "copywriting": "/ai/copywriting",
            "image": "/ai/image/generate",
            "video": "/ai/video/generate",
            "promotion": "/ai/promotion/create",
        }
        result = request(config, "POST", paths[command], read_body(opts, positional), idem or uuid.uuid4().hex)
    elif command == "task":
        task_id = positional[0] if positional else ""
        if not task_id:
            raise RuntimeError("缺少 task_id")
        suffix = "/result" if opts.get("result") else ""
        result = request(config, "GET", "/tasks/" + urllib.parse.quote(task_id, safe="") + suffix)
    elif command == "upload":
        file_path = positional[0] if positional else ""
        if not Path(file_path).is_file():
            raise RuntimeError("文件不存在：" + file_path)
        result = request(config, "POST", "/files/images", multipart=multipart_body(file_path))
    else:
        raise RuntimeError("未知命令：" + command + "。可用：me, capabilities, usage, copywriting, image, video, promotion, task, upload")

    sys.stdout.write(json.dumps(result, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001 - CLI 统一输出 JSON 错误
        sys.stderr.write(json.dumps({
            "ok": False,
            "code": getattr(exc, "code", "client_error"),
            "message": str(exc),
            "request_id": getattr(exc, "request_id", None),
            "http_status": getattr(exc, "http_status", None),
            "raw": getattr(exc, "raw", None),
        }, ensure_ascii=False, indent=2) + "\n")
        sys.exit(1)
