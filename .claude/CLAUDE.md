# zero-markdown-editor (Arya)

基于 Vue 3 + Vditor 的在线 Markdown 编辑器；纯前端无后端，文档只存浏览器 localStorage，支持导出 PNG / PDF / Word / PPT 预览。

## 技术栈

- 语言: JavaScript（无 TypeScript）
- 框架: Vue 3.5（**Options API**，项目未装 composition-api 相关工具，勿写 `<script setup>`）
- 路由: vue-router 4（history 模式）
- 状态: **无 Vuex/Pinia**，用 `src/store/documents.js`（`reactive` 包 localStorage）
- 编辑器内核: vditor 3.11
- UI 库: element-plus 2.14（按需注册于 `src/plugins/element.js`）
- 图标: 自建 SVG 雪碧图（`src/assets/icons/index.js`）+ @element-plus/icons-vue
- 样式: Less 4（变量见 `src/assets/styles/variables.less`）
- 构建: Vite 8（底层 rolldown）
- 测试: Vitest 4 + @vue/test-utils 2 + jsdom
- 包管理: **pnpm**（`pnpm-lock.yaml`；`packageManager` 已锁 11.15.1，用 corepack 自动对齐）
- 版本控制: remote（origin → github.com:kingxiaozhe/zero-markdown-editor，主分支 master）
- 交付形态: Web（SPA，静态托管 / Docker nginx / PM2）
- 业务地图: 已全量生成 2026-07-20（`docs/codebase-context/`）

## 常用命令

- 安装依赖: `pnpm install`（约 1 分钟）
- 开发运行: `pnpm dev`（0.0.0.0:8080）
- 构建: `pnpm build`（约 2 秒；`prebuild` 会跑 `scripts/copy-vendor.mjs`）
- 预览产物: `pnpm preview`
- 测试: `pnpm test`（Vitest，约 1 秒）；覆盖率 `pnpm exec vitest run --coverage`
- Lint: `pnpm lint` / `pnpm lint:fix`
- 格式化: `pnpm format`

> 已在 Node v24.14.0 实跑验证：build 2.1s、102 个测试全绿、eslint 0 error。
> **不再需要 `--openssl-legacy-provider`**——那是旧 Webpack 4 栈的遗留要求。

## 目录结构

```text
src/
├── pages/          # 路由页面：Main(编辑) / Export{Image,Pdf,Docx,PPT} / About
│   └── partials/   # Frame(布局壳) / HeaderNav(顶栏) / NotFound
├── components/     # Sidebar / PreviewVditor / Icon
├── store/          # documents.js —— 文档状态唯一真相源（响应式外壳）
├── helper/         # 纯逻辑无框架依赖：storage(localStorage CRUD) / export / utils / analytics
├── plugins/        # element.js —— element-plus 按需注册
├── config/         # constant / default(默认 md) / about(关于页 md)
├── router/         # index + beforeEachHooks + commonRoutes + routes/(import.meta.glob 聚合)
└── assets/         # icons(svg，自动成雪碧图) / images / styles(Less)
tests/
├── unit/           # *.spec.js
└── helpers/        # 共享 localStorage mock
docs/codebase-context/   # 代码库参考文档，改动后需回写
```

## 架构要点

- **分层**：pages → components → **store** → helper → localStorage
- **数据流铁律**：组件一律读写 `@store/documents`，**不要绕过它直接调 `@helper/storage`**，更不能裸用 `localStorage`。store 负责把写操作同步进响应式 state，绕过它就会重现「侧边栏不刷新」那类 bug
- `helper/` 保持无 Vue 依赖、可独立单测；`store/` 是它之上唯一的响应式外壳
- **无事件总线**：Vue 3 移除了 `$root.$on/$emit`，跨组件通信靠 store 的共享 state
- **路径别名**：`@` `@helper` `@config` `@pages` `@assets` `@router` `@store` `@components`（定义于 `vite.config.js`，Vite 与 Vitest 共用）
- **导入 `.vue` 必须带扩展名**——Vite 的 `resolve.extensions` 默认不含 `.vue`
- **无后端**：唯一外部 API 是编辑器图床上传 `POST https://sm.ms/api/upload`

## 本次迁移中修掉的历史问题（勿回退）

- 顶栏导入文档后侧边栏不刷新 → store 响应式化，已由 `tests/unit/documents.store.spec.js` 锁住
- `helper/export.js` 截图后不还原 SVG 节点，且用 `appendChild` 打乱版面 → 改 `replaceChild` + `finally` 还原
- canvg 渲染未 await，html2canvas 可能抓到空白图 → canvg 4 + `await render()`
- `helper/analytics.js` 的 `debugger`、`Main.vue` 的 `console.log = () => {}` → 已删，并由 eslint `no-debugger` 把关
- 移动端断点 768/960 不一致 → 统一 960
- canonical 写的是相对路径 → 改绝对 URL

## 已知待办

- `src/components/icons/Arrow.vue` 是死代码（仅被自身单测引用），保留是为了验证组件测试链路
- 测试空白仅剩 `helper/export.js` 与四个导出页（依赖真实 Canvas，靠手工验收）；`Sidebar` 92% / `Main` 73% / `HeaderNav` 72% 已覆盖
- `reveal.js` 仍锁 3.8，`ExportPPT` 依赖 jsDelivr CDN 拉插件，离线不可用
- `commands/deploy.sh` 仍指向上游 nicejade 仓库，本 fork 直接跑会推错地方

## 规则

@rules/coding-style.md
@rules/testing.md
@rules/security.md
@rules/git-workflow.md
@rules/frontend.md
