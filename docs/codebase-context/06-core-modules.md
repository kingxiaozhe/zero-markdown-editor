# 核心模块

## store/documents —— 文档状态唯一真相源

`reactive({ documents, activeDocId })` + 一组操作函数。所有写操作的统一模式：调 `helper/storage` 落盘 → `sync()` 把 localStorage 拉回 state，因此任何一处写入全应用立即可见。

| 函数 | 作用 | 备注 |
| ---- | ---- | ---- |
| `init(defaultContent)` | 迁移历史数据 + 保证至少一篇文档 + 保证有激活项 | 幂等；**在 `main.js` 挂载前调用** |
| `sync()` | 从 localStorage 重新同步 state | 外部（如另一标签页）改动后可手动调 |
| `select(id)` | 切换激活文档 | 传当前 id 或空值时 no-op |
| `create(title)` | 新建并切过去 | 返回 doc |
| `importMarkdown(title, content)` | 建档 + 写正文 + 切过去 | 返回 doc |
| `rename(id, title)` | 重命名 | 返回 boolean |
| `remove(id)` | 删除 | 激活项自动切到剩余列表首项 |
| `saveContent(id, content)` | 写正文并刷新列表排序 | id 为空时静默忽略 |
| `getContent(id)` | 读正文 | |

覆盖率 87.5%，回归护栏见 `tests/unit/documents.store.spec.js`。

## helper/storage —— 数据访问层（纯函数，无框架依赖）

| 函数 | 输入 | 输出 | 说明 |
| ---- | ---- | ---- | ---- |
| `generateId()` | — | `string` | `doc_{ts}_{rand}` |
| `getDocuments()` | — | `Document[]` | 按 updatedAt 倒序；异常吞掉返回 `[]` |
| `getActiveDocId()` / `setActiveDocId(id)` | | | 传空值则 removeItem |
| `getDocContent(id)` / `saveDocContent(id, content)` | | | 保存时刷新该文档 `updatedAt` |
| `createDocument(title?)` | 默认 `'未命名文档'` | `Document` | unshift 进列表，正文初始化为 `''` |
| `renameDocument(id, title)` | | `boolean` | 找不到返回 false |
| `deleteDocument(id)` | | void | 删激活文档时自动切到 `list[0]` 或 null |
| `migrateFromLegacy(defaultContent)` | | void | 幂等：仅当 `arya_documents` 为空时迁移 `vditorvditor` |

覆盖率 98.48%。**组件不得直接调用本模块**，一律经由 store。

## helper/其余

| 模块 | 导出 | 用途 |
| ---- | ---- | ---- |
| `helper/export.js` | `generateScreenshot(targetDom)` | html2canvas 截图 → 圆角 → 投影。内部 `handleCaptureSvg` 用 **canvg 4** 把 SVG 就地换成 canvas（`await render()` 确保画完），截完在 `finally` 里 `replaceChild` 还原 |
| `helper/utils.js` | `makeUpZero`、`getTimestamp`、`getExportFileName`、`updateHtmlStyle`、`hideVditorTextarea` | 文件名形如 `arya-{yy-MM-dd-HHmmss}.{路径末段}`；`hideVditorTextarea` 用 MutationObserver 等 vditor 渲染完再隐藏编辑区 |
| `helper/analytics.js` | `trackEvent(action, category, label, value)` | 包 `window.gtag` |

## 组件

| 组件 | Props / 事件 | 定义位置 | 说明 |
| ---- | ---- | ---- | ---- |
| `Icon`（全局 `<icon>`） | `name: String` | components/Icon.vue | 渲染 `<use href="#icon-{name}">`，雪碧图由 `assets/icons/index.js` 注入 |
| `PreviewVditor` | `pdata: String`（必填） | components/PreviewVditor.vue | 只读渲染，供 About 与 3 个导出页复用 |
| `Sidebar` | props `collapsed`；emit `toggle-sidebar` | components/Sidebar.vue | 文档列表 CRUD。**直接读 store 的 computed**，不再自持列表副本 |
| `Arrow` | `direction`、`color` | components/icons/Arrow.vue | 死代码，仅被自身单测引用（保留以验证组件测试链路） |
| `PageFrame` | — | pages/partials/Frame.vue | 布局壳：HeaderNav + `<router-view>`。`name` 不能叫 `Frame`（HTML 保留字） |
| `HeaderNav` | emit `toggle-sidebar` | pages/partials/HeaderNav.vue | 顶栏：外链、导入 .md、导出下拉、全屏 |
| `NotFound` | — | pages/partials/NotFound.vue | 404 |

## plugins/element

element-plus 按需注册：`ElButton` / `ElDropdown` / `ElDropdownMenu` / `ElDropdownItem` / `ElLoading`，并把 `ElMessage` 挂到 `app.config.globalProperties.$message`。新增组件须在此 `app.use` 并补 `element-plus/es/components/{name}/style/css`。

## 复杂页面精读

### Main.vue（src/pages/Main.vue）

- **职责**：编辑器主界面 = HeaderNav + Sidebar + vditor 实例
- **关键状态**：`isMobile`、`sidebarCollapsed`（阈值 960px）、`vditor`、`saveTimer`；`activeDocId`/`documents` 是读 store 的 computed
- **文档切换的唯一入口**是 `watch: { activeDocId(newId, oldId) }`——先存旧的、再载新的。无论侧边栏点选、删除后自动切换，还是顶栏导入，都收敛到这一处
- **删除场景的坑**：`oldId` 已被删除时不能回写，否则会给已删文档留下孤儿正文。代码里用 `documents.some(d => d.id === oldId)` 守住
- 输入 → `debouncedSave()` 1000ms 防抖 → `store.saveContent`；`beforeUnmount` 与切换前强制落盘
- vditor `cache.enable: false`，持久化完全由 store 接管

### Sidebar.vue（src/components/Sidebar.vue）

- 列表来自 `computed → store.state.documents`，因此外部任何写入都会自动反映（旧版这里只在 `created` 拉一次，是「导入后不刷新」的根因）
- 重命名走 inline input（blur/enter 提交、esc 取消）；删除走 `ElMessageBox.confirm` 二次确认
- 图标用 `@element-plus/icons-vue` 的 `Edit` / `Delete` / `DArrowLeft` 组件

### HeaderNav.vue（src/pages/partials/HeaderNav.vue）

- `onImportClick`：动态 `<input type=file accept=.md,.markdown>` → FileReader → `store.importMarkdown(去扩展名的文件名, 正文)`
- 导出下拉用 `@command` + `router.push` 统一走 SPA 跳转（旧版混用 `<a href>` 与 command，行为不一致）
- 断点 960px，与 Main.vue 一致（旧版此处是 768px）

### 4 个导出页（ExportImage / ExportPdf / ExportDocx / ExportPPT）

同构模式：`data.pdata = store.getContent(store.state.activeDocId) || ''` → 渲染 `<PreviewVditor :pdata>` → 点按钮时从 DOM 取渲染结果交给各自导出库。

| 页面 | 取的 DOM | 导出库 |
| ---- | ---- | ---- |
| ExportImage | `#khaleesi .vditor-preview` | helper/export → html2canvas + canvg |
| ExportPdf | 同上 | html2pdf.js（letter/portrait） |
| ExportDocx | `#khaleesi .vditor-preview .vditor-reset` | 动态加载 `/vendor/html-to-docx.browser.js` |
| ExportPPT | 不走 PreviewVditor，直接 reveal.js 渲染 | reveal.js 3.8 + jsDelivr CDN 插件 |
