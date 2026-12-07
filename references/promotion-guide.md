# 推广图文指南

推广图文使用赛拓客现有模板系统。优先传入已经核对的文案与稳定图片 URL；未知字段可省略，由服务生成模板内容。

默认模板为 `template-01`。常用字段包括 `title`、`subtitle`、`description`、`cover`、`cta_text`、`cta_url`，具体允许字段由服务端模板定义决定。不要提交 HTML、CSS、JavaScript 或统计代码。

创建结果可能因微信内容安全检测返回 `security_pending`。此时保留推广内容 ID，提示用户稍后在小程序中查看并发布，不把空的 `share_url` 当作可用链接。
