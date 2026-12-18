---
id: TEST-REQ-002
title: REQ-002 丰富站点体验（一期）· 站点数据一览 / 网站动态页 / 文章分享与版权声明 · 测试计划
status: passed
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
各仓 commit: my-blog@1555bb4（分支 req/REQ-002-site-richness；代码/文案 9953210；1555bb4 为 status 退回 draft 的 docs commit）
来源引用:
  - docs/requirements/REQ-002-site-richness.md
  - docs/specs/SPEC-2-site-richness.md
  - docs/design/REQ-002-site-richness/prototype.html
---

# TEST-REQ-002 · REQ-002 测试计划

## 范围

REQ-002 的 12 条验收标准 + SPEC-2 §5 的验收 checklist（数据口径、路由 `/activity/`、`activity` 内容集合、分享三态状态机与真实剪贴板/失败兜底、可访问性、构建产物与守卫）。判据以 SPEC-2 §3 契约与 §5 checklist 为准；视觉以原型 `prototype.html` 与设计师确认口径为准（四格卡、仅页脚入口「网站动态」、分享版权在正文后评论前）。

不测（超范围）：候选清单里明确不做的项（首页主栏精选、说说、友链朋友圈、相册、打赏、周刊、导航页、访问量）；`src/consts.ts` / `tokens.css` / `astro.config.mjs` / `package.json` / 锁文件的变更（本单不应有 diff）；README 路由表（文档工程师可选，不作为阻断）。

## 修前基线（master cc4ab13 · 当前线上）

- 门禁基线（worktree `E:/github/my-blog-wt/REQ-002` @ `382bff1`，基于 master `cc4ab13`；`npm ci` 成功）：`npm test` **14 文件 / 198 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- 线上现状（生产 `https://blog.zhgyx.dpdns.org/`，2026-12-18 实测）：
  - 首页仅有「本站已运行」`.uptime` 计时条，无 `.site-stats` 站点一览；页脚无「网站动态」入口；顶部导航为既有 `NAV_LINKS`（含下拉，修前后需一致）。
  - 文章页正文底部无 `.article-end` / 分享区 / 版权声明，评论区与上一篇下一篇紧接正文。
  - 已发布文章 **6 篇**（deploy-on-cloudflare / gvm-go-version-manager / hello-world / how-to-write-posts / pocket-tools / tmux-guide；最新日期 2026-08-14）；SPEC-2 口径累计字数 **7265** 字（`约 7265 字`）。
  - 路由无 `/activity/`；`/search.json`、`/rss.xml` 现有内容需保持未变。
  - 验收第 2 条对照基准：文章总数 6 = `/archive` 可见篇数 = `/blog` 列表篇数。

## 用例

前置说明：本项目无独立验证环境；本机项在分支 worktree 用 `npm run dev` + 真 Chrome（Playwright）实测并截图留证；构建类用例允许临时新增内容文件后再删除还原（临时文件不入库）；「线上复核」项前置为合入 master 后 Cloudflare Pages 自动部署完成（`环境:合入 master 后生产自动部署`）。
**向 DevOps 的环境需求：0 条**（本机验证 + 合入后自动部署，无需备环境/账号）。
**向负责人预告的真人项：0 条**（无登录/扫码/人工判断项；SPEC-2 §3.5 的初始动态 6 条与版权文案已于 2026-12-18 由负责人定稿（网站动态方案 A / 版权声明方案 B），按定稿文案验收；亮暗观感截图供设计师确认）。
视口：桌面 1280×900，窄屏 375×812；亮/暗两套主题。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| G-1 | 门禁与改动面（SPEC-2 §5 / HC-1） | 无 | 分支上 `npm ci` → `npm test` / `npm run build` / `npm run check`；`git diff --name-only cc4ab13..HEAD` 核改动清单；对新增/改动组件与页面扫裸色值（`#[0-9a-f]{3,6}` / `rgb(`）；核 `tokens.css` / `consts.ts` / `astro.config.mjs` / `package.json` / 锁文件无 diff；`tokens-usage.test.ts` 仍绿 | `npm test` 全过（原 198 + 新增 3 个测试文件用例）；`npm run build` **34 页**（含 `/activity/`）；`npm run check` 0 errors；改动面 = SPEC-2 §2 清单（+ docs）；HC-1 无裸色值、无新令牌；既有守卫绿 | ✅ 通过（第 1 轮）：npm test 17 文件 / 229 通过；build 34 页；check 0 errors / 0 warnings / 8 hints；HC-1 新增组件/页面 0 命中；consts/tokens/astro.config/package/锁 0 diff |
| S-1 | `site-stats.test.ts` 单测与边界 | 无 | 跑 `npx vitest run src/lib/site-stats.test.ts`；核对覆盖：`countChars`（空白/中文/英文/代码围栏经 `stripMarkdown`）、`formatWordCount`（0、1、9999、10000→1.0 万、18000→1.8 万、1.2 亿）、`formatLatestDate`（同年/跨年/null）、`computeSiteStats`（空数组、`updatedDate` 优先、30 天窗口 days 0/29 计入、30 不计、未来不计、最大日期取 `updatedDate`） | 文件内全部用例通过；边界与 SPEC-2 §3.1 契约逐条一致（0→`{pre:'',num:'0',unit:'字'}`；10000→`约 1.0 万字`；120000000→`约 1.2 亿字`）；原有 198 测试仍全过 | ✅ 通过（第 1 轮）：`site-stats.test.ts` 14 tests passed |
| S-2 | `activity-core.test.ts` 单测与边界 | 无 | 跑 `npx vitest run src/lib/activity-core.test.ts`；核对：空数组、跨年跨月倒序、同日按 `id` 升序稳定、draft 过滤、`formatActivityDay` / `activityDateISO` UTC 边界（UTC 23:00 不跨日）、`groupActivities` 年倒序月倒序、排序不改入参 | 全部通过；`groupActivities([])` 返回 `[]`；UTC 口径与 SPEC-2 §3.4 一致；同日多条顺序确定 | ✅ 通过（第 1 轮）：`activity-core.test.ts` 10 tests passed |
| S-3 | `article-share.test.ts` 单测 | 无 | 跑 `npx vitest run src/lib/article-share.test.ts`；核对 `buildArticleUrl`（带尾斜杠、与 canonical 同源）与三态文案常量 idle/success/error 的 label+status 逐字一致 | 全部通过；URL 为 `https://blog.zhgyx.dpdns.org/blog/<id>/`；文案逐字等于 `复制链接`/`把链接发给朋友`、`已复制`/`链接已复制，可以去分享了`、`复制链接`/`复制失败，请手动复制下方链接` | ✅ 通过（第 1 轮）：`article-share.test.ts` 7 tests passed |
| B-1 | 构建产物静态断言（无 JS / sitemap / 既有 RSS 与搜索不变） | 已 build | 检查 `dist/activity/index.html` 含 6 条初始动态与 `act-year`/`act-month` 及全部条目文本；`dist/blog/hello-world/index.html` 含 `article-end`、`share-status`、`版权声明`、`data-share-url="https://blog.zhgyx.dpdns.org/blog/hello-world/"`；`dist/index.html` 含 `站点一览`；`dist/sitemap-0.xml` 含 `/activity/`；对比 `/search.json`、`/rss.xml` 与修前（仍为 6 篇、字段不变） | 全部断言命中；`dist/activity/index.html` 无条目依赖 JS 才出现；`/activity/` 在 sitemap；`/search.json` 与 `/rss.xml` 无回归 | ✅ 通过（第 1 轮）：dist/activity 6 条 + act-year/act-month；hello-world 含 article-end/data-share-url/版权声明；首页含站点一览；sitemap 含 /activity/；search 6 篇、rss 6 items 且无 /activity/ |
| A-1 | REQ-1 首页「站点一览」可见且与运行时间条不遮挡 | 无 | 1280×900 亮/暗、375×812 亮打开 `/`：查 `.site-stats` 可见、标题「站点一览」、四个 `dt`（已发布文章 / 累计字数 / 近 30 天更新 / 最近更新）与 `dd` 数值；量 `.site-stats` 与 `.uptime` 矩形：`siteStats.top >= uptime.bottom`、矩形不相交；`.site-stats` 在 `.uptime` 与「最新文章」标题之间；量 1280 四列、375 2×2；截图 | 四格内容齐全可读、与 `.uptime` 上下相邻不重叠；1280 四列单行、375 两列 2×2；无横向滚动；亮/暗配色用令牌（设计师看截图确认观感） | ✅ 通过（第 1 轮）：1280 亮/暗四列、375 2×2；dds = 6篇 / 约7265字 / 0篇 / 8 月 14 日（time 2026-08-14）；`.uptime` 与 `.site-stats` 间距 24px、与「最新文章」间距 28px（375 22px）无重叠；无横向滚动 |
| A-2 | REQ-2 文章总数一致、累计字数、新增文章后自动增加 | 无 | ① 首页读 `.site-stats` 文章数与字数，与 `/archive` 可见篇数、`/blog` 列表篇数、`getPublishedPosts().length` 对比；② 在 `src/content/blog/` 临时加一篇已发布 md（含正文，pubDate 今日）→ `npm run build` → 重新打开首页/归档/动态页；③ 读值后删除临时文件并还原构建 | 修前 6 篇 = 归档 = 列表；累计字数显示「约 7265 字」；临时新增后文章数 6→7、字数增加（与纯函数 `computeSiteStats` 口径一致）、归档/列表同步 7 篇；删除还原后回到 6 篇与 7265 字；无残留临时文件 | ✅ 通过（第 1 轮）：基线 6 篇 = 归档 6 = /blog 6、约 7265 字；临时加文章 build 后首页 7 篇 / 约 7305 字 / 近 30 天 1 篇 / 12 月 18 日，归档与 /blog 均 7；删除还原 6 篇 / 7265 字 / 0 篇 / 8 月 14 日、34 页、worktree 干净 |
| A-3 | REQ-3 零数据与极大值不崩不溢出 | 无 | ① 以 S-1 单测核对 `computeSiteStats([], now)` → 0 篇 / `formatWordCount(0)` → 0 字 / 0 篇 / 暂无更新 与 `formatWordCount(120000000)` → `约 1.2 亿字`；② 真 Chrome 打开 `/` 与 375：在 DOM 临时把某格 `strong` 文案改为 `1.2`+`亿字`、文章数改为长数字，量 `.stats-grid` / `.site-stats` 是否溢出（`scrollWidth <= clientWidth`、整页 `scrollWidth <= innerWidth`）；查页面无 `NaN` / `undefined` / 空白数字；恢复 DOM | 纯函数结果与契约一致；零数据文案 `0 篇` / `0 字` / `0 篇` / `暂无更新`；极大值文本不撑破卡片、不产生横向滚动、无 `NaN`/`undefined`；375 与 1280 均可读 | ✅ 通过（第 1 轮）：S-1 纯函数边界全过；真 Chrome 改 DOM 为 120000 篇 / 1.2 亿字 / 99999：375 grid 313==313、card 341==341、doc 375==375；1280 grid 682==682、doc 1280==1280；无 NaN/undefined |
| A-4 | REQ-4 网站动态页分组、排序与 meta | 无 | 打开 `/activity/`：查 `h1.page-title` = 网站动态、导语、meta `共 6 条 · 最近更新 2026-12-18`（或实际最新条目日期）；读 `h2.act-year` → `h3.act-month` → `li.act-item` 顺序；每条查 `time.act-date[datetime]` `YYYY-MM-DD`、标题、说明（有则显示）；与纯函数 `groupActivities` 结果逐项比对 | 年倒序、月倒序、条目时间倒序；2026 年 12 月组在 11 月/8 月之前；每条日期/标题/说明齐全且 `datetime` 为 UTC ISO 日期；meta 条数与最近日期正确；与 `groupActivities` 输出一致 | ✅ 通过（第 1 轮分组/排序；第 2 轮文案定稿复测通过：6 条标题/说明逐字为定稿，旧标题 0 残留，首条 top 290/302） |
| A-5 | REQ-5 页脚入口可达、顶部导航不动、375 页脚不溢出 | 无 | 在 `/`、`/blog/hello-world/`、`/friends/`、`/activity/` 查 `.footer-links` 链接顺序与文本，确认「网站动态」在「标签」之后且 `href="/activity/"`；`/` 上点击页脚「网站动态」→ 落 `/activity/` 200；对比顶部导航（`NAV_LINKS` 渲染后的链接数/文本/顺序/下拉）与修前基线一致；375×812 量 `.footer-links` 四链接是否 ≥40×40、无溢出 | 任意页页脚可达 `/activity/`，位置在「标签」之后；顶部导航无变化；375 页脚四链接不溢出、触控高度仍 ≥40（既有规则生效） | ✅ 通过（第 1 轮）：`/`、文章页、`/friends/`、`/activity/` 页脚均为 归档 / 分类 / 标签 / 网站动态（href `/activity/`）；顶部 header 无 `/activity/` 链接（未动）；点击页脚落到 `/activity/` h1 网站动态；375 四链接 40×40 / 40×40 / 40×40 / 64×40，无溢出 |
| A-6 | REQ-6 初始条目首屏可见、刷新一致、禁 JS 可读 | 无 | 1280 与 375 打开 `/activity/`（亮/暗）：查首屏/首组可见的首条；刷新一次对比内容与顺序；Playwright `javaScriptEnabled:false` 打开 `/activity/`，读 `document.body.innerText` 与条目数；截图 | 首组初始条目可见、刷新后一致；禁用 JS 后标题、meta、分组与全部 6 条文本仍完整可见；无空白闪烁或依赖 JS 渲染的占位 | ✅ 通过（第 1 轮）：刷新前后条目文本与顺序一致；`javaScriptEnabled:false` 下 body innerText 仍含「网站动态」、meta 与全部 6 条标题（长度 506） |
| A-7 | REQ-7 新增动态只补内容、草稿不展示、还原 | 无 | ① 在 `src/content/activity/` 临时加 `2026-12-19-test-entry.md`（date/title/description）→ `npm run build` → 查 `/activity/`；② 另加一条 `draft: true` 的同日期条目 → build 查是否隐藏；③ 删除两个临时文件并重新 build 还原；核对期间未改任何 `.astro`/样式 | 新条目出现在 2026 年 12 月组首位，meta 变 `共 7 条 · 最近更新 2026-12-19`；`draft: true` 条目不展示（仍 7 条）；无需改页面结构/样式即生效；删除还原后恢复 6 条与 `最近更新 2026-12-18` | ✅ 通过（第 1 轮）：加 2026-12-19 条目 build 后 meta 共 7 条 · 最近更新 2026-12-19，首条 12 月 19 日「测试动态条目」、其后 12-18；同加 draft 条目不展示（7 条、无「草稿动态条目」）；删除两文件 build 还原 6 条 / meta 2026-12-18、34 页、git 干净；未改 .astro/样式 |
| A-8 | REQ-8 文章页版权声明内容、链接与 DOM 落位 | 无 | 打开 `/blog/<id>/`（hello-world 与另一篇；暗色一次）：查 `.article-end .copyright` 文案含作者「昊」、发布日期 `YYYY 年 M 月 D 日`、可点击 `a.cp-link` `href="https://blog.zhgyx.dpdns.org/blog/<id>/"` 且 `target=_blank rel=noopener`、转载约定句；核对日期与 `pubDate` UTC 一致、href 与 canonical 一致；查 DOM 顺序 `.prose` → `.article-end` → `#comments`/Comments → related → `.post-nav` | 作者、日期、完整原文链接（可点击、与 canonical 一致）、转载约定齐全；日期与 `pubDate` 一致；区块严格位于正文之后、评论区之前，评论区与上下篇仍在其后 | ✅ 通过（第 1 轮结构与落位；第 2 轮文案定稿复测通过：「本文由 昊 写于 …，最初发表在「昊的博客」。文中如有引用或转载的内容，会单独注明来源。想转载？欢迎注明作者「昊」和原文链接后非商业分享；商用或整站搬运请先联系我。」逐字一致，旧文案 0 残留） |
| A-9 | REQ-9 复制链接成功分支（真实剪贴板 + 反馈 + 2.6s 复位 + 连点重计时） | 无 | 1280 亮打开文章页（localhost/安全上下文，授予剪贴板读写权限）：记录初始 `data-share-state=idle`、label `复制链接`、status `把链接发给朋友`、fallback `hidden`；点击 `#copy-link`，读 `navigator.clipboard.readText()` 并查 DOM/样式/图标；等待约 2600ms 再查；再快速连点两次，等待 1800ms 后查状态、再等 1000ms 查状态 | 剪贴板实际写入 `https://blog.zhgyx.dpdns.org/blog/<id>/`；`data-share-state=success`、label `已复制`、`.ico-check` 显示/`.ico-copy` 隐藏、按钮实底 `--brand` + `--brand-ink` 字、status `链接已复制，可以去分享了`、fallback 保持 hidden；约 2600ms 回 idle（label `复制链接`、status `把链接发给朋友`）；连点以最后一次重新计时（1800ms 时仍 success、~2600ms 后回 idle） | ✅ 通过（第 1 轮）：真实剪贴板写入 `https://blog.zhgyx.dpdns.org/blog/hello-world/`；success 态 label 已复制、status 链接已复制，可以去分享了、ico-check 显示 / ico-copy 隐藏、按钮底 `rgb(56,189,248)` + 字 `rgb(11,27,43)`、fallback hidden；~2200ms 仍 success、~2850ms 回 idle；连点两次以最后一次重新计时（最后点击后 1800ms success、2800ms idle） |
| A-10 | REQ-10 复制失败分支（缺失/拒绝）与手动复制、恢复成功 | 无 | 1280 文章页：① mock `navigator.clipboard` 缺失（置 undefined）→ 点击 `#copy-link`；② mock `writeText` 返回 `Promise.reject(new DOMException('denied','NotAllowedError'))` → 点击；③ 查无 `pageerror`/未捕获异常、`data-share-state=error`、label、status、fallback 可见（computed display 非 none）、`#share-url` readonly 且 value=shareUrl、`document.activeElement === #share-url` 且 selectionStart=0/selectionEnd=value.length；④ 键盘 Ctrl+C 后读剪贴板；⑤ 恢复 clipboard 再点击 → 回 success 且 fallback 隐藏 | 无未捕获异常/页面不卡死；`data-share-state=error`、label `复制链接`、status `复制失败，请手动复制下方链接`；fallback 可见、输入框只读含完整链接且自动聚焦全选；Ctrl+C 可手动复制；再次点击成功切回 success 且 fallback 隐藏 | ✅ 通过（第 1 轮）：clipboard 缺失与 writeText reject 两分支均 error 态、label 复制链接、status 复制失败，请手动复制下方链接、fallback display:flex、输入框只读含完整链接、activeElement=#share-url、全选 0..46、无 pageerror；Ctrl+C 后真实剪贴板读到 URL；恢复 mock 成功点击 → success 且 fallback hidden |
| A-11 | REQ-11 键盘可达、焦点可见、可读名称、无第三方脚本 | 无 | 文章页用键盘 Tab 走到 `#copy-link`：查 `document.activeElement`、`aria-label="复制本文链接"`、`:focus-visible` computed outline（2px `--link`）、Enter 与 Space 各触发一次并看到反馈；查 `#share-status` `role=status` `aria-live=polite`；监听网络请求域名仅本站（+ 既有评论/统计）；源码 grep 无分享 SDK/CDN 引入 | Tab 可达 `#copy-link`，焦点环可见 `solid 2px` 走 `--link`；可读名称与 `aria-label` 正确；Enter/Space 均可触发复制反馈；状态行 `role=status aria-live=polite`；网络无新增第三方分享域请求，源码无分享 SDK/CDN；图标为内联 SVG | ✅ 通过（第 1 轮）：Tab 18 步到 #copy-link、`:focus-visible` outline `solid 2px rgb(3,105,161)`、aria-label 复制本文链接、Enter/Space 均触发 success；状态行 role=status aria-live=polite；网络请求无任何第三方分享域（仅本站 + 既有 live2d/twikoo 资源）；源码无分享 SDK/CDN |
| A-12 | REQ-12 375 与 1280 亮/暗不溢出、长链接换行、评论与上下篇不被遮挡 | 无 | 375×812 与 1280×900、亮/暗各一份文章页：量整页 `scrollWidth <= innerWidth`、`.article-end` 及其子项无溢出（`scrollWidth <= clientWidth`、长 `.cp-link` `overflow-wrap:anywhere` 生效）；查 `.article-end` 矩形与 `#comments`、`.post-nav` 不相交且顺序在正文之后；截图（亮/暗、375/1280） | 两视口两主题均无横向滚动；长 URL 换行不撑破卡片；`.share-main` 窄屏换行正常、按钮/输入框不溢出；评论区与上下篇在分享版权之后且不被遮挡、顺序不变 | ✅ 通过（第 1 轮）：1280 亮/暗（end 654px）、375 亮/暗（end 309px）均无横向滚动（docSW==innerW）；长链接 overflow-wrap:anywhere + word-break:break-all、不溢出；按钮 105×36；comments 与 post-nav 均在 article-end 之后且不相交；版权卡底色亮 rgb(246,248,251) / 暗 rgb(19,28,46) |
| R-1 | 既有功能回归冒烟 | 无 | 1280 `/`：Hero 文案/位置、`.uptime` 295×46 与秒更新、最新文章列表、侧栏头像卡/分类/标签/作者精选/随机文章；文章页 TOC、评论（Twikoo 容器存在）、相关、上下篇；页脚既有链接；搜索打开/Esc 关；桌宠 hover 面板 open/gap 10；主题切换亮/暗；375 首页无横向滚动；`/blog/`、`/series/`、`/friends/`、`/guestbook/`、`/about/` 200；既有 198 测试全过 | 既有功能与视觉均无回归；无新增 pageerror；无既有链接丢失或导航结构改变 | ✅ 通过（第 1 轮）：Hero（昊的博客）、.uptime 295×46 秒更新、首页 5 文章 + 6 侧栏卡（含头像卡）、搜索 z100 开/Esc 关、桌宠 panel open gap 10、亮→暗切换；tmux-guide 文章 TOC / 评论 / related / post-nav / 版权齐全；9 条路由 200；375 无横向滚动；零 pageerror / 零 console error |
| G-2 | 合入后线上复核（核心项） | 环境:合入 master 后生产自动部署 | 合入 master 并 Cloudflare Pages 自动部署后，在 https://blog.zhgyx.dpdns.org/ 复核：首页 `.site-stats` 四项（文章数 6、约 7265 字、近 30 天更新 0、最近更新 8 月 14 日）与 `.uptime` 不遮挡、375 2×2；`/activity/` 分组/条目/meta（共 6 条 · 最近更新 2026-12-18）、页脚入口、禁 JS 可见；文章页版权声明与真实剪贴板复制成功/失败兜底、2.6s 复位；375/1280 无溢出；亮/暗截图；零 pageerror | 线上与本机轮结果一致，无回归 | 待合入后复核 |

## 结果 · 第 1 轮（分支 req/REQ-002-site-richness @ 97486bd，本机）— ✅ 通过

- 环境：本机 worktree `E:/github/my-blog-wt/REQ-002`（Node v24.23.0 / npm 11.13.0）；无登录项；视口 1280×900 / 375×812，亮/暗两套；真 Chrome（Playwright）+ `npm run dev`（127.0.0.1:4391）；构建 fixture 类用 `npm run build` + `astro preview`（127.0.0.1:4392）核对。
- `npm ci`：成功
- `npm test`：**17 个文件 / 229 通过 / 0 失败**（新增 3 文件 31 条：site-stats 14 / activity-core 10 / article-share 7；原 198 全过）
- `npm run build`：**通过，34 页**（含 `/activity/`）
- `npm run check`：**退出 0，0 errors / 0 warnings / 8 hints**
- 改动面：`git diff --name-only cc4ab13..HEAD` = SPEC-2 §2 的 15 个 src 文件 + 4 个 docs（方案/需求/设计/测试）；`src/consts.ts` / `src/styles/tokens.css` / `astro.config.mjs` / `package.json` / `package-lock.json` 0 diff；HC-1 新组件/页面裸色值 0 命中；`tokens-usage.test.ts` 仍绿；源码无分享 SDK/CDN 引入。
- 构建产物：`dist/activity/index.html` 6 条 + act-year/act-month；`dist/blog/hello-world/index.html` 含 article-end / data-share-url / 版权声明；`dist/index.html` 含「站点一览」；sitemap 含 `/activity/`；`/search.json` 6 篇、`/rss.xml` 6 items 且无 `/activity/`。
- 临时 fixture：A-2 新增文章（build 37 页）→ 删除还原；A-7 新增动态 + 草稿（build 34 页）→ 删除还原；还原后重新 build 34 页、`git status` 干净、无残留文件。
- 证据：`~/.config/alma/scratch/req002-evidence/`（12 张截图 + `results-main.json` + `results-retest.json` + `results-a7-added.json`）。

逐条结果（19 条全过，G-2 待合入后复核）：
- **G-1 ✅** 17/229、34 页、check 0/0/8；HC-1 0 命中；未改动 5 文件 0 diff。
- **S-1 ✅ / S-2 ✅ / S-3 ✅** 三个新增单测文件 14 / 10 / 7 条全过（含 30 天窗口 0/29/30/未来、UTC 23:00 不跨日、同日 id 升序、0/10000/120000000 文案、2600ms 常量）。
- **B-1 ✅** 见上构建产物。
- **A-1 ✅** 1280 亮/暗四列、375 2×2；四项 `6篇 / 约7265字 / 0篇 / 8 月 14 日`（`time datetime=2026-08-14`）；与 `.uptime` 间距 24px、与「最新文章」间距 28px（375 22px），不相交；无横向滚动。截图 `A1-sitestats-{1280,375}-light.png`。
- **A-2 ✅** 基线 6 = 归档 6 = /blog 6、约 7265 字；临时加 40 字文章 build → 7 篇 / 约 7305 字 / 近 30 天 1 篇 / 12 月 18 日，归档与 /blog 均 7 且含 fixture；删除还原 6 / 7265 / 0 / 8 月 14 日。截图 `A2-fixture-stats-1280.png`。
- **A-3 ✅** 纯函数边界由 S-1 锁定；真 Chrome 临时改 DOM（120000 篇 / 1.2 亿字 / 99999）：375 grid 313==313、card 341==341、doc 375==375；1280 grid 682==682、doc 1280==1280；无 NaN/undefined。
- **A-4 ✅** `/activity/` h1 网站动态；meta `共 6 条 · 最近更新 2026-12-18`；年份 2026、月份 12→11→8 月；6 条标题与 ISO 日期逐条匹配（文案定稿：这里开张了 / 文章可以串成「系列」了 / 桌宠搬了个家，操作挪到右手边 / 搜索顺手了，暗色首页也不刺眼了 / 把细节又抠了一遍 / 「网站动态」这一页开张）；12-16 同日按 id 升序（桌宠搬了个家，操作挪到右手边 → 搜索顺手了，暗色首页也不刺眼了）；H2/H3/OL/H4 与 `aria-label` 正确；首条 top 290（1280）/ 302（375）首屏可见。截图 `A4-activity-{1280,375}-light.png`。
- **A-5 ✅** `/`、文章页、`/friends/`、`/activity/` 页脚顺序 归档 / 分类 / 标签 / 网站动态（`href=/activity/`）；顶部 header 无动态入口；点击落 `/activity/`；375 四链接 40×40 / 40×40 / 40×40 / 64×40、无溢出。
- **A-6 ✅** 刷新前后一致；禁 JS 下 body innerText 仍含标题、meta 与 6 条标题（len 506）。截图 `A6-activity-nojs-1280.png`。
- **A-7 ✅** 临时加 2026-12-19 条目 → meta `共 7 条 · 最近更新 2026-12-19`、首条 12 月 19 日「测试动态条目」、其后 12-18；draft:true 不展示；删除还原 6 条 / meta 2026-12-18、34 页、git 干净。截图 `A7-activity-added-1280.png`。
- **A-8 ✅** hello-world 与 tmux-guide：作者 昊、日期 2026 年 8 月 11 日 / 8 月 14 日（ISO 一致）、链接与 canonical 一致 + target=_blank rel=noopener、转载约定与「写于 …，最初发表在『昊的博客』。文中如有引用或转载的内容，会单独注明来源。」在位；DOM 顺序 `prose → article-end → comments → (related) → post-nav`。截图 `A8-article-end-1280.png`。
- **A-9 ✅** 真实剪贴板写入 `https://blog.zhgyx.dpdns.org/blog/hello-world/`；success 态 label 已复制 / status 链接已复制，可以去分享了 / ico-check 显示 / 按钮底 `rgb(56,189,248)` + 字 `rgb(11,27,43)` / fallback hidden；~2200ms 仍 success、~2850ms 回 idle；连点以最后一次重新计时（1800ms success、2800ms idle）。截图 `A9-share-success-1280.png`。
- **A-10 ✅** clipboard 缺失与 writeText reject 均 error 态（label 复制链接、status 复制失败，请手动复制下方链接、fallback display:flex、输入框 readonly 含完整链接、activeElement=#share-url、全选 0..46、status 500 字重），无 pageerror；Ctrl+C 后真实剪贴板读到 URL；恢复成功点击 → success 且 fallback hidden。截图 `A10-share-error-1280.png`。
- **A-11 ✅** Tab 18 步到 #copy-link；`:focus-visible` outline `solid 2px rgb(3,105,161)`；aria-label 复制本文链接；Enter / Space 均触发 success；`role=status aria-live=polite`；网络无第三方分享域（仅本站 + 既有 live2d/twikoo 资源）；无分享 SDK 脚本，图标内联 SVG。
- **A-12 ✅** 1280 亮/暗（end 654px）、375 亮/暗（end 309px）均 docSW==innerW；`overflow-wrap:anywhere` + `word-break:break-all`，长链接不溢出；按钮 105×36；comments 与 post-nav 在 article-end 之后且不相交；版权卡底色亮 `rgb(246,248,251)` / 暗 `rgb(19,28,46)`。截图 `A12-article-{1280,375}-light.png`。
- **R-1 ✅** Hero、`.uptime` 295×46 秒更新、首页 5 文章 + 6 侧栏卡、搜索 z100 开/Esc 关、桌宠 open gap 10、亮→暗切换；tmux-guide TOC/评论/related/post-nav/版权齐全；9 条路由 200；375 无横向滚动；零 pageerror / 零 console error。
- **G-2**：待合入 master 自动部署后线上复核。

## 结果 · 第 2 轮（文案定稿返修，分支 req/REQ-002-site-richness @ 1555bb4 / 代码与文案 9953210）— ✅ 通过

- 复测范围：A-4（动态 6 条定稿文案：网站动态方案 A 站主手记）、A-8（版权声明定稿文案：方案 B）、A-6 禁 JS 可读随新文案复核；其余条目沿用第 1 轮。
- 门禁（1555bb4）：`npm ci` 成功 · `npm test` **17 文件 / 229 通过 / 0 失败**（`article-share.test.ts` 已按定稿常量回对）· `npm run build` **34 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- **A-4 ✅** 1280 与 375：meta `共 6 条 · 最近更新 2026-12-18`；月份 12 → 11 → 8 月；6 条标题逐字 = 「网站动态」这一页开张 / 把细节又抠了一遍 / 桌宠搬了个家，操作挪到右手边 / 搜索顺手了，暗色首页也不刺眼了 / 文章可以串成「系列」了 / 这里开张了；6 条说明与定稿逐字一致；ISO 日期不变（2026-12-18 / 12-17 / 12-16 / 12-16 / 11-30 / 08-09）；旧标题 0 残留；首条 top 290（1280）/ 302（375）首屏可见；无横向滚动。截图 `A4-r2-activity-{1280,375}-light.png`。
- **A-6 ✅（新文案）** 禁用 JS 下 body innerText 含新 meta 与全部 6 条新标题，无任何旧标题。
- **A-8 ✅** hello-world 与 tmux-guide 全文逐字核对：`版权声明 本文由 昊 写于 {2026 年 8 月 11 日 / 2026 年 8 月 14 日}，最初发表在「昊的博客」。文中如有引用或转载的内容，会单独注明来源。想转载？欢迎注明作者「昊」和原文链接后非商业分享；商用或整站搬运请先联系我。 原文链接：https://blog.zhgyx.dpdns.org/blog/{id}/`；作者 昊、`time` 日期与 ISO 一致、链接与 canonical 一致且 `target=_blank rel=noopener`、旧文案（原创 / 欢迎非商业转载 / 首发于）0 残留；DOM 顺序 `prose → article-end → comments → (related) → post-nav`，评论区与上下篇在区块之后。截图 `A8-r2-hello-world.png` / `A8-r2-tmux-guide.png`。
- 证据：`~/.config/alma/scratch/req002-evidence/results-copy-r2.json`；构建产物扫旧标题/旧版权句 0 命中；零 pageerror。
- **结论：19 / 19 条仍全过（G-2 待合入后复核）；上线 gate 已解除（定稿文案落码并验证）。**

## 未覆盖 / 风险

- **上线 gate（已解除）**：负责人 2026-12-18 定稿——网站动态采用**方案 A（站主手记）**（6 条日期/文件名不变、标题+说明替换）；版权声明采用**方案 B**（「本文由 昊 写于 …，最初发表在『昊的博客』。文中如有引用或转载的内容，会单独注明来源。」+ 转载约定「想转载？欢迎注明作者「昊」和原文链接后非商业分享；商用或整站搬运请先联系我。」）。代码与 `article-share.test.ts` 已按定稿文案回对；本文件 A-4 / A-8 断言同步为定稿文案，复测以定稿文案为准。
- 剪贴板成功分支依赖安全上下文（`http://localhost` 与 https 生产满足）；失败分支通过 mock `navigator.clipboard` 缺失与 `writeText` reject 模拟，不覆盖浏览器自身权限弹窗 UI 的差异。
- 「零数据/极大值」布局在真 Chrome 中通过临时改 DOM 文案验证不溢出，纯函数零数据由单测锁定；未把站点全部文章临时清空做整站 build（成本高且易误伤）。
- 视觉观感（四格卡、动态页时间线、分享版权块亮暗与 375）以截图交设计师确认，不写自动断言。
- 无独立验证环境：合入 master 后 G-2 才执行；合入前结论仅覆盖本机 + 构建产物。
