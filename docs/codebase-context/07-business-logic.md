# 关键业务逻辑

## 1. 多文档管理（新建 / 切换 / 重命名 / 删除）

**线路**：`components/Sidebar.vue` → `store/documents.js` → `helper/storage.js` → localStorage；Main.vue 经 `watch(activeDocId)` 响应

- 新建：`Sidebar:onNewDoc` → `store.create()` → state 更新 → Main 的 `watch(activeDocId)` 载入空白
- 切换：`Sidebar:onSelectDoc` → `store.select(id)` → Main 的 `watch(activeDocId)` **先存旧的、再载新的**
- 重命名：`Sidebar:startRename` → inline input → `submitRename` → `store.rename`
- 删除：`Sidebar:onDeleteDoc` → `ElMessageBox.confirm` → `store.remove(id)` → 激活项自动切到剩余首项 → Main 响应

**所有切换都收敛在 Main.vue 的 `watch: { activeDocId }` 这一处**，不再散落在各回调里。

**关键规则**：

- 标题空白一律回落 `'未命名文档'`（`storage.js` 与 Sidebar 两处都做了 trim + 兜底）
- 删除激活文档后自动切到列表首项；列表为空则 `activeDocId` 为 null，编辑器 `setValue('')`
- 列表恒按 `updatedAt` 倒序（排序发生在 `getDocuments()` 读取时，不是写入时）

**边界与注意**：

- ~~Sidebar 导入后不刷新~~ **已于 Vue 3 迁移修复**：Sidebar 直接读 store 的 computed，回归护栏见 `tests/unit/documents.store.spec.js`
- 删除是硬删，`localStorage.removeItem` 后无回收站、不可恢复

## 2. 编辑与自动保存

**线路**：vditor `input` 回调 → `Main:debouncedSave` → `helper/storage:saveDocContent` → localStorage

**关键规则**：

- 防抖 `SAVE_DEBOUNCE_MS = 1000`（`src/pages/Main.vue`）；落盘经 `store.saveContent`
- vditor 自带 cache **显式关闭**（`cache: { enable: false }`），持久化完全由本项目接管——不要重新打开，会与 `arya_doc_*` 双写冲突
- `beforeUnmount` 与切换文档前均调 `persist()` 强制落盘，绕过防抖
- **删除场景的坑**：`watch` 里若旧文档已被删除则不能回写，否则会留下孤儿正文

**边界与注意**：

- localStorage 写满：`store.saveContent` 返回 false，Main 在成功→失败**边沿**弹一次错（防抖反复重试不刷屏）；导入超大文件时 `store.importMarkdown` 回滚建档并抛出，HeaderNav 提示
- ~~`console.log = () => {}`~~ 已删除

## 3. 首次进入 / 历史数据迁移

**线路**：`main.js`（应用挂载前）→ `store.init(defaultText)` → `migrateFromLegacy` → `storage.js`

> 注意：初始化在 `main.js` 而非组件 `created`——导出页是独立路由，硬刷新 `/export/png` 时 `Main.vue` 不会挂载。

**关键规则**（`src/helper/storage.js:migrateFromLegacy`）：

1. 若 `arya_documents` 已非空 → 直接返回（幂等）
2. 否则读旧键 `vditorvditor`；没有就用传入的 `default.js` 默认文案
3. `createDocument('未命名文档')` + `saveDocContent` + `setActiveDocId`；`store.init` 还会兜底保证存在激活项
4. 删除旧键 `vditorvditor`

**边界**：迁移只跑一次且不可逆——旧键删除后无备份。

## 4. 导入 Markdown 文件

**线路**：`HeaderNav:onImportClick` → `<input type=file>` → `FileReader.readAsText` → `store.importMarkdown(文件名去扩展名, 正文)` → Sidebar 与 Main 经响应式 state 自动更新（Vue 3 已移除 `$root` 事件总线）

**关键规则**：只接受 `.md/.markdown/text/markdown`；标题取文件名剥掉 `.md|.markdown`（正则 `/\.(md|markdown)$/i`），为空则 `'导入的文档'`。

**边界**：无文件大小限制、无编码探测（一律按 UTF-8 文本读），大文件可能直接撑爆 localStorage。

## 5. 导出（PNG / PDF / Word / PPT）

**共同线路**：Main 编辑 → localStorage → 路由跳到 `/export/*` → 该页 `data.pdata = store.getContent(store.state.activeDocId)` → `PreviewVditor` 渲染出 DOM → 点"生成导出" → 从 DOM 抓渲染结果交给导出库

**关键规则**：

- **导出取的是 localStorage 里已落盘的内容**，不是编辑器内存里的。防抖 1s 内跳转会导出旧内容
- 文件名统一由 `getExportFileName()` 生成：`arya-{yy-MM-dd-HHmmss}.{location 路径末段}`——所以 `/export/png` 得到 `.png`、`/export/docx` 得到 `.docx`，**扩展名由路由决定，改路由会改扩展名**
- PNG 路径需先把 SVG（mermaid/流程图）用 canvg 4 渲染成 canvas 并 **await** 画完，否则 html2canvas 抓不到（`helper/export.js:handleCaptureSvg`）
- Word 路径依赖 `public/vendor/html-to-docx.browser.js`，由 `prebuild`/`predev` 钩子跑 `scripts/copy-vendor.mjs` 生成，**已 gitignore，不在 git 里**
- PPT 路径不走 vditor，直接 reveal.js；用 `---` 分水平页、`--` 分垂直页；不支持图表渲染

**边界与注意**：

- ~~`handleCaptureSvg` 不还原 SVG 节点~~ **已修复**：改用 `replaceChild` 并在 `finally` 里还原；canvg 4 的 `render()` 也已 await（旧版 fire-and-forget，可能截到空白图）
- ExportPPT 依赖 jsDelivr CDN，离线环境不可用

## 6. 埋点

**线路**：各组件 → `helper/analytics:trackEvent` → `window.gtag`

事件命名约定：`{区域}_{动作}`，category 取区域名。代码内目前共 19 处 `trackEvent` 调用，已知事件包括：

- 侧边栏：`sidebar_doc_create` / `sidebar_doc_select` / `sidebar_doc_delete` / `sidebar_doc_delete_cancel` / `sidebar_doc_rename_*` / `sidebar_toggle`
- 顶栏：`header_import_click` / `header_import_success` / `header_import_error` / `header_export` / `header_full_screen`
- 编辑器：`editor_image_upload_*`（含 `invalid`、`success` 等）
- 导出页：`export_image_submit` / `export_pdf_submit` / `export_docx_submit` / `export_ppt_preview`

**注意**：埋点 label 禁止携带文档正文（commit 4671f71 的约定），`header_import_success` 传文件名属边界。新增事件先在 `07-business-logic.md` 顶端登记一次。

旧版 `trackEvent` 内有一行遗留 `debugger`，已删除，并由 eslint `no-debugger` 规则把关。
