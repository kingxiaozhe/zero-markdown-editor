---
description: Arya 的 JS/Vue 编码风格：无分号、单引号、100 列，别名导入，业务逻辑沉到 helper
globs: "src/**"
---

# 编码风格

## 量化标准

| 项 | 上限 |
| ---- | ---- |
| 函数长度 | 40 行 |
| `.vue` 单文件长度 | 400 行 |
| `helper/` 单文件长度 | 200 行 |
| 嵌套深度 | 3 层 |
| 函数参数 | 4 个（超过改传对象，参照 `trackEvent` 已是 4 个上限） |

## Prettier / ESLint（值取自 `package.json`，勿在别处另设配置）

- **不加分号**（`semi: false`）
- **单引号**（`singleQuote: true`）
- 行宽 **100**（`printWidth: 100`）
- `trailingComma: none`、`bracketSpacing: true`、`proseWrap: never`
- 每个新文件顶部保留 pragma：`.js` 用 `/** @format */`，`.vue` 用 `<!-- @format -->`（prettier `insertPragma: true` 生成）
- 放宽项：`no-console: 0`、`no-useless-escape: 0`、空行最多 3 行

## 命名

| 对象 | 规则 | 示例 |
| ---- | ---- | ---- |
| 组件文件 | PascalCase.vue | `Sidebar.vue`、`ExportDocx.vue` |
| js 模块 | camelCase.js | `storage.js`、`beforeEachHooks.js` |
| 组件 `name` 选项 | PascalCase（现状页面用 kebab-case，属历史遗留，**新组件一律 PascalCase**） | `Sidebar` |
| 变量/函数 | camelCase | `activeDocId`、`saveCurrentDoc()` |
| 模块级常量 | UPPER_SNAKE_CASE | `SAVE_DEBOUNCE_MS`、`KEY_DOCUMENTS` |
| $emit 事件 | kebab-case，并在 `emits` 选项声明 | `toggle-sidebar` |
| localStorage key | `arya_` 前缀，并在 `helper/storage.js` 顶部登记常量 | `arya_active_doc` |
| 埋点事件 | `{区域}_{动作}` snake_case | `sidebar_doc_create` |

## Import

顺序：第三方库 → 库样式 → 组件 → 别名模块。跨目录一律用别名，禁止 `../../`。

```js
// Good — src/pages/Main.vue（.vue 必须带扩展名，Vite 不补）
import Vditor from 'vditor'
import Sidebar from '@components/Sidebar.vue'
import store from '@store/documents'
```

```js
// Bad — 项目是 ESM（package.json 里 type: "module"），一律用 import
const { createDocument } = require('@helper/storage')
```

```js
// Bad — 深相对路径
import storage from '../../helper/storage'
```

## 分层：逻辑沉到 helper

组件只做编排与渲染；能脱离 Vue 的逻辑放 `src/helper/`（无 Vue 依赖，可单测）。

```js
// Bad — 组件里直接操作 localStorage，绕过数据层
localStorage.setItem('arya_doc_' + id, content)

// Good — 走 helper/storage，updatedAt 等副作用被统一维护
import { saveDocContent } from '@helper/storage'
saveDocContent(id, content)
```

## 样式

Less，BEM 命名，块名 = 组件名 kebab-case：`.sidebar` / `.sidebar__item` / `.sidebar__item-action--danger`。

```less
// Bad — 硬编码魔法值
.panel { width: 260px; color: #03a9f4; }

// Good — 引 variables.less
@import '../assets/styles/style.less';
.panel { width: @sidebar-width; color: @brand; }
```

复用 `mixins.less` 里的 `.text-overflow()`、`.flex-box-center()`、`.clearfix()`、`.img-responsive()`，不重复实现。

## 注释

- 只解释"为什么"，不复述"做了什么"
- `helper/` 的导出函数写 JSDoc（参照 `storage.js` 现有风格：`@param` + `@returns`）
- 已知坑必须留因由注释

```js
// Bad
// 设置内容
this.vditor.setValue(content)

// Good
// vditor 自带 cache 已关闭（cache.enable:false），内容持久化完全由 helper/storage 接管
this.vditor.setValue(content)
```

## 禁止

- 提交 `debugger`（eslint `no-debugger` 会直接报 error 拦下）
- 覆盖全局对象，如 `console.log = () => {}`（旧版 `Main.vue` 干过这事，屏蔽了全应用日志）
- 在组件里裸写 `localStorage`
- 新增未被任何模块引用的文件（旧栈遗留的 Advertisement.vue、helper/document.js 已在 Vue 3 迁移中清除，别再添）
