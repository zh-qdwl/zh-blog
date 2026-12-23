---
id: ISSUE-011
title: 邮箱复制失败时，“联系我”卡片的按钮仍显示“已复制”
status: open
owner: leader-my-blog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - REQ-005（PR 19）里架构师、文档工程师提出，见 DevOps 收尾评论 7983771490 末段
  - 负责人 zhanghao 2026-12-23 在 leader 窗口拍板立项，原话「立项修掉」
---

# ISSUE-011 · 邮箱复制失败时，“联系我”卡片的按钮仍显示“已复制”

## 现象

邮件联系卡片上有个「复制」按钮，用来复制邮箱地址。浏览器没让复制时，按钮照样变成「已复制」。读者以为复制好了，粘贴出来却是空的，或是之前复制的别的内容。

两个页面都有这张卡片：

- `/about/`「关于博主」，标题是「联系我」
- `/guestbook/`「留言」，标题是「私下联系」

平时很少碰到：正式网站是 https，浏览器一般都允许复制。只有新的复制接口不可用或被拒绝，退回的旧办法也失败时才会出现。

## 复现

leader 读代码得出，立项时没有实测，请测试工程师在修前基线里确认。

1. 打开 `/about/`，在页面里让 `navigator.clipboard.writeText` 抛错、`document.execCommand('copy')` 返回 `false`
2. 点「联系我」卡片里的「复制」
3. `/guestbook/` 的「私下联系」卡片同样操作一遍

## 期望与实际

- **期望**：复制失败时不显示「已复制」，读者能知道没复制成，并且能马上手动复制
- **实际**：显示「已复制」1.5 秒，没有任何失败提示

## 定位

- `src/components/ContactCard.astro:83-88`：退回 `document.execCommand('copy')` 后直接调 `done()`，没看返回值。它失败时返回 `false`，不抛错，所以 `catch` 接不住。
- 使用处：`src/pages/about.astro:52`、`src/pages/guestbook.astro:26`。
- 同样的问题在友链的代码框里已由 REQ-005 修好，写法见 `src/components/CopyCode.astro` 的 `copyText`：看返回值，失败时给出提示并替读者选中文字。
- 另外两处复制（`src/components/ArticleShare.astro`、`src/scripts/code-copy.ts`）只用新接口，不走 `execCommand`，没有这个问题，不在本件里。

## 修复方向与验收点

<架构师写：改哪里、怎么算修好。>
