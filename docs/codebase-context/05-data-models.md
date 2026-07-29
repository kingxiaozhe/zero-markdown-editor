# 数据模型与类型

项目为纯 JavaScript，**没有 `types/`、`models/`、`interfaces/` 目录，也没有 TypeScript 类型声明**。以下模型从 JSDoc 与实际读写代码反推，定义源头在 `src/helper/storage.js`。

## 实体

### Document（文档元信息）

| 字段        | 类型   | 说明                                                            |
| ----------- | ------ | --------------------------------------------------------------- |
| `id`        | string | 形如 `doc_{Date.now()}_{随机7位36进制}`，由 `generateId()` 生成 |
| `title`     | string | 空白时回落为 `'未命名文档'`                                     |
| `createdAt` | number | 毫秒时间戳                                                      |
| `updatedAt` | number | 毫秒时间戳；仅在 `saveDocContent` / `renameDocument` 时刷新     |

定义位置：`src/helper/storage.js`（JSDoc + `createDocument`）主要使用方：`components/Sidebar.vue`（列表渲染）、`pages/Main.vue`（当前文档切换）

**文档正文不在这个对象里**，另存一个 key，见下。

## localStorage 键位表（本项目的"表结构"）

| Key | 内容 | 读写位置 |
| --- | --- | --- |
| `arya_documents` | `Document[]` 的 JSON 串。读出时按 `updatedAt` 倒序排列 | `getDocuments()` / `setDocuments()` |
| `arya_doc_{id}` | 单篇文档的 Markdown 原文（纯字符串） | `getDocContent()` / `saveDocContent()` |
| `arya_active_doc` | 当前激活文档的 id | `getActiveDocId()` / `setActiveDocId()` |
| `vditorvditor` | **历史遗留**单文档键，仅供 `migrateFromLegacy()` 一次性迁移后删除 | `src/helper/storage.js` |
| `vditorkhaleesi` | 预览用 vditor 实例（DOM id `khaleesi`）的内容缓存；**不是 vditor 自带 cache 机制**——`PreviewVditor.vue` 显式 `localStorage.setItem('vditorkhaleesi', this.pdata)`，且该实例未设 `cache: { enable: ... }` | `src/components/PreviewVditor.vue:setDefaultText` |

前缀常量集中在 `src/helper/storage.js` 顶部：`KEY_DOCUMENTS` / `KEY_ACTIVE_DOC` / `LEGACY_KEY` / `CONTENT_PREFIX`。**新增 key 一律加 `arya_` 前缀并在此登记。**

## 枚举 / 映射常量

| 名称 | 取值 | 定义位置 |
| --- | --- | --- |
| `exportTextMap` | `/export/png`→导出 PNG、`/export/pdf`→导出 PDF、`/export/docx`→导出 Word、`/export/ppt`→PPT 预览 | `src/config/constant.js` |
| `appTitle` | `'Arya - 在线 Markdown 编辑器'`（Vue 3 迁移已移除 `window.$appTitle` 全局变量，仅在 `src/main.js` import 使用） | `src/config/constant.js` |

## 大段内置文本（非模型，但常被误当数据）

| 名称 | 用途 | 定义位置 |
| --- | --- | --- |
| `default`（默认 Markdown） | 首次进入/迁移时的初始正文，含 mermaid、echarts 示例 | `src/config/default.js`（221 行模板字符串） |
| `about`（关于页 Markdown） | `/about-arya` 的全部内容 | `src/config/about.js`（207 行模板字符串） |

## 已知数据风险

- ~~localStorage 无容量兜底~~ **已修**（commit 698946f）：`saveDocContent` 捕获配额异常并返回 `false`；Main 在成功→失败边沿弹一次错，不在防抖重试里刷屏
- `importMarkdown` 在建档写入失败时回滚已创建的元信息；HeaderNav 提示用户
- `getDocuments()` 解析失败静默返回 `[]`（`catch {}`），文档列表损坏时表现为"文档全没了"而非报错
