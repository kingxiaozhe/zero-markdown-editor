# 编码规范与约定

## 命名

| 对象 | 规则 | 示例 |
| --- | --- | --- |
| 组件文件 | PascalCase `.vue` | `Sidebar.vue`、`PreviewVditor.vue`、`ExportDocx.vue` |
| helper/store/router 文件 | camelCase 或全小写 `.js` | `storage.js`、`beforeEachHooks.js`、`documents.js` |
| 组件 `name` 选项 | 统一 PascalCase，且避开 HTML 保留字（`Frame` → `PageFrame`，eslint 会拦） | `Sidebar`、`MainPage`、`PageFrame` |
| 变量/函数 | camelCase | `activeDocId`、`saveCurrentDoc` |
| 模块级常量 | UPPER_SNAKE_CASE | `SAVE_DEBOUNCE_MS`、`KEY_DOCUMENTS`、`CONTENT_PREFIX` |
| 事件名（$emit） | kebab-case，并在 `emits` 选项声明 | `toggle-sidebar` |
| 埋点事件 | `{区域}_{动作}` snake_case | `sidebar_doc_create`、`header_export` |
| localStorage key | `arya_` 前缀 | `arya_documents`、`arya_doc_{id}` |

## CSS 类名

BEM 风格，块名 = 组件名的 kebab-case：

```less
.sidebar {
}
.sidebar__item {
} // 元素用双下划线
.sidebar__item.active {
} // 状态用独立类
.sidebar__item-action--danger // 修饰符用双连字符;
```

## 代码风格（`package.json` 的 prettier 字段 + `eslint.config.js`）

- **不加分号**（`semi: false`）
- **单引号**（`singleQuote: true`）
- 行宽 **100**（`printWidth: 100`）
- `proseWrap: "never"`
- `trailingComma: "none"`（显式声明；prettier 3 默认是 `all`，本项目沿用旧风格）
- ESLint 10 扁平配置：`@eslint/js` recommended + `eslint-plugin-vue` flat/recommended + `eslint-config-prettier`
- 放宽：`no-console`、`no-useless-escape`、`vue/multi-word-component-names`；**收紧：`no-debugger` 为 error**
- 每个源文件顶部有 `/** @format */`（js）或 `<!-- @format -->`（vue），由 prettier 的 `insertPragma: true` 生成——**新文件保持这个 pragma**

## Import 顺序（从现有文件归纳，无 lint 强制）

1. 第三方库（`vue`、`vditor`、`element-plus`）
2. 组件（相对路径或 `@components/`，**必须带 `.vue` 扩展名**）
3. 别名模块（`@store/`、`@helper/`、`@config/`）

```js
// Good — src/pages/Main.vue
import Vditor from 'vditor'
import HeaderNav from './partials/HeaderNav.vue'
import Sidebar from '@components/Sidebar.vue'
import store from '@store/documents'
import { trackEvent } from '@helper/analytics'
```

```js
// Bad — 项目是 ESM（package.json 的 type: "module"），且组件必须带扩展名
const { createDocument } = require('@helper/storage')
import Sidebar from '@components/Sidebar'
```

## 路径别名

`@` `@helper` `@config` `@pages` `@assets` `@router` `@store` `@components`（定义于 `vite.config.js`，Vite 与 Vitest 共用）。**跨目录一律用别名，不写 `../../`**；同目录/子目录用相对路径。

## 常量

| 常量 | 值/含义 | 定义位置 |
| --- | --- | --- |
| `appTitle` | 应用标题（旧栈的 `window.$appTitle` 全局变量已移除，改为 import） | src/config/constant.js |
| `exportTextMap` | 导出路由 → 中文名 | src/config/constant.js |
| `SAVE_DEBOUNCE_MS` / `MOBILE_BREAKPOINT` | 1000ms 防抖 / 960px 断点 | src/pages/Main.vue |
| `KEY_DOCUMENTS` / `KEY_ACTIVE_DOC` / `LEGACY_KEY` / `CONTENT_PREFIX` | localStorage 键位 | src/helper/storage.js |
| Less 变量（`@brand: #03a9f4`、`@header-height: 60px`、`@sidebar-width: 260px` 等） | 设计 token | src/assets/styles/variables.less |

**颜色/尺寸禁止硬编码**，一律引 `variables.less`。Less mixins（`.text-overflow()`、`.flex-box-center()`、`.clearfix()`、`.img-responsive()`）在 `mixins.less`。

## 工具函数（写新工具前先查这里）

| 函数 | 用途 | 定义位置 |
| --- | --- | --- |
| `getTimestamp()` | `yy-MM-dd-HHmmss` | helper/utils.js |
| `getExportFileName()` | 导出文件名，扩展名取自路由末段 | helper/utils.js |
| `makeUpZero(n)` | 补零 | helper/utils.js |
| `updateHtmlStyle()` | 放开 html 的 overflow/height，供导出页用 | helper/utils.js |
| `hideVditorTextarea()` | MutationObserver 等渲染完隐藏编辑区 | helper/utils.js |
| `generateScreenshot(dom)` | 截图（圆角+投影+SVG 兼容） | helper/export.js |
| `trackEvent(action, category, label, value)` | GA 埋点 | helper/analytics.js |

## 其他约定

- **业务逻辑放 `helper/`，保持无 Vue 依赖**；响应式外壳放 `store/`；组件只做编排与渲染，且只跟 store 打交道
- **导入 `.vue` 必须写扩展名**（Vite 的 resolve.extensions 不含 .vue）
- 用户提示统一用 element-plus：`this.$message({type, message})`（已挂 globalProperties）；确认框 `import { ElMessageBox } from 'element-plus'`
- element-plus **按需注册**在 `src/plugins/element.js`，用新组件必须在那里 `app.use` 并补对应 style/css 引入
- 图标：SVG 放 `src/assets/icons/`，被 `import.meta.glob` 自动收集成雪碧图，用 `<icon name="文件名" />`；element 图标用 `@element-plus/icons-vue` 组件（无 `el-icon-xxx` 字体类）
- 页面标题走路由 `meta.title` + `router/beforeEachHooks.js`（vue-meta 与 metaMixin 已移除，原为死代码）
- 无 Vuex/Pinia：跨层级同步一律走 `@store/documents` 的共享 state；父子间一次性动作用 props/$emit。**Vue 3 已移除 `$root.$on/$emit`，不存在事件总线**
- 移动端断点统一 **960px**（JS 侧 `MOBILE_BREAKPOINT` 在 `src/pages/Main.vue`，Less 侧 `@media (max-width: 960px)` 通用）
- **`src/components/PreviewVditor.vue:111` 仍有 `768px` 旧规则未收敛**——下次动 PreviewVditor 时一并对齐到 960
