---
id: ISSUE-006
title: 文章页分享挪到目录上方并去掉版权声明 + 文章底部大片空白 + 联系邮箱更正
status: open
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 负责人 zhanghao 2026-12-18 16:09 反馈（REQ-002 上线后）
---

# ISSUE-006 · 文章页分享挪到目录上方并去掉版权声明 + 文章底部大片空白 + 联系邮箱更正

REQ-002 上线后负责人提的三条。基线 `origin/master` `ab13700`。

## 现象

### I1 · 分享块位置与版权声明

- 负责人要求：**「分享此页面」放到目录（TOC）上面**；**版权声明目前不需要**（去掉）。
- 现状：`src/components/ArticleEnd.astro` 整块（`.share-row` 分享本文 / 复制链接 + `.copyright` 版权声明）渲染在 `src/pages/blog/[...slug].astro:104`（`.prose` 之后、`<Comments />` 之前）。
- 目录：`src/pages/blog/[...slug].astro:67` `<Toc slot="toc" />`，在 `src/layouts/BaseLayout.astro:88` 的 `slot name="toc"` 里（`layout="toc"` 的右栏）。
- 参考：`src/components/Toc.astro` 是目录组件（`nav.toc`，`aria-label="目录"`，标题「目录」）。

### I2 · 每个文章下面大片空白

- 负责人：「每个文章下面大片空白，都要检查下去掉」。
- 实测（hello-world 页，内置浏览器）：`document.body.scrollHeight` 3557；`.site-footer` top 3259.95 / height 296.9；footer 内容（`.footer-inner`）bottom 3317 → **页脚内容之后 240px 空白**。
- 来源：`src/styles/layout.css:333` `.site-footer { padding: 32px 0 var(--pet-safe); }`，`src/styles/tokens.css:101` `--pet-safe: 240px`（ISSUE-003 为固定桌宠留的页脚安全区；`layout.css:332` 注释）。
- 去掉它会让 ISSUE-003 修过的「桌宠压住页脚链接」回来——需要新的处理方式（例如只在桌宠可见且真的会挡时留位 / 其它方案），由架构师 + 设计师定；同时排查是否还有别的底部空白来源。

### I3 · 联系邮箱是错的

- `src/consts.ts:96` `email: '1498690097@qq.com'` → 负责人给的正确邮箱是 **`1498690093@qq.com`**。
- 消费方都走 `SOCIAL.email`（`Footer` / `ProfileCard` 经 `src/lib/social.ts:39`；`ContactCard.astro:19`、`FriendApply.astro:38`、`comments/ContactLinks.astro:13`），改 consts 一处即可；`consts.test.ts:181` 断言用 `SOCIAL.email` 会跟着对。

## 复现

- I1：打开任一文章页看底部 `.article-end`（分享 + 版权）；目录在右栏 `nav.toc`。
- I2：打开 `/blog/hello-world/` 滚到底看页脚下方 240px 空白（或看 `layout.css:333` / `tokens.css:101`）。
- I3：`grep -rn "1498690097" src` 命中 `src/consts.ts:96`；页脚/关于页「Email」链接是 `mailto:1498690097@qq.com`。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：I1 分享块出现在目录上方（目录栏里，目录之上），版权声明块从文章页移除；I2 文章页（及全站）页脚下方不再有 240px 大片空白，且尽量不让桌宠挡住页脚链接；I3 邮箱改为 `1498690093@qq.com`，页面 mailto 链接跟着变。
- 实际：见上。

## 修复方向与验收点

（架构师填）
