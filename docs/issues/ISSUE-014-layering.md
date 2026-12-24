---
id: ISSUE-014
title: 梳理依赖关系，做分层解耦
status: verified
owner: leader-my-blog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 负责人 zhanghao 2026-12-24 在 leader 窗口交办，原话「梳理下这个项目的依赖关系，做下分层解耦」
---

# ISSUE-014 · 梳理依赖关系，做分层解耦

基线 `master` @ `dbc57f2`。数字由 leader 用脚本扫 `src/` 和 `astro.config.mjs` 的引用得出，不含单测；架构师出方案时请复核。

## 现在的依赖关系

```
pages ──→ layouts ──→ components ──→ lib ──→ consts
  │                       │  └──→ vendor/kurocat（只有桌宠组件用）
  └──→ components、lib、scripts、consts
astro.config.mjs ──→ lib（3 个构建插件）
```

已经做得好的，不要改坏：

- 组件没有引用页面；`lib` 向外只有一处，`social.ts` 引用 `consts.ts`。
- 除了第三方引擎 `vendor/kurocat` 内部的一处，没有循环引用。
- 读取文章和动态只在 `lib/posts.ts`、`lib/activity.ts`，页面不直接碰内容集合。

## 问题

| | 在哪 | 现状 | 带来的麻烦 |
|---|---|---|---|
| D1 | `src/consts.ts` | 257 行、22 个导出，被 21 个文件引用。站点信息、首屏、评论配置、友链名单、家乡照片名单和类型都在一起 | 加一条友链，改的是评论后台配置所在的文件；几乎所有组件都依赖它 |
| D2 | `src/lib/` | 20 个模块平铺，混着四类：读内容（`posts`、`activity`）、纯计算（`posts-core`、`site-stats` 等）、只给构建用的插件（`table-wrap`、`code-highlight`、`lastmods`）、只给浏览器或单测用的（`page-views`、`contrast` 等） | 从位置看不出一个文件能在哪里用、能依赖谁 |
| D3 | 几个大组件 | 逻辑写在组件的 `<script>` 里：`ModelWidget.astro` 787 行，脚本 448 行，直接引用引擎的 6 个文件；`Toc.astro` 268 行；`SearchPanel.astro` 209 行，搜索打分也在里面；`CommentsTwikoo.astro` 148 行 | 界面和逻辑绑在一起，难改也难测 |
| D4 | 单测 | `search-score`、`twikoo-loader`、`css-retry` 三份单测把 `.astro` 当文本读进来，截出一段代码再用 `new Function` 运行 | 是 D3 的后果；组件里换个写法，功能没坏单测也会断 |
| D5 | 评论区 | 靠 `window.__commentsWhenNear` 和 `window.__createDotLoader` 传函数，后一个由 `BaseLayout.astro` 挂上去 | 依赖看不见，类型检查也管不到。原因是 `is:inline` 脚本不能 `import`，代码注释里有说明 |
| D6 | 全仓 | 分层规则没有写下来，也没有检查 | 以后谁都可能写出反向引用，没人发现 |

## 期望

- 每个目录是哪一层、能依赖谁，写清楚，并有自动检查守着。
- 上面 D1–D6 逐条给出结论：改、怎么改，或者不改、为什么。**不为分层而分层**，拆了没有好处的就不拆。
- 读者看到的页面和行为完全不变。

## 边界

- 不改界面、文字、网址、RSS、搜索结果，也不改浏览器里已存的设置（主题、桌宠等键名）。
- 不换框架，不新增运行时依赖。
- `src/vendor/kurocat/` 是第三方代码，内部不动，包括那处循环引用。
- `copyText` 在 `ContactCard.astro` 和 `CopyCode.astro` 各写一份是有意的，不合并。
- 负责人「先不修」的复制失败后丢键盘焦点，不带进来。
- 负责人平时要改的内容（友链、照片、站点信息）必须仍然好找。搬了位置，`README.md`、`CLAUDE.md`、`AGENTS.md` 里的指引一起改。

## 修复方向与验收点

架构师写进 `docs/specs/SPEC-7-layering.md`，负责人确认后再编码。
