---
id: ISSUE-001
title: 修复项目检查发现的缺陷（视觉 / 响应式 / 代码健康 / 文档）
status: open
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 A班项目检查（架构师 / 设计师 / 测试工程师只读报告）
---

# ISSUE-001 · 修复项目检查发现的缺陷

A班 2026-12-16 只读检查（基线 `origin/master` `4408136`）的缺陷，按负责人确认「修复」立项。
基线健康：`npm test` 147 通过、`npm run build` 33 页通过。

> 不纳入本 ISSUE：负责人工作区里未提交的 Hero 底图调色改动（`Hero.astro` / `consts.ts` / `tokens.css` / `tokens.test.ts`）与未跟踪的 `public/favicon.ico` —— 别动。

## 现象 / 期望与实际（按组）

### A · 视觉 / 响应式

- **A1 · 404 大号数字对比度不足**：`src/pages/404.astro:27-30` 用 `--brand → --brand-strong` 做 `background-clip: text` 的透明字，亮色主题对白底只有 2.14:1 / 2.77:1（大字号要求 ≥ 3:1）；`src/styles/tokens.test.ts` 的「`--brand` 不得当文字色」守卫只扫 `color:` 与 `--*-color`，这种写法漏过。
  - 期望：亮/暗主题都 ≥ 3:1，且守卫能拦住这类写法。
- **A2 · 移动端 `.category` 被当 chip 加了内边距**：`src/styles/layout.css:429-433` `.tag, .category, .post-meta a { padding: 5px 12px }` 命中 `src/components/PostCard.astro:31` 与 `src/pages/blog/[...slug].astro:80` 的纯文字分类链接（`PostCard.astro:115-118` 无背景无边框），≤640px 时数字多出约 12px 缩进、卡片 head 行被垫高。
  - 期望：纯文字 `.category` 不加 chip padding；`.tag` 的 chip 外观保持不变。
- **A3 · 搜索遮罩被悬浮按钮 / 桌宠压住**：`src/components/SearchPanel.astro:34` z-index 50，而 `src/components/FloatingActions.astro:47` 是 80、`src/components/ModelWidget.astro:377` 是 90；滚动后打开搜索，右下按钮和左下桌宠浮在遮罩上且可点。
  - 期望：搜索遮罩打开时位于最上层（或按钮/桌宠被遮罩覆盖且不可交互）。
- **A4 · 文章页移动端正文列过窄**：`src/pages/blog/[...slug].astro:163` 固定 `padding: 28px 32px`，640 断点（296-313 行）只调了标题与上下篇；375px 屏下正文仅约 279px 宽。
  - 期望：窄屏正文列留白合理（如左右 16px 级）。
- **A5 · 文章页壁纸硬编码图片路径**：`src/pages/blog/[...slug].astro:151` 写死 `url('/labixiaoxin2.webp')`，与 `src/consts.ts:64` 的 `HERO_IMAGE` 两处维护；152-153 行还有无效的 `filter: blur(0px); opacity: 1`。
  - 期望：壁纸路径有单一来源（与 `HERO_IMAGE` 对齐或走令牌），清掉无效声明。
- **A6 · 引用了不存在的令牌 `--bg-card`**：`src/components/FriendLinks.astro:69` `var(--bg-card, var(--bg))`，tokens 里只有 `--card`（`src/styles/tokens.css:58/117`）；暗色下友链卡底回退成 `--bg`，且 80 行硬编码阴影。
  - 期望：用存在的令牌（`--card`），暗色下观感对齐。
- **A7 · 触控目标偏小**：`src/styles/layout.css:310-315` `.icon-btn` 36×36；`src/components/FloatingActions.astro:96-98` 移动端 `.fa-btn` 36px；`.tag` 实测高约 32px（`layout.css:429-433` 注释声称 ~40px）。
  - 期望：移动端触控目标达到项目认可的最小尺寸（设计师定口径）。

### B · 代码健康

- **B1 · `src/lib/social.ts` 的「单一数据源」承诺已破**：`social.ts:6` 注释说 ProfileCard / Hero / Footer 三处消费同一份数组，但 `SOCIAL_LINKS` 的原始值（`social.ts:23-30`）另抄了一遍 `src/consts.ts:90-102` 的 `SOCIAL`；实际只有 `src/components/widgets/ProfileCard.astro:3,6` 用了 `SOCIAL_LINKS`，`src/components/Footer.astro:16-18` 仍手写 `SOCIAL.github/email/rss`，Hero 没引用；`src/consts.test.ts:149-168` 没断言两边一致。
  - 期望：单一来源（`SOCIAL_LINKS` 从 `consts.SOCIAL` 派生，或只留一处），Footer 走 `SOCIAL_LINKS`，补一致性断言。
- **B2 · `ModelWidget.astro` 里有两份模型清单**：`src/components/ModelWidget.astro:5-16` 声明 `const MODELS` 但模板/脚本没用到（真正生效的是 :43 起 client script 里的字面量数组）。
  - 期望：只留一份，加模型时一处生效。
- **B3 · `astro.config.mjs` 自己用正则读 frontmatter，与 content loader 不一致**：`astro.config.mjs:18-58` 用正则扫 `src/content/blog`；`:23` 的 `readdirSync` 非递归，而 `src/content.config.ts:6` 是递归 `glob('**/*.{md,mdx}')`；`:55` 的 key 用文件名拼 `/blog/<slug>/`，子目录文章的 `post.id` 会带目录前缀（`src/pages/blog/[...slug].astro:22` 用的就是 `post.id`）。
  - 期望：目录规则与 id 规则和 loader 一致（递归遍历、同一套 id 规则），lastmod 提取可单测。

### C · 文档与门禁

- **C1 · README 与现状不一致**：`README.md:61` 还写 `'none'（当前）`，实际 `src/consts.ts:159` 已是 `provider: 'twikoo'`；`README.md:38-47` 页面路由漏 `/series`、`/series/[series]`、`/friends`；`README.md:17-36` 目录树漏 `src/scripts/`、`src/vendor/`、`docs/`。
  - 期望：README 与现状一致。
- **C2 · 项目层角色补充 / 配置注释漂移**：`my-blog-dev-team/roles/test-engineer.md:20` 等仍写 `none` 是默认；`vitest.config.ts` 注释说「靠 `npm run build` + 产物断言验证」，但仓库没有任何产物断言脚本。
  - 期望：按现状改对。
- **C3 · 没有类型检查门禁**：`package.json` 只有 `dev/start/build/preview/astro/test`，未装 `@astrojs/check`，无 `.github/` CI。
  - 期望：架构师评估——至少加 `astro check` 脚本可跑（装 `@astrojs/check`），要不要 CI 由负责人定。

## 复现

- A1：看 `src/pages/404.astro:27-30` 与 `src/styles/tokens.css:7-8`，算对比度 2.14 / 2.77。本地 `npm run dev` 开 404 看。
- A2：`npm run dev` 窄屏（≤640px）看文章卡片 / 文章页分类行。
- A3：`npm run dev` 滚动后打开搜索遮罩。
- A4：375px 视口看文章页正文宽度。
- B1/B2/B3：分别看 `social.ts`、`ModelWidget.astro`、`astro.config.mjs` 对应行。
- 命令基线：`npm test`、`npm run build`。

## 期望与实际

- 期望：上述 A1–A7、B1–B3、C1–C3 逐条修复，`npm test` 与 `npm run build` 全过，新增回归测试能拦住所述问题。
- 实际：逐条见上。

## 修复方向与验收点

（架构师填：逐条修复方向 + 可验的验收点，设计师附视觉口径）
