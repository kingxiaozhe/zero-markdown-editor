---
description: Arya 的 Vue 3 前端约定：Options API、store 统一数据流、element-plus 按需注册、Less token
globs: "src/**"
---

# 前端规范

## 组件

- 公共组件目录：`src/components/`；页面级片段：`src/pages/partials/`；路由页面：`src/pages/`
- 组件模式：**Vue 3 Options API**（`data / props / created / mounted / methods`）。项目未引入 `<script setup>` 或组合式风格，保持一致，**不要混用**
- **导入 `.vue` 必须写扩展名**：Vite 的 `resolve.extensions` 不含 `.vue`

```js
// Bad — 构建期报错 Failed to resolve import
import Sidebar from '@components/Sidebar'

// Good
import Sidebar from '@components/Sidebar.vue'
```

- 生命周期钩子用 Vue 3 名称：`beforeUnmount` / `unmounted`（不是 `beforeDestroy` / `destroyed`）
- 组件 `name` 避开 HTML 保留字（eslint `vue/no-reserved-component-names` 会拦，如 `Frame` 必须写 `PageFrame`）

## 数据流（本项目最重要的一条）

**组件 → `@store/documents` → `@helper/storage` → localStorage**，方向单一，不许跳级。

```js
// Bad — 裸用 localStorage，updatedAt/排序/响应式全部丢失
localStorage.setItem('arya_doc_' + id, content)

// Bad — 绕过 store 直接调 helper：数据写进去了，但 state 不更新，界面不刷新
import { saveDocContent } from '@helper/storage'
saveDocContent(id, content)

// Good
import store from '@store/documents'
store.saveContent(id, content)
```

store API：`init` / `sync` / `select` / `create` / `importMarkdown` / `rename` / `remove` / `saveContent` / `getContent`，state 为 `{ documents, activeDocId }`。

- **无事件总线**：Vue 3 移除了 `$root.$on/$emit`。跨组件同步一律通过 store 的共享 state；父子间的一次性动作仍用 `props` / `$emit`（并在 `emits` 选项里声明）
- 组件读 store 用 `computed`，不要把 `store.state.documents` 拷进自己的 `data`——拷贝一份就等于回到「侧边栏不刷新」的老 bug
- `store.init()` 在 `main.js` 挂载前调用一次。**不要挪到组件的 `created` 里**：导出页是独立路由，硬刷新 `/export/png` 时 `Main.vue` 根本不会挂载

## element-plus

- **按需注册在 `src/plugins/element.js`**：用新组件必须在那里 `app.use(...)` 并补对应的 `element-plus/es/components/{name}/style/css` 引入，否则组件无样式
- `ElMessage` 已挂到 `app.config.globalProperties.$message`，组件里直接 `this.$message({ type, message })` / `.success()` / `.error()`
- `ElMessageBox` 按需 `import { ElMessageBox } from 'element-plus'` 局部使用
- **图标**：element-plus 没有 `el-icon-xxx` 字体类了，改用组件

```vue
<!-- Bad — element-ui 时代的字体图标类，element-plus 下不显示 -->
<i class="el-icon-delete" />

<!-- Good -->
<script>import { Delete } from '@element-plus/icons-vue'</script>
<template><el-icon><Delete /></el-icon></template>
```

## 项目自有图标

SVG 丢进 `src/assets/icons/`，`src/assets/icons/index.js` 会用 `import.meta.glob` 自动收集成雪碧图，模板里 `<icon name="文件名" />`。新增图标无需改代码。

## 样式与 Design Token

- Less + 全局 `@import './assets/styles/style.less'`（含 variables + mixins）
- 颜色 / 尺寸 / 字号一律引 `variables.less` 变量，**禁止裸写 hex 与魔法 px**
  - `@brand: #03a9f4`、`@header-height: 60px`、`@sidebar-width: 260px`、`@font-large/medium/small`
- 复用 `mixins.less`：`.text-overflow()`、`.flex-box-center(方向, 对齐)`、`.clearfix()`、`.img-responsive()`
- 类名 BEM：`.sidebar__item--active`，块名 = 组件名 kebab-case
- 组件样式默认 `scoped`；穿透 vditor / element 内部时才用全局样式，并把选择器收在组件根类下
- **改既有 Less 变量值 = 全站契约变更**，改前先与用户确认
- element-plus 的样式覆盖统一放 `src/assets/styles/element.less`

## 响应式

统一断点 **960px**（`@media (max-width: 960px)`，JS 侧 `MOBILE_BREAKPOINT = 960`）。旧代码曾有 768/960 两套，已统一，勿再引入第三个值。

## 路由

- 业务路由放 `src/router/routes/*.js`（`import.meta.glob` 自动聚合），通用路由放 `src/router/commonRoutes.js`
- 懒加载：`component: () => import('@pages/Xxx.vue')`
- 每个路由必须带 `meta.title`（`beforeEachHooks.updatePageMeta` 据此设 `document.title`）
- vue-router 4 差异：通配符是 `/:pathMatch(.*)*` 不是 `*`；默认子路由 `path: ''` 不是 `'/'`；`scrollBehavior` 返回 `{ top }` 不是 `{ y }`；全局钩子不需要调 `next()`
- 标题来自 `import { appTitle } from '@config/constant'`，**不要用 `window.$appTitle`**（旧栈的全局变量，已移除）

## 编辑器（vditor）

- vditor 自带 cache **必须保持关闭**（`cache: { enable: false }`），持久化由 store 独家接管
- 编辑器实例只在 `Main.vue` 创建一次；只读渲染统一用 `PreviewVditor`，不要另起实例
- 文档切换统一走 `Main.vue` 里 `watch: { activeDocId }` 的「先存旧的、再载新的」；**注意删除场景**：旧文档已不在列表时不能回写，否则会留下孤儿正文

## 导出页

四个导出页同构，新增格式照抄骨架：

1. `data.pdata = store.getContent(store.state.activeDocId) || ''`
2. 模板渲染 `<PreviewVditor :pdata="pdata" />`
3. 从 `#khaleesi .vditor-preview` 取渲染后 DOM 交给导出库
4. 文件名用 `getExportFileName()`（扩展名取自路由末段，路由路径要与格式同名）
5. 加 `exporting` 状态禁用按钮，`finally` 里复位
6. 在 `src/router/routes/main.js` 注册路由 + `@config/constant` 的 `exportTextMap` 加中文名 + `HeaderNav.vue` 下拉加入口

## 性能

- 重型依赖已在 `vite.config.js` 的 `manualChunks` 里分包（vditor / element-plus / reveal.js）。**Vite 8 底层是 rolldown，`manualChunks` 只接受函数形式**，对象形式会被静默忽略
- 图片放 `src/assets/images/`，用 `.img-responsive()` 约束尺寸
