# API 接口汇总

**本项目没有 `api/` 或 `services/` 目录，也没有自建后端。** 数据全部落在浏览器 localStorage。

以下是代码中仅有的外部网络调用与远程资源依赖，供改动时查阅。

## 外部 HTTP 调用

| 用途 | 方法 | URL | 参数 | 返回处理 | 定义位置 |
| --- | --- | --- | --- | --- | --- |
| 编辑器图片上传（图床） | POST | `https://sm.ms/api/upload` | FormData 字段 `smfile`，单文件上限 5MB | `onloadCallback` 解析 `resp.code`：`success`/`image_repeated`/`invalid_source`，**并兼容 `resp.success === true` 的备用判定**（sm.ms 偶发返回结构变化），成功则 `vditor.insertValue` 插入 Markdown 图片语法 | `src/pages/Main.vue:189`（`initVditor` 的 `upload.handler` + `onloadCallback`） |

注意事项：

- 用的是裸 `XMLHttpRequest`，无超时、无重试、无鉴权 token
- **上传的图片会离开用户设备**，与项目"数据不上传服务器"的主张只在图片这一项上不成立，改动此处需谨慎

## 远程资源加载（非 API，但属外部依赖）

| 用途 | 地址 | 定义位置 |
| --- | --- | --- |
| reveal.js 插件（markdown/marked/highlight/search/notes/zoom 等） | `https://cdn.jsdelivr.net/npm/reveal.js@3.8.0/plugin/...` | `src/pages/ExportPPT.vue:initReveal` |
| Google Analytics（`window.gtag`，由页面模板注入，非代码 import） | — | `src/helper/analytics.js` 只做存在性判断 |

## 本地脚本按需加载

| 用途 | 路径 | 定义位置 |
| --- | --- | --- |
| html-to-docx 浏览器版（导出 Word 时才动态 `<script>` 注入） | `/vendor/html-to-docx.browser.js` | `src/pages/ExportDocx.vue:loadHTMLtoDOCX` |

该文件由 `predev`/`prebuild` 钩子跑 `scripts/copy-vendor.mjs`，从 `node_modules/@turbodocx/html-to-docx/dist/` 拷贝生成，**已加入 `.gitignore`，不提交**。

> 历史坑（已修）：它曾经既被 git 跟踪、又被构建钩子覆盖，跑一次构建就产生 7.8 万行的无关 diff。Vue 3 迁移时统一为「只由钩子生成、不入库」。

⚠️ pnpm 默认拦截该包的 postinstall（只打印营销文案，不产出任何东西），决定记录在 `pnpm-workspace.yaml` 的 `allowBuilds`。**我们需要的 dist 产物是发布包内预构建的，与该脚本无关。**

## 内部"接口"层（localStorage CRUD）

功能上等价于本项目的数据访问层，签名见 06-core-modules 的 helper/storage 一节。
