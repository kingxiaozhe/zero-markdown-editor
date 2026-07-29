# AGENTS.md — zero-markdown-editor (Arya)

纯前端的在线 Markdown 编辑器。基于 Vue 3.5 Options API + Vite 8 + vditor 3.11 + element-plus 2.14，数据只落浏览器 localStorage，无后端。

详细项目指令、命令、分层、安全边界请按需读取下方 `.claude/` 中的兼容规则；本文件只保留 Codex 主入口与短链。

## 核心要求（任一项不符就停下核对）

- **数据流方向单一**：组件 → `@store/documents` → `@helper/storage` → localStorage。不允许组件绕过 store。
- **`.vue` 导入必须带扩展名**；`store.init()` 在 `main.js` 挂载前调用，不能挪进组件 `created`。
- 改动 `src/helper/**` 或 `src/store/**` 必须同 PR 补测，行覆盖 ≥ 80%；`helper/storage.js` ≥ 95%、`store/documents.js` ≥ 85%、`Sidebar.vue` ≥ 90%。
- 不要在源码里写 `debugger`、`console.log = () => {}`，也不要新建未引用的文件。
- 移动端断点统一 960px；新增 Less 颜色/尺寸/字号必须引 `src/assets/styles/variables.less`。

## 命令

| 任务     | 命令                                                                                  |
| -------- | ------------------------------------------------------------------------------------- |
| 安装依赖 | `pnpm install`（corepack 自动对齐 11.15.1）                                           |
| 开发     | `pnpm dev`（0.0.0.0:8080）                                                            |
| 构建     | `pnpm build`（prebuild 会跑 `scripts/copy-vendor.mjs`）                               |
| 预览     | `pnpm preview`                                                                        |
| 单测     | `pnpm test`（vitest，106 用例）                                                       |
| 覆盖率   | `pnpm exec vitest run --coverage`                                                     |
| Lint     | `pnpm lint` / `pnpm lint:fix`                                                         |
| 格式化   | `pnpm format`                                                                         |
| 部署     | `pnpm deploy` / `pnpm release` — **未经确认不要执行**（commit `42c0374` 改指本 fork） |

> 构建与测试均在 Node 24.14.0 实跑：build 638ms、test 1.89s、lint 0 error。**已不需要 `--openssl-legacy-provider`**。

## 关键目录

- `src/pages/`：路由页面（Main 编辑 / Export{Image,Pdf,Docx,PPT} / About）
- `src/components/`：Sidebar / PreviewVditor / Icon
- `src/store/documents.js`：文档状态唯一真相源（139 行）
- `src/helper/`：无 Vue 依赖的纯逻辑（storage / export / utils / analytics）
- `src/plugins/element.js`：element-plus 按需注册（实际只用到 6 个组件）
- `src/router/`：history 模式路由，`beforeEachHooks` 维护 `document.title`
- `tests/unit/*.spec.js`：单测（7 份 / 106 用例 / 1.89s）
- `docs/codebase-context/`：代码库参考地图（10 份 + 元数据），由 `$cm-prd`/`codebase-context` 维护

## 安全边界

1. 隐私承诺：文档正文**不能**发往远端；图床 `POST https://sm.ms/api/upload` 是用户主动触发的唯一例外
2. 渲染层交给 vditor，**禁止**自行 `v-html` 渲染用户内容
3. 导入链路用 `readAsText`，禁用 `eval` / `new Function` / `innerHTML` 直塞
4. 不写密钥；`.env*` 与 `arya.config.js` 已在 `.gitignore`
5. 升级 `reveal.js` / `html2canvas` / 引入新 CDN 前先与用户确认

详见 `.claude/rules/security.md` 与 `.claude/rules/frontend.md`。

## Git

- 主分支 `master` 为保护分支，禁止直推
- 合并走 squash，分支命名 `feature/*` / `fix/*` / `chore/*`
- Commit 风格：gitmoji 前缀 + 英文祈使句（已有 ✨🐛♻️✅🔥📝🔖 等）
- pre-commit 钩子跑 `lint-staged`（prettier + eslint --fix）；依赖未装时手动 `pnpm format`

## 兼容规则入口

```
.claude/CLAUDE.md
.claude/rules/coding-style.md
.claude/rules/testing.md
.claude/rules/security.md
.claude/rules/git-workflow.md
.claude/rules/frontend.md
```

按当前任务读取相关章节：动代码读 `coding-style.md`，动测试读 `testing.md`，动导出链/隐私/上传读 `security.md`，提交/PR 读 `git-workflow.md`。
