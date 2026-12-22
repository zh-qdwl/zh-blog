---
id: ISSUE-008
title: 文章页上线后的四处收尾：复制按钮被遮、写作教程过时、部署方式写错、开花被裁切
status: open
owner: leader-my-blog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - REQ-003 测试报告「待立项候选」（docs/tests/TEST-REQ-003-article-page-extras.md）
  - REQ-003 知识库与收尾评论（PR 11 评论 7950408611、7950454574）
  - 负责人 zhanghao 2026-12-22 在 leader 窗口拍板立项，原话「立项修掉」；随后补充「都一起修吧」，把第四处也纳入
  - ISSUE-007 测试报告「待立项候选」与架构师记录（PR 12 评论 7949444314）
---

# ISSUE-008 · 文章页上线后的四处收尾

四处都不大，负责人定了一起修。其中 I2 已由 PR 14 改好，本件不重复改（见「定位」）。

## 现象

- **I1 · 手机上「复制」按钮会被悬浮按钮盖住一部分**：代码块滚到屏幕底部附近时，右下角的悬浮按钮（返回顶部、直达评论）压在「复制」上。滚动一下就能错开。
- **I2 · 写作教程没说摘要会显示在文首**：《如何写一篇新文章》写着 `description`「会显示在列表和搜索结果里」。REQ-003 上线后它还会显示在文章开头，照教程写的人不知道。
- **I3 · 文档里的部署方式与实际不符**：文档写站点由 Cloudflare Pages 部署，实际的构建记录都是 Workers Builds。不影响网站运行，但照文档去 Cloudflare 后台的 Pages 里会找不到这个项目。
- **I4 · 选中贴边文字时，开花效果被裁掉一截**：鼠标设备上选中正文首段、行首或行尾的字，花伸出正文四边的部分画不出来。纯装饰，文字不受影响。

## 复现

**I1**（测试工程师、前端工程师在 REQ-003 里各自观察到，立项时没有重新复测）

1. 视口 375×812，打开一篇有代码的文章，例如 `/blog/tmux-guide/`
2. 往下滚过 0.8 屏，悬浮按钮出现
3. 继续滚，让某段代码的右上角落到屏幕右下角

**I2**：打开 `/blog/how-to-write-posts/`，看「第二步」的示例和字段说明；再看任意一篇文章的开头。

**I3**：看 GitHub 上 `master` 任意一次合并提交的检查记录，例如 `6d7fe9b`、`83544ab`、`a22312b`。

**I4**（前端工程师在 ISSUE-007 里发现，立项时没有重新复测）：桌面浏览器打开 `/blog/deploy-on-cloudflare/`，用鼠标拖选首段第一行，按住不放，看花的上沿；再拖选行首、行尾的字，看左右两边。

## 期望与实际

| | 期望 | 实际 |
|---|---|---|
| I1 | 手机上任何滚动位置都能直接点到完整的「复制」 | 某些滚动位置被盖住一部分 |
| I2 | 教程说明 `description` 会显示在列表、搜索结果和文章开头 | 只写了列表和搜索结果 |
| I3 | 文档写的部署方式与实际一致 | 文档写 Pages，实际是 Workers |
| I4 | 选中贴边文字时花是完整的 | 伸出正文四边的部分被裁掉 |

## 定位

**I1**

- 悬浮按钮：`src/components/FloatingActions.astro`，`position: fixed`、`z-index: 80`；窄屏（≤640px）在 `right: 14px; bottom: 18px`，两个 40px 的圆钮竖排，滚过 0.8 屏才显示。
- 复制按钮：`src/styles/base.css` 的 `.code-copy`，右浮动在代码块首行右侧。
- 组件挂在 `src/layouts/BaseLayout.astro:102`，全站都有。改它的位置或显隐会影响其他页面。

**I2**：`src/content/blog/how-to-write-posts.md:25`（示例里的说明）和 `:37`（字段说明只写了「简介」）。负责人在文档工程师窗口说了「补一句」（见 PR 14 正文），已由 PR 14（`docs/post-description-summary`）改好 `:37`，等负责人合入。**本件不再改这个文件**，只在合入前确认 PR 14 已合。

**I3**

- 证据：上面三次合并提交的检查都来自 `Cloudflare Workers and Pages` 应用，名称是 `Workers Builds: zh-blog`，结果里的脚本名是 `zh-blog`，没有 Pages 的部署记录。`docs/comments-backend.md:20` 也写着本站在 `*.workers.dev`。
- 没有登录 Cloudflare 后台核对。仓库里没有 `wrangler` 配置，构建命令和输出目录应当是在后台设置的。
- 现行文档里要核对的地方：
  - `CLAUDE.md:10`、`:12` 和 `AGENTS.md:10`、`:12`（两份要同步改）
  - `README.md:3`、`:161`
  - `docs/tests/README.md:21`
  - `my-blog-dev-team/project.md:5`、`:14`、`:40`、`:59`、`:61`
  - `my-blog-dev-team/roles/` 下的 `devops.md:3`、`:7`，`leader.md:6`，`test-engineer.md:12`
  - `my-blog-dev-team/knowledge/hard-constraints.md:32`（只改平台名称，不改约束本身）
  - `public/_headers:1` 的注释

**I4**

- 画布和正文一样大：`src/scripts/selection-flower.js:89-98` 按 `clientWidth` / `offsetHeight` 设宽高，`src/styles/base.css` 的 `.prose.has-flower-canvas > .flower-canvas` 定位在 `left: 0; top: 0`。伸出去的部分没有地方画。
- 架构师在 ISSUE-007 里按代码估算，花向上最多伸出选中的字约 47px。
- **不能带回 ISSUE-007 修好的问题**：画布不占位、正文到评论区的间距不变、窄窗口下没有横向溢出、窗口缩放后仍正常。
- ISSUE-007 的 V7 要求「画布宽高等于正文宽高」。画布一旦要比正文大，这一条就不再适用，需要在本件的验收点里写新的判据。

## 不在本件里

- 公开文章《把博客部署到 Cloudflare Pages》：它是给读者的 Pages 教程，本身讲得通。要不要改由负责人另定。
- 已关闭的需求、方案、测试、issue 文档，以及只读归档 `docs/superpowers/`：保留当时的写法。

## 修复方向与验收点

<架构师写：改哪里、怎么算修好。>
