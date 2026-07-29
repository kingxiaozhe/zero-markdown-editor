# 架构设计与模块关系

## 分层结构

```text
页面层 src/pages/*          Main（编辑）/ Export*（导出）/ About
    ↓ 调用
组件层 src/components/*     Sidebar（文档列表）/ PreviewVditor（只读渲染）
    ↓ 调用
状态层 src/store/documents  reactive({ documents, activeDocId }) —— 唯一真相源
    ↓ 调用
逻辑层 src/helper/*         storage（localStorage CRUD）/ export（截图）/ utils
    ↓ 落盘
浏览器 localStorage         ← 唯一的持久化层，无服务端
```

**依赖方向铁律**：

- `helper/` 不 import 任何 Vue、组件或 store——它是可独立单测的纯模块
- `store/` 是 `helper/storage` 之上唯一的响应式外壳
- **组件只跟 store 打交道**，不得跳级直连 `helper/storage` 或裸用 `localStorage`

跳级的代价是具体的：旧版 `Sidebar` 直接调 `helper/storage` 并把结果拷进自己的 `data`，于是 `HeaderNav` 导入文档后侧边栏毫不知情——这就是 Vue 3 迁移前那个已知 bug 的根因。

## 状态管理：为什么没有 Vuex/Pinia

文档状态本质上是「localStorage 的响应式镜像」，只有两个字段（`documents`、`activeDocId`）和九个操作。`src/store/documents.js` 用一个 `reactive` 对象 + 一组函数就够了，139 行（文件实测），不值得引入状态库。

API：`init` / `sync` / `select` / `create` / `importMarkdown` / `rename` / `remove` / `saveContent` / `getContent`。

写操作的统一模式：调 `helper/storage` 落盘 → 调 `sync()` 把 localStorage 拉回 `state`。因此任何一处写入，全应用立即可见。

## 启动链路

1. `index.html`（**根目录**，Vite 约定，不再是 `public/index.html`）加载 `/src/main.js`
2. `src/main.js`：
   - `store.init(defaultText)` —— **必须在挂载前**。导出页是独立路由，硬刷新 `/export/png` 时 `Main.vue` 不会挂载，初始化若放在组件 `created` 里 store 会是空的
   - `registerSvgSprite()` —— 注入 SVG 雪碧图
   - `createApp(App)` → `app.use(router)` → `installElement(app)` → 全局注册 `<icon>`
   - `app.mount('#app')`
3. `src/registerServiceWorker.js` 在生产环境注册 PWA

注意：旧栈的 `src/global.js` 与 `window.$appTitle` 全局变量已移除，标题改为 `import { appTitle } from '@config/constant'`。

## 路由表

| 路径               | 页面                       | 定义位置               |
| ------------------ | -------------------------- | ---------------------- |
| `/`                | pages/Main（编辑器主界面） | router/commonRoutes.js |
| `/index`           | redirect → `/`             | router/commonRoutes.js |
| `/about-arya`      | Frame > pages/About        | router/commonRoutes.js |
| `/export/png`      | Frame > pages/ExportImage  | router/routes/main.js  |
| `/export/pdf`      | Frame > pages/ExportPdf    | router/routes/main.js  |
| `/export/docx`     | Frame > pages/ExportDocx   | router/routes/main.js  |
| `/export/ppt`      | Frame > pages/ExportPPT    | router/routes/main.js  |
| `/:pathMatch(.*)*` | pages/partials/NotFound    | router/commonRoutes.js |

vue-router 4 差异（迁移时踩过）：通配符 `*` → `/:pathMatch(.*)*`；默认子路由 `path: '/'` → `path: ''`；`scrollBehavior` 返回 `{ top }` 而非 `{ y }`；全局钩子不再需要 `next()`。

`src/router/routes/index.js` 用 `import.meta.glob('./*.js', { eager: true })` 自动聚合本目录路由片段（取代 `require.context`）。

## 路径别名（vite.config.js）

`@` `@helper` `@config` `@pages` `@assets` `@router` `@store` `@components` → 对应 `src/*`。

**Vite 与 Vitest 共用同一份 `resolve.alias`**——旧栈 webpack 与 jest 各配一份且不同步，导致 `helper/` 物理上无法被测试。现在不会再发生。

⚠️ Vite 的 `resolve.extensions` 默认不含 `.vue`，**导入组件必须写扩展名**。

## 模块依赖关系

| 模块 | 依赖谁 | 被谁依赖 |
| --- | --- | --- |
| helper/storage | —（纯 localStorage） | store/documents（唯一入口） |
| store/documents | vue(reactive)、helper/storage | Main、Sidebar、HeaderNav、Export* |
| helper/export | html2canvas、canvg 4 | pages/ExportImage |
| helper/utils | — | PreviewVditor、Export* |
| helper/analytics | window.gtag | Main、Sidebar、HeaderNav、Export* |
| components/PreviewVditor | vditor、helper/utils | About、ExportImage、ExportPdf、ExportDocx |
| components/Sidebar | element-plus、store/documents | pages/Main |
| plugins/element | element-plus | main.js |

## 跨组件通信

无事件总线——Vue 3 移除了实例的 `$on/$off/$emit`。两种机制：

1. **共享 store state**：跨层级同步的唯一方式（如 HeaderNav 导入 → Sidebar 立即显示）
2. **props / $emit**：父子间一次性动作（Main ↔ Sidebar 的 `toggle-sidebar`）

## 构建要点

- SVG：`src/assets/icons/index.js` 用 `import.meta.glob(..., { query: '?raw' })` 把 17 个 svg 拼成 `<symbol>` 雪碧图注入 DOM。**未采用 vite-plugin-svg-icons**——该插件停更于 2022 且有未声明依赖（引用 fast-glob 却不写进 dependencies）
- 分包：`manualChunks` 把 vditor / element-plus / reveal.js 各自独立成块。**Vite 8 底层是 rolldown，`manualChunks` 只接受函数形式**，对象形式会被静默忽略并告警
- element-plus 按需引入组件 JS 与样式，取代旧栈整包 vendored 的 31597 行 element-ui CSS
