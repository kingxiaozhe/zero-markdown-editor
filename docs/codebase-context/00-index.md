# zero-markdown-editor — 代码库参考文档索引

- 最后更新: 2026-07-28 15:46 UTC
- 扫描类型: incremental（实测复盘：106 用例全绿，coverage 45.64% 整体 / 98.24% storage / 95.74% Sidebar / 88.63% store）
- 项目根: /Users/zero/MyCode/zero-markdown-editor

## 文档导航

| 文档              | 内容              | 什么时候看               |
| ----------------- | ----------------- | ------------------------ |
| 01-overview       | 项目概述与技术栈  | 初次接触项目             |
| 02-directory      | 目录结构          | 找文件放哪/在哪          |
| 03-architecture   | 架构与模块关系    | 新代码归属、理解依赖方向 |
| 04-api-routes     | API 接口汇总      | 调接口前查重             |
| 05-data-models    | 数据模型与类型    | 定义类型前查重           |
| 06-core-modules   | store/helper/组件 | 写组件前查复用           |
| 07-business-logic | 关键业务逻辑      | 改业务流程前看线路       |
| 08-conventions    | 编码规范与约定    | 动手写代码前             |
| 09-changelog      | 文档变更记录      | 追溯文档演进             |

## 快速定位

| 我想找…                           | 去                                |
| --------------------------------- | --------------------------------- |
| 文档怎么存的（localStorage 键名） | 05-data-models、07-business-logic |
| 导出 PNG/PDF/Word/PPT 的完整线路  | 07-business-logic                 |
| 有没有现成组件                    | 06-core-modules                   |
| 路径别名 `@helper` 之类怎么配的   | 03-architecture、08-conventions   |
| 命名/风格规矩                     | 08-conventions                    |

## 一句话概要

纯前端、无后端的在线 Markdown 编辑器（Arya），基于 Vue 3 + Vite + Vditor，所有文档数据只存在浏览器 localStorage。
