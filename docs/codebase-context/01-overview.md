# 项目概述与技术栈

## 项目定位

Arya（`markdown-online-editor`）是一款在线 Markdown 编辑器，面向需要写作/排版/导出 Markdown 的普通用户与技术写作者。核心卖点：**纯前端、零后端、数据只落本地 localStorage**（不上传服务器），支持流程图/甘特图/时序图/五线谱/echarts 渲染，以及导出 PNG、PDF、Word(docx)、PPT 预览。

关键结论：**本项目没有自建后端**，唯一外部 HTTP 调用是图床上传（sm.ms）。

## 技术栈（2026-07 完成 Vue 2 → Vue 3 迁移）

| 层 | 技术 | 版本 |
| --- | --- | --- |
| 语言 | JavaScript（无 TypeScript） | ES2018+ |
| 框架 | Vue（**Options API**，无 `<script setup>`） | ^3.5.40 |
| 路由 | vue-router（history 模式） | ^4.6.4 |
| 状态管理 | **无 Vuex/Pinia**；`src/store/documents.js` 用 `reactive` 包 localStorage | — |
| 构建 | Vite（底层 rolldown） | ^8.1.5 |
| 编辑器内核 | vditor | ^3.11.2 |
| UI 库 | element-plus 2.14（按需注册于 `src/plugins/element.js`，实际用到 6 个：`ElButton` / `ElDropdown{Item,Menu}` / `ElLoading` / `ElMessage` / `ElMessageBox`） | ^2.14.3 |
| 图标 | 自建 SVG 雪碧图 + @element-plus/icons-vue | 2.3.2 |
| 样式 | Less 4 | ^4.7.0 |
| 测试 | Vitest 4 + @vue/test-utils 2 + jsdom | 4.1.10 / 2.4.11 |
| Lint | ESLint 10（扁平配置 `eslint.config.js`）+ eslint-plugin-vue 10 + Prettier 3 | — |
| 导出 | canvg ^4.0.3 / html2canvas 1.3.2 / html2pdf.js / @turbodocx/html-to-docx / reveal.js 3.8 | — |
| 包管理 | **pnpm**（`pnpm-lock.yaml`，corepack 锁定） | 11.15.1 |

### 迁移前后对比（实测）

| 指标           | 旧栈（Vue 2.5 + vue-cli 3 + Webpack 4）           | 新栈（Vue 3.5 + Vite 8） |
| -------------- | ------------------------------------------------- | ------------------------ |
| 依赖安装       | 6.8 分钟                                          | 1 分钟                   |
| 生产构建       | 7.66 秒，**且必须加 `--openssl-legacy-provider`** | 2.1 秒，无特殊 flag      |
| 测试运行       | ~4 秒（Jest）                                     | ~0.9 秒（Vitest）        |
| Node 24 可用性 | 构建直接抛 `ERR_OSSL_EVP_UNSUPPORTED`             | 原生可用                 |
| CSS 产物       | 约 356 KB（含整包 vendored element-ui CSS）       | 163 KB                   |

## 脚本命令

> 包管理已从 yarn 换成 pnpm。`type: "module"` 已生效，CJS 配置文件须用 `.cjs` 后缀（如 `ecosystem.config.cjs`）。

| 命令 | 作用 |
| --- | --- |
| `pnpm install` | 安装依赖 |
| `pnpm dev` | 开发服务器，0.0.0.0:8080（macOS 自动开浏览器） |
| `pnpm build` | 生产构建到 `dist/`；`prebuild` 跑 `scripts/copy-vendor.mjs`（约 638ms，rolldown） |
| `pnpm preview` | 本地预览构建产物（vite preview，默认端口由 vite 决定） |
| `pnpm test` | Vitest 单测（106 用例，已实跑 1.89 秒绿） |
| `pnpm exec vitest run --coverage` | 生成 v8 coverage（baseline 见 `01-overview` 末尾与 `06-core-modules` 表格） |
| `pnpm lint` / `lint:fix` | ESLint（已实跑 0 error） |
| `pnpm format` | Prettier（靠 husky pre-commit 钩子自动跑 `lint-staged`，依赖未装时手动执行） |
| `pnpm release` | pm2 按 `ecosystem.config.cjs` 起生产进程 |

## 环境变量

本项目未使用 `.env`。唯一的运行期配置文件是 `arya.config.sample.js`（需复制为 `arya.config.js`，已被 gitignore）。

## 部署形态

- 静态站点：`dist/` 可直接托管（gh-pages / Cloudflare Pages）
- Docker：`Dockerfile` 用 nginx:alpine 托管 `dist`，配置见 `nginx.conf`
- PM2：`ecosystem.config.cjs`
- PWA：`public/service-worker.js` 是手写 SW（无 workbox 占位符），Vite 原样拷贝，由 `src/registerServiceWorker.js` 在生产环境注册
- `pnpm deploy` 改 `commands/deploy.sh`，现已指向本 fork 的 gh-pages（commit 42c0374 修掉了误指 upstream 的 bug，**未经用户确认前不要执行**）
