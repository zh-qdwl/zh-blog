---
id: ISSUE-002
title: 修复 P1：搜索结果样式失效 + 暗色首页首屏过亮
status: open
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 设计师整站设计评估（PR #4 评论 7768031100）
  - 2026-12-16 设计师 REQ-001 上线后回看（PR #4 评论 7767483346）
---

# ISSUE-002 · 搜索结果样式失效 + 暗色首页首屏过亮

设计师整站评估里两条 P1（按建议顺序先修这两条）。基线 `origin/master` `5ff6064`。

## 现象

### S1 · 搜索结果样式整块失效（P1）

- `src/components/SearchPanel.astro:169-186` 用 `createElement` 生成结果项，节点上没有 Astro 的作用域属性 `data-astro-cid-*`，而线上 CSS 是作用域选择器（如 `.results[data-astro-cid-lsfpl5zw] a[data-astro-cid-lsfpl5zw]` 等）。
- 线上实测：搜 `tmux` 时结果里的 `a` / `.t` / `.d` 全部是 `display:inline; 16px; font-weight:400; 蓝色` —— 标题与摘要连成一段，没有 padding / 省略 / 悬停态，键盘上下选中也没有 `aria-selected` 高亮（看不出选中哪条）。

### S2 · 暗色首页首屏仍是一整屏亮图（P1）

- `src/consts.ts` 的 `HERO_TONE='light'` 只按底图明暗决定 hero 文字色；暗色主题下首屏仍是 100svh 粉白蜡笔小新全家福，和深色正文页面断层。
- 负责人工作区已有未提交的 tint 尝试：`Hero.astro`（`.hero-tint` / `.hero-type-wrap`）、`tokens.css`（`--hero-image-blend` / `--hero-image-tint`）、`consts.ts`（`HERO_FOCUS` 38% 45%）、`tokens.test.ts`（+1 条底托对比度用例）。设计师建议推进进正式方案。
  - 参考（只读，别把负责人 WIP 直接提交进本分支）：`git -C E:/github/my-blog diff`（主仓工作区，未提交）。

## 复现

- S1：线上 https://blog.zhgyx.dpdns.org/ 打开搜索面板搜 `tmux`，看结果项样式；或看 `SearchPanel.astro:169-186`。
- S2：暗色主题打开首页（1280×800）。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：S1 搜索结果项恢复卡片样式（标题 / 摘要排版、悬停、键盘 `aria-selected` 高亮），并补一条能拦住这类写法（动态节点没吃到作用域样式）的断言；S2 暗色主题首屏不再整屏亮图、与暗色页面协调，亮色主题与对比度合同不退步。
- 实际：见上。

## 修复方向与验收点

（架构师填）
