---
description: Arya 的 Vitest 单测约定；helper 与 store 是重点，组件层待补
globs: "tests/**"
---

# 测试规范

## 框架与命令

- 单元/组件测试：**Vitest 4** + `@vue/test-utils` 2 + jsdom
- 运行：`pnpm test`（约 1 秒）；watch：`pnpm test:watch`
- 覆盖率：`pnpm exec vitest run --coverage`（provider v8，报告落 `tests/coverage/`，已 gitignore）
- 配置在 `vite.config.js` 的 `test` 字段——与构建**共用同一套 alias**，不会再出现两边不一致
- `globals: true` 已开启：`describe/it/expect/vi/beforeEach` 无需 import
- E2E：**无**。不要凭空引用不存在的 E2E 命令

> 已在 Node v24.14.0 实跑验证：102 个用例全绿，约 1 秒。

## 覆盖率现状与要求

实测基线（2026-07-26，组件测试补齐后）：整体 **44.7%** 语句覆盖。

| 文件 | 语句 | 分支 | 函数 |
| ---- | ---- | ---- | ---- |
| `helper/storage.js` | 98.48% | 95% | 100% |
| `components/Sidebar.vue` | 92% | 81.39% | 89.28% |
| `store/documents.js` | 87.5% | 86.66% | 81.81% |
| `pages/Main.vue` | 73.13% | 63.15% | 84.21% |
| `partials/HeaderNav.vue` | 71.92% | 53.48% | 75% |
| `helper/utils.js` | 68.75% | 44.44% | 57.14% |
| export.js / 导出页 / router | 0% | — | — |

按增量执行：

- **改 `src/helper/**` 或 `src/store/**` 必须同 PR 补测**，该文件行覆盖 ≥ 80%
- `helper/storage.js` 行覆盖不得跌破 95%，`store/documents.js` 不得跌破 85%，`Sidebar.vue` 不得跌破 90%
- 覆盖率不得低于改动前

## 文件与命名约定

- 测试：`tests/unit/{被测模块}.spec.js`
- 共享工具：`tests/helpers/`
- **localStorage mock 一律复用 `tests/helpers/localStorage.js` 的 `installLocalStorageMock()`**，不要各写各的

```js
import { installLocalStorageMock } from '../helpers/localStorage'

beforeEach(() => {
  installLocalStorageMock()
})
```

## 分类要求

- **helper 纯函数**：输入输出全覆盖含边界值
- **helper/storage**：正常流 + 空值 + 数据损坏。必测：非法 JSON 返回 `[]`、删激活文档后自动切首项、`migrateFromLegacy` 幂等
- **store/documents**：它是模块级单例，每个用例必须拿一份干净的：

```js
async function freshStore() {
  vi.resetModules()
  return (await import('@store/documents')).default
}
```

  重点锁「写操作后 `state` 立即可见」——这是旧版侧边栏不刷新的根因，回归护栏见 `tests/unit/documents.store.spec.js`
- **组件**：渲染 + 交互 + props 边界。`@vue/test-utils` 2 的挂载选项是 `props` 而非 Vue 2 时代的 `propsData`。既有范式：
  - 组件与 store 是同一模块注册表的单例——**测试里必须 `vi.resetModules()` 后动态 import 组件和 store**，参照 `Sidebar.spec.js` 的 `setup()`
  - 重依赖给最小 mock：vditor 用替身类（`Main.spec.js`）、element-plus 只 mock 用到的导出（`Sidebar.spec.js`）
  - 动态创建的 `<input type=file>` 用 `document.createElement` 拦截捕获（`HeaderNav.spec.js`）
- **禁止**：测试内固定 `setTimeout` 等待（用 `vi.useFakeTimers()` 测 `SAVE_DEBOUNCE_MS` 防抖）、用例间共享可变状态

## 两个踩过的坑

1. **jsdom 会规范化 CSS 值**：内联 `border-color: #479537` 读回来是 `rgb(71, 149, 55)`。断言别写死表示形式，参照 `Arrow.spec.js` 的 `hexToRgb()` 做归一化
2. **mock `Date.now()` 要给足够大的值**：文档按 `updatedAt` 倒序排列，若 mock 成 `99999` 这种小于真实时间戳的值，被测文档会排到最后而非最前——用 `Number.MAX_SAFE_INTEGER`

## 不必测的部分

- `src/config/about.js`、`src/config/default.js`（纯静态 Markdown 文本，已在覆盖率里 exclude）
- `helper/export.js` 依赖真实 Canvas 的部分——jsdom 下不可靠，靠手工验收

## 手工验收清单（改动导出/存储链路时必走）

1. 新建两篇文档，互相切换，刷新页面后内容与激活项保持
2. **顶栏导入 .md 后，侧边栏应立即出现该文档**（旧版此处有 bug）
3. 编辑后 1 秒内跳到 `/export/png`，确认导出的是最新内容（防抖 1000ms 是已知陷阱）
4. 四条导出链路各跑一次：PNG、PDF、Word、PPT
5. 含 mermaid 流程图的文档导出 PNG：图表不丢失，且**导出后页面里的图表仍是活的**（不能变成静态 canvas）
6. 直接硬刷新 `/export/png`，确认能正确读到当前文档
