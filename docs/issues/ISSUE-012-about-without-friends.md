---
id: ISSUE-012
title: “关于博主”页去掉友链内容，换链用的本站简介换一句
status: open
owner: leader-my-blog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 负责人 zhanghao 2026-12-23 在 leader 窗口交办，原文见「负责人的要求」
  - REQ-005（PR 19）当时定的是关于页保留友链，本件改掉这个决定
---

# ISSUE-012 · “关于博主”页去掉友链内容，换链用的本站简介换一句

## 负责人的要求

原文：

> 名称：昊的博客
> 链接：https://blog.zhgyx.dpdns.org/
> 头像：https://blog.zhgyx.dpdns.org/touxiang.webp
> 简介：Welcome to Howard blog
>
> 这个改一下
>
> 然后关于博主页不需要友链的内容

## 期望与实际

| | 期望 | 实际（`master` @ `a52a4f9`） |
|---|---|---|
| I1 本站信息 | 简介是「Welcome to Howard blog」，名称、链接、头像不变 | 简介是「记录编程、技术与思考」，另外三项与原文相同 |
| I2 “关于博主”页 | 没有友链内容 | 正文下面有「小伙伴们」（友链卡片、「查看友情链接页 →」）和「交换友链」（本站信息、需要你提供什么）两块 |

**以下是 leader 的理解，负责人可推翻**

- I1 的原文是「纯文本」那一格。HTML 那一格也带简介，用的是同一份数据，会一起变；Markdown 那一格没有简介，不变。
- I1 的英文照原文写，`blog` 是小写 b。首页大标题里写的是 `Welcome to Howard Blog...`，那一句不动。
- I1 只改换链用的简介。网站自己的描述（`SITE_DESCRIPTION`，搜索引擎和 RSS 用）不动。
- I2 去掉的是上面两块，「联系我」卡片、评论区和正文都保留。去掉之后，进友链页走顶部菜单「关于 → 友链」。

## 定位

**I1**：`src/consts.ts:130`，`FRIEND_LINK_INFO.desc`。

**I2**

- `src/pages/about.astro:35-50`，以及只给这两块用的导入和样式（`.friends-section`、`.section-heading`、`.friends-empty`、`.friends-more`）。
- 去掉后没有别处再用的组件：`src/components/FriendLinks.astro`、`src/components/FriendApply.astro`。`FriendAvatar.astro`、`FriendInfoCode.astro`、`CopyCode.astro` 友链页还在用。
- 说到“两页共用”的地方要跟着改：`src/consts.ts:122-126` 和 `FriendRows.astro`、`FriendSwap.astro`、`FriendAvatar.astro` 的注释，`README.md`「加一条友链」一节，`my-blog-dev-team/roles/frontend-engineer.md:42`。

**不在本件里**：`ContactCard.astro` 的复制按钮，由 ISSUE-011（PR 20）修。

## 修复方向与验收点

<架构师写：改哪里、怎么算修好。>
