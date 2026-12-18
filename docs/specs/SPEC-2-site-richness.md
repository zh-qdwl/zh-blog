---
id: SPEC-2
title: 丰富站点体验（一期）· 站点数据一览 / 网站动态页 / 文章分享与版权声明 · 技术方案
status: draft          # draft → confirmed
owner: 架构师
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - docs/requirements/REQ-002-site-richness.md（382bff1）
  - docs/design/REQ-002-site-richness/prototype.html（0d451be）
---

# SPEC-2 · 丰富站点体验（一期）

> 架构师落笔（2026-12-18），基线 `req/REQ-002-site-richness` @ `0d451be`（主线 `cc4ab13`）。
> 视觉/交互以原型 `prototype.html` 与产品经理设计确认（PR #9 评论 7829416093）为准；本页把**架构师待定项**（路由 / 统计口径 / 剪贴板分支 / 内容形态）拍死，并出验收 checklist。
> **待负责人确认（不阻塞方案确认，但阻塞上线）**：初始网站动态 6 条 + 版权声明文案（含「原创」是否适用所有文章、转载约定）；见 §3.5。

## 1 · 目标

在不改顶部导航、Hero、运行时间条、搜索、评论、RSS、归档与侧栏既有行为的前提下：
1. 首页在 `.uptime` 之后新增「站点一览」四格卡：**已发布文章 / 累计字数 / 近 30 天更新 / 最近更新**，全部构建期从已发布文章自动算出（零数据与极大值不崩不溢出）。
2. 新增 `/activity/`「网站动态」页：年 → 月两级分组、时间倒序；新增动态只补一个内容文件，不改页面结构；页脚入口全站可达。
3. 文章页正文 `.prose` 之后、评论区之前新增「分享本文（复制链接，真实剪贴板 + 失败手动复制兜底）+ 版权声明」。

## 2 · 改动清单

| 文件 | 改什么 |
|---|---|
| `src/content.config.ts` | 新增 `activity` 内容集合（见 §3.4） |
| `src/content/activity/*.md`（新） | 初始 6 条动态（文案待负责人确认，见 §3.5）；空目录也必须能构建（空态） |
| `src/lib/site-stats.ts`（新，纯函数） | `countChars` / `computeSiteStats` / `formatWordCount` / `formatLatestDate`（见 §3.1） |
| `src/lib/site-stats.test.ts`（新） | 纯函数边界单测 |
| `src/lib/posts.ts` | 追加 `getSiteStats(now?)` 包装（读 `getPublishedPosts()` + `computeSiteStats`） |
| `src/components/SiteStats.astro`（新） | 「站点一览」四格卡（SSR，无 JS）；样式用 scoped `<style>`、全走现有令牌 |
| `src/pages/index.astro` | 在 `<UptimeBar />` 与 `<p class="section-title">最新文章</p>` 之间插 `<SiteStats />` |
| `src/lib/activity-core.ts`（新，纯函数） | `ActivityEntry` / `groupActivities` / `sortActivities` / `formatActivityDay`（见 §3.4） |
| `src/lib/activity-core.test.ts`（新） | 分组/排序/同日 tie-break/空数组单测 |
| `src/lib/activity.ts`（新） | `getActivityGroups()`：`getCollection('activity')` → 过滤 draft → core 分组 |
| `src/pages/activity.astro`（新） | `/activity/` 页面，`BaseLayout layout="plain"`；标题/说明/meta/年→月时间线/空态；SSR 无 JS；scoped 样式 |
| `src/components/Footer.astro` | `.footer-links` 在「标签」后加 `<a href="/activity/">网站动态</a>`（顶部导航不动） |
| `src/lib/article-share.ts`（新，纯函数/常量） | `buildArticleUrl(site, postId)` 与分享文案常量（见 §3.3），供组件与测试共用 |
| `src/lib/article-share.test.ts`（新） | URL 拼接 + 三态文案映射单测 |
| `src/components/ArticleEnd.astro`（新） | 文章底部分享行 + 版权声明（含小段客户端脚本，见 §3.3）；scoped 样式全走令牌 |
| `src/pages/blog/[...slug].astro` | import 并渲染 `<ArticleEnd post={post} />` **紧跟 `</div>`（`.prose`）之后、`<Comments />` 之前**；其余顺序（Comments → related → post-nav）不动 |

不改：`src/consts.ts`、`src/styles/tokens.css`（**不新增令牌**）、`astro.config.mjs`、顶部 `Header/NAV_LINKS`、评论/RSS/归档/搜索/侧栏、`package.json`/锁文件（**零新依赖**）。README 的路由表可由文档工程师后续补 `/activity/`（不作为验收阻断项）。

## 3 · 契约

### 3.1 首页「站点一览」数据口径（架构师拍板）

全部为**构建期**计算，`now` = 构建渲染该页时的 `new Date()`（纯函数把 `now` 作参数注入以便单测）。输入 = `getPublishedPosts()`（`src/lib/posts.ts:21-23`，已剔除 `draft`、按日期倒序）——与归档/列表/文章总数同源。

| 指标 | 定义 |
|---|---|
| 已发布文章 | `posts.length`（与 `/archive`、`/blog` 可见篇数一致） |
| 累计字数 | Σ `countChars(stripMarkdown(post.body ?? ''))`；`countChars` = **去掉所有空白后的字符数**（中文、英文、数字、标点、行内链接文字各算 1）。复用 `src/lib/markdown.ts` 的 `stripMarkdown`（它已剥 frontmatter、围栏代码块、行内代码、图片、链接 URL 等）。**不追求精确字数**，`约` 字已声明；现有 6 篇实测合计 7265 字符（渲染显示「约 7265 字」）。 |
| 最近更新 | 每篇取 **有效日期 = `updatedDate ?? pubDate`**（UTC 日历日）；取所有已发布文章的最大值。无文章 → `null`（显示「暂无更新」）。显示：与构建年同为 UTC 年 → `M 月 D 日`（如 `8 月 14 日`）；跨年 → `YYYY 年 M 月 D 日`。`<time datetime="YYYY-MM-DD">`（UTC）。 |
| 近 30 天更新 | 以 `now` 的 **UTC 日历日零点**为基准 `todayUTC`，每篇 `days = (todayUTC − utcMidnight(effectiveDate)) / 86_400_000`；计入 `0 ≤ days < 30`（含今天，共 30 个日历日；未来日期不计）。纯函数按此算。 |

> **当前基准值（6 篇已发布文章、无 `updatedDate`，`now` 在 2026-12-18）：文章数 `6 篇` · 累计字数 `约 7265 字` · 近 30 天更新 `0 篇` · 最近更新 `8 月 14 日`（`<time datetime="2026-08-14">`）。**
> 注意：`最近更新` 只看**文章**的 `updatedDate ?? pubDate` 最大值（`2026-08-14`），与 `/activity/` 页的「最近更新 2026-12-18」（动态条目最新日期）是两套数据，不要混；`近 30 天更新` 当前为 0，不要写成 3 或 6。

- **字数展示 `formatWordCount(total)`**（与原型 `strong`/`pre`/`unit` 三段对应）：
  - `total === 0` → `{ pre: '', num: '0', unit: '字' }`（零数据文案「0 字」，不带“约”）；
  - `1 ≤ total < 10_000` → `{ pre: '约', num: String(total), unit: '字' }`（如「约 7265 字」）；
  - `10_000 ≤ total < 100_000_000` → `{ pre: '约', num: (total / 10_000).toFixed(1), unit: '万字' }`（如「约 1.8 万字」；恰为整万也保留 1 位小数 `1.0`，宽度稳定）；
  - `total ≥ 100_000_000` → `{ pre: '约', num: (total / 100_000_000).toFixed(1), unit: '亿字' }`（极大值 1.2 亿字）。
- **DOM/ARIA**：`<section class="site-stats" aria-labelledby="site-stats-title">`；`<h2 class="site-stats-title" id="site-stats-title">站点一览</h2>`；`<dl class="stats-grid">` 四个 `<div class="stat"><dt>…</dt><dd>…</dd></div>`：`已发布文章`（`<strong>{n}</strong><span class="unit">篇</span>`）、`累计字数`（`pre/strong/unit`）、`近 30 天更新`（`strong+篇`）、`最近更新`（`<time>` 或 `<span class="stat-muted">暂无更新</span>`）。零数据：`0 篇` / `0 字` / `0 篇` / `暂无更新`。
- **布局**：`SiteStats.astro` scoped 样式照原型 `.site-stats`（`max-width: var(--maxw-prose); margin: 0 auto 28px; padding:16px 18px 18px; background:var(--card); border:1px solid var(--border); border-radius:var(--radius-card); box-shadow:var(--shadow)`）、`.stats-grid` 四列 `repeat(4,minmax(0,1fr)); gap:10px`；`@media (max-width: 640px)` 改 **2×2**（`repeat(2,minmax(0,1fr))`），卡片 padding 收紧（原型 14px 级），文字 `overflow-wrap:anywhere`、`min-width:0`。全部走现有令牌；无新令牌、无裸色值。
- **位置**：`index.astro` 中 Hero → `<UptimeBar />` → `<SiteStats />` → 「最新文章」标题/列表 → 查看全部按钮。与 `.uptime` 不重叠（流式块，自然上下排列）。

### 3.2 路由（架构师拍板）

- **`/activity/`**（选它，不选 `/site-activity/`）：更短、与原型/页脚锚点一致、当前 `src/pages/` 无冲突；沿用全站尾斜杠写法（`/blog/`、`/tags/`）。
- 页面 `src/pages/activity.astro`：`<BaseLayout title="网站动态" description="记录本站的上线、调整与内容里程碑" layout="plain">`；`<h1 class="page-title">网站动态</h1>` + 导语「记录本站的上线、调整与内容里程碑。按时间倒序，持续更新。」+ meta 行 `<p class="activity-meta" data-activity-meta>`：有数据 `共 N 条 · 最近更新 YYYY-MM-DD`，空数据 `共 0 条`；之后是分组时间线或空态卡。
- 入口：**仅页脚** `.footer-links`（`Footer.astro`）在「标签」后追加 `<a href="/activity/">网站动态</a>`；`Header.astro` / `NAV_LINKS` / 下拉不动。页脚链接 ≤640 已由既有 `.footer-links a` 触控 40×40 规则覆盖，第四个链接在 375 下 4×40＋3×16=208px 放得下、自动换行不溢出。
- 顶部导航、侧栏 widget 不加「网站动态」入口。
- 新页面自动被 `@astrojs/sitemap` 收录（`/activity/`）；`/search.json`（只索引文章）、`/rss.xml` 不变。

### 3.3 文章底部分享 + 版权声明（契约）

**落位**：`src/pages/blog/[...slug].astro` 中 `<div class="prose"><Content /></div>` 之后、`<Comments />` 之前渲染 `<ArticleEnd post={post} />`。DOM 顺序：`.prose` → `<section class="article-end" aria-label="分享与版权">` → `Comments` → related → post-nav。

**URL**：`buildArticleUrl(siteOrigin, postId)` = `new URL(`/blog/${postId}/`, Astro.site).toString()`（带尾斜杠，与 canonical `BaseLayout.astro:28` 同源）；当前示例 `https://blog.zhgyx.dpdns.org/blog/hello-world/`。文章页从 `Astro.site` 取值传入组件（组件内 `new URL(...)`），再以 `data-share-url={shareUrl}` 写到 `<section class="article-end">` 上供脚本读取。

**DOM（照原型，去 mock 注记）**：
```html
<section class="article-end" id="article-end" data-share-state="idle" data-share-url={shareUrl} aria-label="分享与版权">
  <div class="share-row">
    <div class="share-main">
      <p class="share-label">分享本文</p>
      <button class="share-btn" id="copy-link" type="button" aria-label="复制本文链接">
        <svg class="ico ico-copy" aria-hidden="true">…</svg>
        <svg class="ico ico-check" aria-hidden="true">…</svg>
        <span id="copy-label">复制链接</span>
      </button>
      <p class="share-status" id="share-status" role="status" aria-live="polite">把链接发给朋友</p>
    </div>
    <div class="share-fallback" id="share-fallback" hidden>
      <label for="share-url">复制失败，请手动复制下面的链接</label>
      <input id="share-url" type="text" readonly value={shareUrl} aria-label="本文链接（可手动复制）" />
    </div>
  </div>
  <div class="copyright" id="copyright">
    <p class="cp-title">版权声明</p>
    <p class="cp-text">本文由 <strong>{AUTHOR}</strong> 原创，发布于 <time datetime={YYYY-MM-DD}>{YYYY 年 M 月 D 日}</time>，首发于「{SITE_TITLE}」。{转载约定句}</p>
    <p class="cp-link"><span>原文链接：</span><a href={shareUrl} target="_blank" rel="noopener">{shareUrl}</a></p>
  </div>
</section>
```
- 作者 = `AUTHOR`（昊）、站点名 = `SITE_TITLE`（昊的博客）、日期 = 文章 `pubDate` 的 UTC 年月日（与文章页 `FormattedDate` 同一天；文案固定格式 `YYYY 年 M 月 D 日`）。**转载约定句 + 「原创」适用范围待负责人确认**（§3.5 给默认草案；确认前不得上线）。
- 文案常量进 `src/lib/article-share.ts`：`SHARE_TEXT = { idle:{label:'复制链接', status:'把链接发给朋友'}, success:{label:'已复制', status:'链接已复制，可以去分享了'}, error:{label:'复制链接', status:'复制失败，请手动复制下方链接'} }`（去掉了原型里的「（示意）」「原型模拟」字样）。组件/脚本与测试都引用它。

**剪贴板真实分支（架构师拍板；零第三方 SDK/脚本/请求）**：按钮点击（`click`）执行 async handler：
1. **成功**：环境满足 `navigator.clipboard && typeof navigator.clipboard.writeText === 'function'`，`await navigator.clipboard.writeText(shareUrl)` 不抛错 →
   - `section.dataset.shareState = 'success'`；`#copy-label` = `已复制`；`.ico-copy` 隐藏、`.ico-check` 显示；按钮视觉 `--brand` 实底 + `--brand-ink` 字；`#share-status` = `链接已复制，可以去分享了`（颜色 `--link`）；`#share-fallback` 保持 `hidden`；
   - 启动 **2600ms** 定时器回到 `idle`（label/status/图标/样式复位）；连续点击先清旧定时器再重计时。
2. **失败 / 不可用**（`navigator.clipboard` 缺失、或 `writeText` 同步抛错、或 Promise reject——如权限拒绝/非安全上下文/非聚焦文档）→ 捕获全部异常，绝不向外抛：
   - `section.dataset.shareState = 'error'`；按钮 label 仍 `复制链接`（图标不变）；`#share-status` = `复制失败，请手动复制下方链接`（`--text` 加粗 500）；
   - 移除 `#share-fallback` 的 `hidden`（**CSS 必须 `.share-fallback[hidden]{display:none}`**，防 `display:flex` 盖掉原生 hidden）；`#share-url` 已是 `readonly` 且 `value = shareUrl`；`setTimeout(0)` 后 `input.focus(); input.select();`（聚焦即全选，`input` 的 `focus` 监听也 `select()`，便于手动 Ctrl/⌘+C）；
   - 不启动自动复位；清掉可能存在的 success 定时器。再次点击可重试（成功则切回 success 并隐藏 fallback）。
3. **idle（初始）**：`data-share-state="idle"`、label/status 如常量、fallback hidden、copy 图标显示、check 隐藏。
- 按钮为原生 `<button type="button">`，Tab 可达，`:focus-visible` 走全局 2px `--link` 焦点环；Enter/Space 触发 click；`aria-label="复制本文链接"`；状态用 `role="status" aria-live="polite"` 播报。**不加载任何第三方脚本/网络请求**（无分享 SDK、无图标 CDN；图标内联 SVG）。
- 样式：`ArticleEnd.astro` scoped `<style>` 照原型 `.article-end/.share-*/.copyright/.cp-*`，全部走现有令牌（`--brand-soft/--brand/--brand-ink/--link/--text/--text-soft/--bg-soft/--border/--card/--radius/--radius-sm/--radius-card/--radius-pill/--radius-xs/--dur-fast/--ease/--shadow` 等）；`.copyright` 浅底卡（`--bg-soft` + `--border` + `--radius-card`，padding 14px 16px）；`.cp-link` `overflow-wrap:anywhere; word-break:break-all`；375 不溢出；不遮评论区/上下篇（流式块）。
- 脚本：写在 `ArticleEnd.astro` 的打包 `<script>`（可读 `data-share-url` 与 `SHARE_TEXT` import；避免 `is:inline` 无法 import 模块）；只在文章页加载，无全局副作用；不得改动全局 `document` 事件或已有点赞/搜索等逻辑。DOM 查询都限定在 `#article-end` 内。

### 3.4 网站动态内容形态（架构师拍板：新内容集合 `activity`）

- `src/content.config.ts`：
  ```ts
  const activity = defineCollection({
    loader: glob({ base: './src/content/activity', pattern: '**/*.{md,mdx}' }),
    schema: z.object({
      date: z.coerce.date(),          // 必填，UTC 日历日（YYYY-MM-DD）
      title: z.string(),              // 必填，一句话标题
      description: z.string().optional(), // 可选，一句说明
      draft: z.boolean().default(false),
    }),
  });
  export const collections = { blog, activity };
  ```
- **新增一条动态 = 在 `src/content/activity/` 加一个 `.md` 文件**（建议文件名 `YYYY-MM-DD-slug.md`，如 `2026-12-18-activity-page.md`；正文字节不参与渲染，可留空 —— 页面只读 frontmatter；`draft: true` 不展示）。`src/content/activity/` 目录必须存在（可空）；空时页面走空态。
- 纯函数 `src/lib/activity-core.ts`：
  - `type ActivityEntry = { id: string; date: Date; title: string; description?: string }`
  - `filterPublishedActivities(entries)`（去 draft；wrapper 也可先过滤）
  - `sortActivities(entries)`：按 `date` **UTC 日**倒序；**同一日期按 `id` 升序**（确定性 tie-break，兼容同一天多条）；不改入参。
  - `groupActivities(entries)` → `Array<{ year: number; months: Array<{ month: number; entries: ActivityEntry[] }> }>`：年倒序、月倒序、月内已按上面排序；空数组返回 `[]`。年/月一律取 **UTC**（`getUTCFullYear/getUTCMonth`）。
  - `formatActivityDay(date)`：`M 月 D 日`（如 `12 月 18 日`）；`activityDateISO(date)`：`YYYY-MM-DD` 供 `<time datetime>` 与 meta 最近日期（UTC）。
- 页面 `src/pages/activity.astro`（`layout="plain"`；SSR 纯静态无 JS）：
  - `<h1 class="page-title">网站动态</h1>` + `<p class="page-lead">记录本站的上线、调整与内容里程碑。按时间倒序，持续更新。</p>` + meta（如上）；
  - 有数据：按 `groupActivities` 渲染 `<div class="act-group"><h2 class="act-year">{year}</h2>` → `<section class="act-month-block" aria-label="{year} 年 {month} 月"><h3 class="act-month">{month} 月</h3><ol class="act-list">` → `<li class="act-item"><div class="act-head"><time class="act-date" datetime="{YYYY-MM-DD}">{M 月 D 日}</time><h4 class="act-title">{title}</h4></div>{description && <p class="act-desc">{description}</p>}</li>`；
  - 空数据：`<div class="activity-empty"><p><strong>还没有网站动态</strong><span>站点上线、功能更新与内容里程碑都会记在这里。</span></p></div>`（无时间线）；
  - 样式照原型 `.page-title/.page-lead/.activity-meta/.act-group/.act-year/.act-month-block/.act-month/.act-list/.act-item/.act-head/.act-date/.act-title/.act-desc/.activity-empty`；全部走现有令牌（`--font-mono/--text-soft/--border/--brand/--bg-soft/--radius-card/--radius-xs` 等）；375 下 `act-date` 与标题可换行不溢出。**无 JS**，文案/条目都在构建产物 HTML 里（禁 JS 可见）。
- 初始 6 条（提案，**待负责人确认**，确认后落文件；文件名示例）：
  | 日期 | 标题 | 说明 | 建议文件名 |
  |---|---|---|---|
  | 2026-12-18 | 「网站动态」页上线 | 记录本站的功能上线、调整与内容里程碑；以后每次变化都在这里留一条。 | `2026-12-18-activity-page.md` |
  | 2026-12-17 | 全站体验打磨 | 运行时间胶囊收紧、友链与页脚触控目标提到 40px、搜索面板移动端不再显示 Esc。 | `2026-12-17-polish.md` |
  | 2026-12-16 | 桌宠控制区重新设计 | 鼠标悬浮在桌宠上时，操作改在右侧展开；收起后左下角保留常驻恢复入口。 | `2026-12-16-pet-controls.md` |
  | 2026-12-16 | 站内搜索与暗色首页优化 | 修复搜索结果样式；暗色主题下首页 Hero 底图压暗，和深色页面更连贯。 | `2026-12-16-search-dark-hero.md` |
  | 2026-11-30 | 新增「系列」连续阅读 | 文章可以归入系列，按写作顺序连续阅读。 | `2026-11-30-series.md` |
  | 2026-08-09 | 博客上线 | 站点第一次部署，开始记录编程、技术与思考。 | `2026-08-09-launch.md` |

### 3.5 待负责人确认的内容（上线前 gate）

1. **初始动态 6 条**（上表日期/标题/说明；是否增删/改措辞；是否加入 12-18 本期上线条目）。
2. **版权声明固定文案**（默认草案，照原型）：
   - 「本文由 **昊** 原创，发布于 {YYYY 年 M 月 D 日}，首发于「昊的博客」。欢迎非商业转载，请注明作者与原文链接；未经授权请勿用于商业用途。」
   - **待确认两点**：①「原创」是否适用于所有文章（若以后会转非原创稿，是否改成「作者」/按文章字段控制）；②转载约定是否按此措辞（不引 CC 协议链接，纯文字）。确认前不得上线带该文案的构建；文案就绪后改 `src/lib/article-share.ts` / 组件常量即可。
3. （非内容）`/activity/` 路由、统计口径、剪贴板分支、`activity` 集合形态由本页架构师拍板，无需负责人确认。

## 4 · 变更

**无破坏性变更**：不改路由/既有页面 URL、`consts.ts` 字段、`COMMENTS`、`localStorage`、构建配置、依赖；`/activity/` 为新增页（构建页数 33 → 34）；首页/文章页仅在既有流式中插入新块（Hero/UptimeBar/列表/评论/上下篇行为不变）。新增内容集合 `activity` 不影响 `blog` 集合。

## 5 · 验收 checklist

**门禁与改动面**
- [ ] `npm test` 全过（原 198 + 新增 `site-stats.test.ts` / `activity-core.test.ts` / `article-share.test.ts` 用例；原有用例不改）。
- [ ] `npm run build` 通过（34 页，含 `/activity/`）；`npm run check` 0 errors。
- [ ] 改动面 = §2 清单（+ 可选 README 路由由文档工程师补）；`src/consts.ts` / `tokens.css` / `astro.config.mjs` / `package.json` / 锁文件无 diff。
- [ ] HC-1：改动组件/页面/样式无裸色值；`tokens-usage.test.ts` 既有守卫仍绿（新 CSS 里 transition 走 `var(--dur*)`、圆角走 `var(--radius*)`，不出现裸时长/裸 px 圆角）；不新增令牌。

**REQ-002 验收 12 条（逐条）**
- [ ] 1. 首页 `.site-stats` 可见：「站点一览」+ 四项 `dt` = 已发布文章 / 累计字数 / 近 30 天更新 / 最近更新，且与 `.uptime` 同屏可见、矩形不相交（`siteStats.top >= uptime.bottom`）；当前基准数值 `6 篇` / `约 7265 字` / `0 篇` / `8 月 14 日`（`datetime="2026-08-14"`）。
- [ ] 2. 文章总数 = `getPublishedPosts().length` = `/archive` 总篇数 = `/blog` 列表篇数（当前 6）；累计字数 = `Σ countChars(stripMarkdown(body))`（当前 7265 → 显示「约 7265 字」）；**单测**覆盖「多喂一篇已发布文章 → articleCount +1、totalChars 增加」；临时在 `src/content/blog/` 加一篇带正文的 md 重新 build，首页文章数/字数增加（其余页同步），删掉还原。
- [ ] 3. 零数据与极大值：`computeSiteStats([], now)` → 0 篇 / `formatWordCount(0) = {pre:'',num:'0',unit:'字'}` / 0 篇 / `暂无更新`；`formatWordCount(120000000) = {pre:'约',num:'1.2',unit:'亿字'}`、极大 articleCount 文本不溢出；桌面与 375 无横向滚动、不出现 `NaN`/`undefined`/空白数字。
- [ ] 4. `/activity/` 存在：年 → 月两级分组（`h2.act-year` 年倒序、`h3.act-month` 月倒序）、条目时间倒序，每条 `<time datetime="YYYY-MM-DD">` + 标题（+ 说明）；与纯函数 `groupActivities` 输出一致；同日多条按 `id` 升序稳定。
- [ ] 5. 入口：`/`、`/blog/hello-world/` 等任意页页脚 `.footer-links` 含 `<a href="/activity/">网站动态</a>`（在「标签」之后），点击到达 `/activity/`；**顶部导航 `NAV_LINKS` 未变**（链接数量/顺序/下拉与修前一致）；375 页脚 4 链接不溢出。
- [ ] 6. `/activity/` 初始条目在首屏/首组可见，刷新后一致；**禁用 JavaScript** 后文字仍完整可见（构建产物 `dist/activity/index.html` 直接含全部条目文本与分组标题）。
- [ ] 7. 新增动态只补内容：临时放一个 `src/content/activity/2026-12-19-test-entry.md`（`date/title/description`）→ `npm run build` 后 `/activity/` 的 2026 年 12 月组首位出现该条、meta「共 N+1 条 · 最近更新 2026-12-19」；不改任何 `.astro`/样式；删掉还原。`draft: true` 条目不展示。
- [ ] 8. 任一文章页 `.article-end .copyright` 含：作者「昊」、「发布日期」（与 `pubDate` UTC 一致，文案 `YYYY 年 M 月 D 日`）、可点击的完整原文链接 `<a href="{site}/blog/{id}/" ...>`（href 与 canonical 一致）、转载约定文案；DOM 位置在 `.prose` 之后、`Comments`/`#comments` 之前。
- [ ] 9. 分享成功分支（本机 https/localhost）：点击 `#copy-link` 后剪贴板实际写入 `https://blog.zhgyx.dpdns.org/blog/<id>/`（Playwright 读取剪贴板或监听 `navigator.clipboard.writeText` 入参一致）；`data-share-state="success"`、`#copy-label` = `已复制`、`.ico-check` 显示/`.ico-copy` 隐藏、按钮实底 `--brand`+`--brand-ink` 字、`#share-status` = `链接已复制，可以去分享了`、fallback hidden；约 2600ms 后回到 idle（label `复制链接`、status `把链接发给朋友`）；连点两次以最后一次重新计时。
- [ ] 10. 分享失败分支：临时让 `navigator.clipboard` 缺失（`delete`/置 undefined）或 `writeText` reject（如 `Object.defineProperty` mock `Promise.reject(new DOMException('denied','NotAllowedError'))`）→ 点击后无未捕获异常/pageerror；`data-share-state="error"`、label 仍 `复制链接`、`#share-status` = `复制失败，请手动复制下方链接`、`#share-fallback` 可见（computed display 非 none）、`#share-url` `readOnly === true` 且 `value === shareUrl`、`document.activeElement === #share-url` 且 selection 为全选（`selectionStart=0, selectionEnd=value.length`）；手动 Ctrl+C 可复制；之后恢复正常/再点成功 → 回到 success 且 fallback 隐藏。
- [ ] 11. 键盘与无第三方：Tab 可聚焦 `#copy-link`（`:focus-visible` 2px `--link` 轮廓可见）、按钮有可读名称（`aria-label="复制本文链接"` + 文本）、Enter/Space 触发复制并产生反馈；状态行 `role="status" aria-live="polite"`；网络面板无新增第三方分享脚本/请求（仅本站资源+既有评论/统计）；源码 grep 无分享 SDK/cdn 引入。
- [ ] 12. 375×812 与 1280×900 亮/暗：`.article-end` 不溢出视口（`scrollWidth <= innerWidth`）、原文链接长 URL 换行（`overflow-wrap:anywhere`）、按钮/输入框不撑破；`Comments` 与 `.post-nav`（上一篇/下一篇）位置在分享版权之后且不被遮挡、顺序不变。

**单元测试与边界**
- [ ] `site-stats.test.ts`：`countChars`（空白/中文/英文/代码围栏经 stripMarkdown 后）、`formatWordCount`（0、1、9999、10000→1.0 万、18000→1.8 万、1.2 亿）、`formatLatestDate`（同年/跨年/null）、`computeSiteStats`（空数组、updatedDate 优先、30 天窗口边界：days 0/29 计入、30 不计、未来不计、最大日期取 updatedDate）。
- [ ] `activity-core.test.ts`：空数组、跨年跨月倒序、同日 id 升序、draft 过滤、`formatActivityDay`/`formatActivityDateISO` UTC 边界（UTC 23:00 不跨日）。
- [ ] `article-share.test.ts`：`buildArticleUrl`（带尾斜杠、与 canonical 一致）、三态文案常量完整（idle/success/error label+status 与上文字符串逐字一致）。
- [ ] 构建产物：`dist/activity/index.html` 含 6 条初始动态与 `act-year`/`act-month`；`dist/blog/hello-world/index.html` 含 `article-end`、`share-status`、`版权声明`、`data-share-url="https://blog.zhgyx.dpdns.org/blog/hello-world/"`；`dist/index.html` 含 `站点一览`；`dist/sitemap-0.xml` 含 `/activity/`；`/search.json`、`/rss.xml` 内容未被改动。
- [ ] 回归：首页 Hero/UptimeBar/最新文章/侧栏、文章页 TOC/评论/相关/上下篇、页脚既有链接、搜索、桌宠面板、主题切换与既有 198 测试全部无回归。

## 6 · 回滚方案

- 纯新增 + 插入式改动，单提交可整体 `git revert <该 PR merge>`：删除新增 5 个源文件/测试、还原 `content.config.ts` / `index.astro` / `Footer.astro` / `[...slug].astro` / `posts.ts`。
- 无数据迁移、无不可逆项；`activity` 内容文件（初始 6 条）随 PR 一起回退即消失，不影响 `blog` 集合与既有文章。无外部服务/凭证/配置项。

## 7 · 实现方案

- **技术选型**：沿用 Astro 5 静态构建 + 纯 TS 数据层 + scoped CSS，无新依赖、无新令牌、无第三方脚本。
  - 首页统计在 `src/lib/site-stats.ts`（纯）+ `posts.ts` 的 `getSiteStats(now?)` 包装，`SiteStats.astro` 仅消费；`<dl>` 语义与 `<time datetime>`，SSR 无 JS。
  - 动态页 `activity` 集合（glob loader）+ `activity-core.ts` 纯分组；`activity.astro` 仅渲染；**新增动态只写 `src/content/activity/*.md`**，构建期静态输出（无 JS / 无异步加载态）。
  - 分享/版权：新增 `ArticleEnd.astro`（props `{ post: Post }`，内部 `Astro.site` 构造 URL），`article-share.ts` 放常量 + URL 函数；打包 `<script>` 里只读 `#article-end` 的 `data-share-url` 与常量，优先 `navigator.clipboard.writeText`，任何异常走手动兜底；不引依赖。
- **状态机**：`idle → success (2.6s → idle) | error (无自动复位；再点可 retry)`；`data-share-state` 在 section 上驱动样式与图标切换；`#share-fallback[hidden]{display:none}` 防 flex 覆盖。
- **可访问性**：`.site-stats` `aria-labelledby` + `dl/dt/dd`；动态页 `<time datetime>` + `<section aria-label>`；分享按钮 `aria-label` + 文本、状态 `role=status aria-live=polite`、全局 `:focus-visible`、失败自动聚焦并全选只读输入框；版权链接 `target="_blank" rel="noopener"`。
- **响应式**：`SiteStats` ≤640 四格 → 2×2；`/activity/` 日期/标题 `flex-wrap`；`ArticleEnd` `.share-main` `flex-wrap` + 长链接 `overflow-wrap:anywhere`；全部不产生横向滚动。
- **风险**：
  - 剪贴板 API 仅在安全上下文/有权限/文档聚焦时可用（`http://localhost` 开发与 https 线上满足；非安全环境/被拒时走 error 兜底，必须测到）。
  - 字数口径基于 `stripMarkdown`（剥代码块/行内代码/图片/链接 URL），改 `stripMarkdown` 会联动搜索索引与字数——本单不改它；口径已在 §3.1 固定，单测锁住。
  - 初始动态/版权文案负责人未确认前不得上线；文案改动集中在 `article-share.ts` 与 `src/content/activity/`。
  - 新 CSS 受既有 `tokens-usage.test.ts` 守卫约束（transition 无裸时长、border-radius 无裸 px、无裸色值）；实现时直接走 `var(--dur-fast)/var(--radius-pill)` 等。
  - 构建页数 33→34；`/activity/` 进 sitemap；如未来加动态多，纯静态列表仍零 JS 可承载。
- **分工**：前端工程师编码 + 新增 3 个测试文件；测试工程师按 §5 出测试计划并验证（含真实剪贴板与失败分支、临时文件构建验证）；设计师确认首页卡/动态页/文章底部亮暗与 375 截图；文档工程师收尾 README 路由（可选）；负责人确认 §3.5 内容文案。

## 8 · 生成物与校验

- 生成物：`src/content.config.ts`、`src/content/activity/*.md`（初始 6 条待确认文案）、`src/lib/{site-stats,activity-core,activity,article-share}.ts` + 3 个 `*.test.ts`、`src/components/{SiteStats,ArticleEnd}.astro`、`src/pages/activity.astro`、`index.astro`/`Footer.astro`/`[...slug].astro`/`posts.ts` 小改。
- 校验命令：`npm test`（新增单测 + 原 198 全过）、`npm run build`（34 页）、`npm run check`（0 errors）、`npm run dev` 走 §5 页面项（1280×900 / 375×812，亮/暗）；合入后线上 https://blog.zhgyx.dpdns.org/ 复核 `/`、`/activity/`、任一文章页。
- 需要新增测试：`src/lib/site-stats.test.ts`、`src/lib/activity-core.test.ts`、`src/lib/article-share.test.ts`（含自检/边界）；无需改既有测试。
