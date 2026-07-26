---
description: Arya 的安全红线：本地优先隐私承诺、XSS 面、无密钥硬编码
globs: "src/**"
---

# 安全规范

## 项目暴露面（先认清，再对照）

纯前端 SPA，无后端、无数据库、无登录鉴权。因此 **SQL 注入、访问控制、会话管理等维度不适用**；真实风险集中在三处：

1. Markdown → HTML 渲染的 XSS
2. 图床上传（唯一出网的用户数据）
3. 外部 CDN / 动态脚本注入

## 铁律：本地优先的隐私承诺

README 与 `/about-arya` 页面向用户承诺"编辑内容只在本地保存，不上传服务器"。

- **禁止新增任何把文档正文发往远端的代码**（同步、云备份、AI 处理、错误上报带正文等）
- 确有需要 → 必须默认关闭 + 显式用户授权 + 同步更新 `src/config/about.js` 与 README 的隐私表述
- 现有唯一例外是图床上传（`src/pages/Main.vue` → `POST https://sm.ms/api/upload`），用户主动插图才触发；改动此处需评估是否扩大了数据外泄面

## XSS

- Markdown 渲染完全交给 vditor，**禁止自行 `v-html` 渲染用户内容**
- 升级 vditor 属安全相关变更：先查 release note 的 XSS 修复项，勿随手锁旧版
- 导出链路里拼接 HTML 字符串时（`src/pages/ExportDocx.vue:exportAndDownloadDocx` 用模板串包 `innerHTML`），只允许拼接**已由 vditor 渲染过的 DOM innerHTML**，禁止直接插入原始用户输入

```js
// Bad — 把用户原文塞进 HTML 模板
const fullHtml = `<body>${this.pdata}</body>`

// Good — 取 vditor 已渲染并净化过的 DOM
const htmlContent = contentElement.innerHTML
```

## 文件上传与导入

- 图片上传：类型交给图床校验，大小上限 5MB 已配在 `Main.vue` 的 `upload.max`，**不得放宽**
- 文件导入：`accept` 限定 `.md,.markdown,text/markdown`（`HeaderNav.vue:onImportClick`）。新增可导入类型前先确认渲染路径不会执行脚本
- 导入内容一律按纯文本 `readAsText` 处理，禁止 `eval`、`new Function`、`innerHTML` 直塞

## 动态脚本与外部资源

- 现有动态 `<script>` 注入仅一处：`ExportDocx.vue:loadHTMLtoDOCX` 加载**本域** `/vendor/html-to-docx.browser.js`。新增动态注入必须是本域路径，**禁止注入用户可控 URL**
- 外部 CDN 依赖：`ExportPPT.vue` 从 jsDelivr 拉 reveal.js 插件。新增第三方 CDN 需评审；优先改为本地打包
- 第三方 iframe / 远程模板：一律不引入

## 密钥与配置

- 本项目**无任何密钥**，也不应引入需要密钥的调用。若将来必须：走构建期环境变量，**禁止硬编码到 `src/`**（前端产物里的"密钥"等同公开，能公开才能放）
- `arya.config.js` 已在 `.gitignore`；`arya.config.sample.js` 只放结构不放值
- 禁止提交：`.env*`、`arya.config.js`、任何含真实 token 的文件

## 日志与埋点

- 埋点 label 禁止携带文档正文、文件内容、可识别个人信息
- 现有 `trackEvent('header_import_success', 'header', title)` 传的是文件名——已属边界，**不要再往里加内容片段**
- 生产代码禁止 `debugger`（eslint `no-debugger` 为 error，会直接拦下）

## 依赖

- 审计命令：`pnpm audit`，高危漏洞阻断合入
- **安装脚本默认拦截**：pnpm 10+ 不自动运行依赖的 postinstall。新依赖若被拦下，先读它的脚本再决定是否 `pnpm approve-builds`；决定记录在 `pnpm-workspace.yaml` 的 `allowBuilds`
- 主栈已于 2026-07 迁到 Vue 3.5 + Vite 8 + element-plus，均在维护中
- 仍锁旧版的两个：`reveal.js` 3.8（升 4/5 会改 API 与 CDN 插件加载方式）、`html2canvas` 1.3.2（精确锁定）。**不要在功能改动里顺手大版本升级**，先与用户确认
- `ExportPPT` 从 jsDelivr 拉 reveal.js 插件，属外部代码执行面；改动此处需评审，优先改为本地打包
- 新增依赖前先查 `docs/codebase-context/01-overview.md`，避免功能重叠（如已有 html2canvas，不再引入第二个截图库）
