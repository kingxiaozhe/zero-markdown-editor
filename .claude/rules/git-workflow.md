---
description: Arya 的分支与提交约定：gitmoji + 英文祈使句，master 保护，PR 合入
---

# Git 工作流

## 仓库

- remote: `origin` → `git@github.com:kingxiaozhe/zero-markdown-editor`（本仓库为 nicejade/markdown-online-editor 的 fork）
- 主分支: `master`

## 分支

- 命名：`feature/{简述}`、`fix/{简述}`、`chore/{简述}`（小写 kebab-case）
- **`master` 为保护分支，禁止直接 push**；所有改动走分支 + PR
- 合并方式：squash merge（保持历史为一 commit 一特性，与现有历史一致）

## Commit

风格：**gitmoji 前缀 + 空格 + 英文祈使句**，首字母大写，句尾不加句号。关联 issue 时在末尾追 `#编号`。

历史真实示例：

```text
✨ Support export word(*.docx) #104
🚑️ Fix export pdf error #44
⬆️ Upgrade vditor to 3.11.2
💄 Optimize website styles
🔖 Update version to 3.2.0
```

常用 emoji 对照（沿用现有历史，勿自造）：

| emoji | 用途 |
| ---- | ---- |
| ✨ | 新功能 |
| 🐛 / 🚑️ | 修 bug / 紧急修复 |
| 💄 | 样式与 UI |
| ⬆️ | 升级依赖 |
| 📝 | 文档 |
| 🔖 | 版本号变更 |
| ♻️ | 重构 |
| ✅ | 测试 |
| 🔥 | 删除代码/文件 |

规则：

- 一次 commit 一个逻辑变更
- 禁止 `wip`、`fix`、`update`、`修改` 这类无信息量消息（历史中的 `新增导入功能` 类中文裸消息属遗留，不作为范例）
- 版本号变更单独一个 `🔖` commit，同时改 `package.json` 的 `version`

## 提交前

`package.json` 已配 husky `pre-commit` → `lint-staged` → 对 `**/**.{js,json,pcss,vue,css,scss}` 跑 `prettier --write`。

- 依赖未安装时 husky 钩子不生效，手动跑 `pnpm format` 再提交
- ⚠️ `pnpm lint:fix` 会改文件，跑完先 `git diff` 确认再提交

## PR / 合入

- PR 描述至少包含：改了什么、为什么、如何验证（对应 `.claude/rules/testing.md` 的手工验收清单）
- 合入前置：`pnpm build` 通过、`pnpm test` 通过、`pnpm lint` 零 error、覆盖率不低于改动前
- 涉及导出链路 / localStorage 键位 / 隐私表述的改动，PR 里必须显式说明

## 不要碰的

- `commands/deploy.sh` 会 **force push 到上游 `nicejade/markdown-online-editor` 的 gh-pages**。本 fork 直接执行 `pnpm deploy` 会推错仓库——修改目标地址前不要运行
- 部署与发布动作（`pnpm deploy`、`pnpm release`）一律先与用户确认，不自行执行
