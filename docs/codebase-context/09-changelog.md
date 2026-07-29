# 文档变更记录

| 日期(UTC) | 类型 | 变更摘要 | 涉及文档 |
| --- | --- | --- | --- |
| 2026-07-20T04:58Z | full | 首次全量扫描（v3.3.0，对应当时 33 个源文件） | 全部 10 份 |
| 2026-07-20T05:40Z | dev回写 | 实跑验证构建/测试：确认 Node 24 下需 `--openssl-legacy-provider`；修 jest 别名映射；新增 storage/utils 单测（53 用例，storage.js 覆盖率 98.48%）；修正「vendor 文件不在仓库里」的错误断言 | 01、04、09、00 |
| 2026-07-20T07:30Z | 重构 | **Vue 2 → Vue 3 + Vite 迁移**：vue 3.5 / vue-router 4 / element-plus / Vite 8 / Vitest 4 / ESLint 10 扁平配置；新增 `store/documents` 响应式层取代 `$root` 事件总线；自建 SVG 雪碧图；删除 31597 行 vendored element-ui CSS 与 4 处死代码；修复 SVG 导出不还原、canvg 未 await、debugger、断点不一致等历史问题 | 01、02、03、06、07、08 |
| 2026-07-26T04:15Z | dev回写 | 补组件层测试：Sidebar(12)/HeaderNav(9)/Main(8) 共 29 个新用例，102 全绿；整体覆盖率 21.5%→44.7%，Sidebar 92%、Main 73%、HeaderNav 72%；vditor 替身/element-plus 最小 mock/file-input 拦截三个测试范式落入 testing.md | 09、00 |
| 2026-07-26T04:27Z | dev回写 | deploy.sh 改指本 fork；localStorage 配额兜底（saveContent 返回布尔、importMarkdown 失败回滚、UI 边沿提示），新增 4 用例共 106 | 01、07、09 |
| 2026-07-28T15:46Z | incremental | **cm-init 复盘对齐**：元数据/00-index 推进到当前 UTC；按 explore agent 实测修正「约 120 行」/「`window.$appTitle` 全局存在」/「vditorkhaleesi 由 vditor 自身 cache」/「项目只用 4 个组件」/「HeaderNav 触发 toggle-sidebar」/PreviewVditor 768px 旧规则 等 8 处失真；不重写，只追加/纠错，源文件实测 31 个 | 00、01、02、03、04、05、07、08、09 |
