# 目录结构

## 目录树

```text
index.html            # Vite 入口模板（根目录，不再是 public/index.html）
vite.config.js        # 构建 + Vitest 配置（共用同一套 alias）
eslint.config.js      # ESLint 扁平配置
scripts/
└── copy-vendor.mjs   # 把 html-to-docx 浏览器版拷进 public/vendor/（dev/build 前钩子）
src/
├── pages/            # 路由页面（Main 编辑器 + 4 个导出页 + About）
│   └── partials/     # 页面级片段：Frame 布局壳 / HeaderNav 顶栏 / NotFound
├── components/       # 可复用组件（Sidebar / PreviewVditor / Icon）
│   └── icons/        # Arrow.vue（死代码，仅被自身单测引用）
├── store/            # documents.js —— 文档状态唯一真相源
├── helper/           # 无框架依赖的纯逻辑：storage / export / utils / analytics
├── plugins/          # element.js —— element-plus 按需注册
├── config/           # 静态常量与内置 Markdown 文案（constant / default / about）
├── router/           # 路由实例、全局钩子、路由表
│   └── routes/       # import.meta.glob 自动聚合的业务路由片段
├── assets/           # icons(svg，自动成雪碧图) / images / styles(Less，含 variables / mixins / common / element 覆盖 / style 入口)
├── main.js           # 应用入口
└── registerServiceWorker.js
tests/
├── unit/             # *.spec.js
└── helpers/          # 共享 localStorage mock
docs/codebase-context/  # 本参考文档
```

顶层其它：`public/`（PWA 图标、service-worker、robots；`public/vendor/` 已 gitignore）、`commands/deploy.sh`。

## 目录职责

| 目录 | 职责 | 典型文件 |
| --- | --- | --- |
| src/pages | 一个路由一个文件；导出页彼此高度同构 | ExportPdf.vue、Main.vue |
| src/pages/partials | 不独立成路由的页面构件 | Frame.vue、HeaderNav.vue |
| src/components | 跨页面复用 | Sidebar.vue、PreviewVditor.vue |
| src/store | 响应式状态外壳，组件的唯一数据入口 | documents.js |
| src/helper | **业务真相所在**：localStorage 读写、截图、文件名生成 | storage.js、export.js |
| src/plugins | 第三方库的 app 级注册 | element.js |
| src/config | 常量与大段内置 Markdown 文本 | constant.js、default.js |
| src/router | history 模式路由 + beforeEach 钩子 | index.js、routes/main.js |
| src/assets/styles | Less 变量、mixins、element-plus 覆盖 | variables.less、element.less |

## Vue 3 迁移中移除的目录/文件

| 已删除 | 原因 |
| --- | --- |
| `src/global.js` | 被 `main.js` + `plugins/element.js` 取代 |
| `src/mixins/metaMixin.js` | 死代码，从未被任何组件引用；连带移除 vue-meta |
| `src/components/Advertisement.vue` | 死代码，无任何 import（内含硬编码广告位） |
| `src/helper/document.js` | 死代码，无调用方 |
| `src/assets/styles/element/{alert,aside,base,…,transfer,tree,upload}.css`（共 70+ 文件 + `fonts/element-icons.{ttf,woff}`） | 整包 vendored 的 element-ui 样式（31597 行），项目实际只用 element-plus 按需注册的 6 个组件 |
| `vue.config.js` / `jest.config.js` / `yarn.lock` | 被 `vite.config.js` + `pnpm-lock.yaml` 取代 |
| `public/index.html` | 移到根目录（Vite 约定） |
| `commands/preview.js` | 早已损坏（依赖 express/chalk/opn，三者均不在 package.json） |

## 文件清单（供增量扫描对比新增/删除）

| 文件                             | 所属轮次 |
| -------------------------------- | -------- |
| src/main.js                      | 3        |
| src/App.vue                      | 3        |
| src/registerServiceWorker.js     | 3        |
| src/plugins/element.js           | 3        |
| src/router/index.js              | 3        |
| src/router/beforeEachHooks.js    | 3        |
| src/router/commonRoutes.js       | 3        |
| src/router/routes/index.js       | 3        |
| src/router/routes/main.js        | 3        |
| src/store/documents.js           | 6        |
| src/helper/analytics.js          | 7        |
| src/helper/export.js             | 7        |
| src/helper/storage.js            | 7        |
| src/helper/utils.js              | 7        |
| src/config/about.js              | 7        |
| src/config/constant.js           | 7        |
| src/config/default.js            | 7        |
| src/assets/icons/index.js        | 7        |
| src/components/Icon.vue          | 6        |
| src/components/PreviewVditor.vue | 6        |
| src/components/Sidebar.vue       | 6        |
| src/components/icons/Arrow.vue   | 6        |
| src/pages/About.vue              | 6        |
| src/pages/ExportDocx.vue         | 6        |
| src/pages/ExportImage.vue        | 6        |
| src/pages/ExportPPT.vue          | 6        |
| src/pages/ExportPdf.vue          | 6        |
| src/pages/Main.vue               | 6        |
| src/pages/partials/Frame.vue     | 6        |
| src/pages/partials/HeaderNav.vue | 6        |
| src/pages/partials/NotFound.vue  | 6        |
