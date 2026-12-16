---
id: ISSUE-001
title: 修复项目检查发现的缺陷（视觉 / 响应式 / 代码健康 / 文档）
status: verified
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

> 架构师落笔（2026-12-16）。行号以修前基线 `cadc39a`（分支 `fix/ISSUE-001-check-fixes`；代码 = master `4408136`）为准。
> 技术做法本页拍板；A1 / A5 / A7 的视觉口径已按设计师在 PR #2 的「视觉口径」评论对齐（A7 = 40×40、A1 = `--link → --text` 渐变）。
> 不属于本 ISSUE、谁都不许动：负责人工作区里未提交的 Hero 底图调色（`Hero.astro` / `consts.ts` 的 `HERO_FOCUS` / `tokens.css` 的 `--hero-image-*` / `tokens.test.ts` 底托那条）与 `public/favicon.ico`。

### 总约束（每条都适用）

- 单仓 `my-blog`，分支 `fix/ISSUE-001-check-fixes`，工作目录 `E:/github/my-blog-wt/ISSUE-001`；不 push `master`。
- 改完必须 `npm test`、`npm run build` 全过；C3 落地后另加 `npm run check` 退出 0。新增依赖只允许 C3 列的那两个（`@astrojs/check`、`typescript`，同步 `package-lock.json`）。
- 新增回归测试一律 `src/**/*.test.ts`（vitest include 只认这个），带「自检」断言（仿 `tokens.test.ts` 的 `unreadableAsText` 自检写法），别让守卫变成空头支票。
- 样式只动 `tokens.css` 令牌或 `var(--…)`，不写裸色值（HC-1）；`dist/` 不入库（HC-2）。
- 分工：A1–A7、B1–B3、C3 代码与配套测试 = 前端工程师；C1、C2 = 文档工程师；测试工程师按 `docs/tests/TEST-ISSUE-001-check-fixes.md` 验证；设计师已给 A1 / A2 / A5 / A7 视觉口径。C3 与 B3 都碰 `astro.config.mjs`、`ModelWidget.astro`，统一归前端工程师，别两人同改一个文件。

### A · 视觉 / 响应式

#### A1 · 404 大号数字对比度（口径：设计师 PR #2 评论）
**修复方向**
- `src/pages/404.astro:27`：渐变改为 `background: linear-gradient(135deg, var(--link), var(--text))`；`-webkit-background-clip: text` / `background-clip: text` / `color: transparent` / 字号 `clamp(3.5rem, 12vw, 6rem)` 都不动。不新增令牌。
  - 已按 `src/lib/contrast.ts` 同一公式沿线逐点验算（t=0..1）：亮色对 `--bg` #ffffff 最低 **5.93:1**（`--link` 端）、暗色对 `--bg` #0b1220 最低 **8.74:1**（`--link` 端），整条渐变都远高于大字号 3:1。原 `--brand` 2.14 / `--brand-strong` 2.77 不达标，不再使用。
- 顺手把 `src/pages/404.astro:26` 的「金黄渐变数字」注释改成与实际一致（蓝→墨渐变）。
- `src/styles/tokens.test.ts` 新增守卫（放进「配色角色契约」或单独 describe），按设计师口径：
  1. 新增常量 `AA_LARGE = 3`；复用 `collectStyleFiles` 扫 `src/**/*.{css,astro}`，找出含 `background-clip: text`（含 `-webkit-` 前缀）的规则块；
  2. 取该块 `background` / `background-image` 里所有 `var(--x)` 的令牌名，对亮/暗两套令牌表逐个断言 `contrastRatio(tokens[x], tokens['--bg']) >= AA_LARGE`（不得改成只扫 `color:`——那条现有的 `--brand` 守卫拦不到 `background-clip` 写法）；
  3. 自检：`--brand`（亮 2.14）与 `--brand-strong`（亮 2.77）必须被判不达标，`--link` / `--text` 必须通过；修前的 404 写法（`--brand` → `--brand-strong`）应被这条测试拦红。

**验收点**
- [ ] `grep -rn "var(--brand" src/pages/404.astro` 0 命中；`404.astro:27` 是 `linear-gradient(135deg, var(--link), var(--text))`，`background-clip: text` 还在。
- [ ] `tokens.test.ts` 新守卫：把 404 临时改回 `--brand → --brand-strong` 跑 `npx vitest run src/styles/tokens.test.ts` 应失败；改回后绿；自检断言在。
- [ ] `npm run dev` 看 `/404`（亮/暗两套）：数字清晰；无裸色值（HC-1）。

#### A2 · 移动端 `.category` 被当 chip 加内边距（口径：设计师 PR #2 评论）
**修复方向**
- `src/styles/layout.css:429-433` 的 ≤640px 媒体查询里删掉 `.category,`，只保留 `.tag, .post-meta a { padding: 5px 12px; font-size: 0.85rem; }`。全站没有 chip 样式的 `.category` 消费方：`src/components/PostCard.astro:31` 与 `src/pages/blog/[...slug].astro:80` 都是纯文字链接（样式在 `PostCard.astro:115-118`、`[...slug].astro:176-179`，无背景无边框）。
- `layout.css:425-428` 的注释按实际与 A7 口径改写（不再写「tag/category…约 40px」这种把 category 算进去的说法）。

**验收点**
- [ ] `sed -n '428,434p' src/styles/layout.css` 的选择器里没有 `.category`；`.tag` 的 chip 样式（`src/styles/base.css:149-158` + 这条 640 规则）不变。
- [ ] `npm run dev` 375px 与 640px：卡片 head 行分类链接紧贴 `.body` 左缘、无 12px 缩进、不垫高（`getComputedStyle($0).paddingLeft === '0px'`），颜色 `var(--text-soft)`、字号 0.8rem；文章页标题上方分类仍 `var(--link)`、0.85rem；`.tag` 仍是 `--brand-soft` 胶囊 + hover 变 `--brand` 底。
- [ ] 桌面（>640px）`.category` 样式与修前一致。

#### A3 · 搜索遮罩被悬浮按钮 / 桌宠压住
**修复方向**
- `src/components/SearchPanel.astro:34` 的 `.overlay` `z-index: 50` → `100`，并在声明旁注释层级关系：页头 `20`（`layout.css:54`）< 悬浮按钮 `80`（`FloatingActions.astro:47`）< 桌宠 `90`（`ModelWidget.astro:377`）< 搜索遮罩 `100`；以后新增固定层不得 ≥100。
- 遮罩本身 `position: fixed; inset: 0`，层级抬高即覆盖并拦截点击，不改按钮/桌宠显隐逻辑。

**验收点**
- [ ] `grep -rn "z-index" src --include=*.astro --include=*.css`：`.overlay` 的值严格大于 80 与 90。
- [ ] `npm run dev` 滚动到页面中部使 `.fa-btn` 出现、桌宠可见 → 打开搜索：右下按钮与左下桌宠被遮罩盖住、点不到（`document.elementFromPoint(innerWidth-40, innerHeight-60)` 命中 `#search-overlay` 内元素，不是 `.fa-btn`）；点遮罩空白能关闭；Esc / 关闭后按钮与桌宠恢复正常可点。

#### A4 · 文章页移动端正文列过窄
**修复方向**
- `src/pages/blog/[...slug].astro:157-174` 的 `@media (max-width: 640px)` 里补 `.article-body { padding: 20px 16px; }`（桌面 `:163` 的 `28px 32px` 不动；`.page` 在 ≤640 已有左右 16px，`layout.css:396-399`，375px 下正文文本宽约 279px → 约 311px）。

**验收点**
- [ ] `npm run dev` 375px 开任一文章（如 `/blog/hello-world`）：`getComputedStyle(document.querySelector('.article-body')).paddingLeft === '16px'`，正文文本宽 ≥300px，无横向滚动条（`document.documentElement.scrollWidth <= innerWidth`）。
- [ ] 640px 同样生效；≥641px 视口仍是 `28px 32px`。
- [ ] 代码块、表格、引用块在 375px 下不溢出卡片。

#### A5 · 文章页壁纸硬编码图片路径（口径：设计师 PR #2 评论）
**修复方向**
- `src/pages/blog/[...slug].astro:151` 的 `url('/labixiaoxin2.webp')` 改成从 `src/consts.ts:64` 的 `HERO_IMAGE` 注入：frontmatter `import { HERO_IMAGE } from '../../consts'`，模板里给壁纸 div（`:69`）加内联自定义属性 `style={`--article-wallpaper:url('${HERO_IMAGE}')`}`，CSS 用 `background: linear-gradient(var(--wallpaper-veil), var(--wallpaper-veil)), var(--article-wallpaper) center / cover no-repeat;`。遮罩仍用 `--wallpaper-veil`（亮 0.82 / 暗 0.84 不变），定位仍 `center / cover`，**不套 `HERO_FOCUS` / `HERO_TONE`**（设计师口径）。
- 删掉 `:152-153` 的 `filter: blur(0px);` 与 `opacity: 1;`。
- 测试：`src/consts.test.ts` 补源扫描守卫——递归扫 `src/**/*.astro`，任何文件正文不得出现 `HERO_IMAGE` 的字面值（当前即 `/labixiaoxin2.webp`）：壁纸只能从 `consts` 常量注入；带自检（把字面量拼进示例字符串必须命中）。

**验收点**
- [ ] `grep -rn "labixiaoxin2.webp" src` 只命中 `src/consts.ts` 一处（`HERO_IMAGE`）；`[...slug].astro` 的 `.article-wallpaper` 规则里没有 `filter:` / `opacity:`。
- [ ] `consts.test.ts` 源扫描守卫绿；把字面量临时写回 `[...slug].astro` 跑 `npx vitest run src/consts.test.ts` 应红。
- [ ] `npm run build` 后文章页 HTML 的 `.article-wallpaper` 仍指向 `HERO_IMAGE` 的值；`npm run dev` 文章页壁纸正常显示（亮/暗各看一次）。
- [ ] 反证：临时改 `consts.ts` 的 `HERO_IMAGE` 值，首页 Hero 与文章页壁纸同时换（测完还原）。

#### A6 · 引用了不存在的令牌 `--bg-card`
**修复方向**
- `src/components/FriendLinks.astro:69` `background: var(--bg-card, var(--bg))` → `background: var(--card)`（tokens 只有 `--card`，亮 `tokens.css:58` / 暗 `tokens.css:117`）。
- `FriendLinks.astro:80` `box-shadow: var(--shadow, 0 4px 14px rgb(0 0 0 / 0.06))` → `box-shadow: var(--shadow)`（`--shadow` 两套都有；顺手清掉裸色值）。
- 守卫加严：`src/styles/tokens.test.ts:382-399` 的「每个 `var(--x)` 引用的自定义属性都能在 src 下找到定义」守卫在 `:389` 把带 fallback 的引用放过了（`if (fallback) continue;`），`--bg-card` 就是这样漏网的。改成：带 fallback 的引用同样要求 token 已定义（`--shiki-*` 白名单保留）。当前全仓带 fallback 的引用共 5 处：`FriendLinks.astro:69/80`、`archive.astro:77` 的 `--i`、`base.css:117` 的 `--mx/--my`、`motion.css:24` 的 `--i`——改完 A6 后剩下的 `--i`、`--mx`、`--my` 都已有定义（内联 style / base.css）。

**验收点**
- [ ] `grep -rn "bg-card" src` 0 命中；`grep -n "rgb(" src/components/FriendLinks.astro` 0 命中。
- [ ] `tokens.test.ts` 加严后自检：构造 `var(--no-such-token, red)` 文本必须被判失败；把 `FriendLinks.astro:69` 临时改回旧写法 `npx vitest run src/styles/tokens.test.ts` 应红。
- [ ] `npm run dev` 切暗色主题看 `/friends`：友链卡底是 `--card`（#111a2b）而不是 `--bg`（#0b1220）；hover 阴影用 `--shadow`。

#### A7 · 触控目标偏小（口径：设计师 PR #2 评论 —— ≤640px 命中区最小 40×40 CSS px，桌面不变）
**修复方向**
- `.icon-btn`（`src/styles/layout.css:310-315`）：在 `@media (max-width: 640px)` 里补 `.icon-btn { width: 40px; height: 40px; }`，圆角与图标尺寸不变（顶栏 60px 放得下）。
- `.fa-btn`（`src/components/FloatingActions.astro:90-100`，移动端 36px）：→ `40px × 40px`；返回顶部外圈进度环（`.fa-top::before` 的 `inset: -5px`）保持不动。
- `.tag`（`layout.css:428-434` 的 640 规则）：移动端 `min-height: 40px; display: inline-flex; align-items: center;`，水平 padding 保持 12px、字号 0.85rem；`.tag` 的圆角/底色/hover 反色不变。
- `.tag-lg` 按设计师口径现状已约 40px 高，**本期不动**（若实测 <40×40 交设计师补口径）。
- 相邻命中区不重叠、间距保持现有 ≥6px。改完把 `layout.css:425-428` 的注释写成实际值（不再写「约 40px」这种约数）。
- 除这三类外的点按目标（`.btn` 等）不在本期。

**验收点**
- [ ] `npm run dev` 375px，控制台量：`[...document.querySelectorAll('.icon-btn, .fa-btn, .tag')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [e.className, Math.round(r.width), Math.round(r.height)]; })` —— 全部 `width ≥ 40 && height ≥ 40`。
- [ ] 顶栏 375px 不换行/不溢出；桌面（>640px）`.icon-btn` 仍 36×36、`.fa-btn` 仍 37×37、`.tag` 样式不变。
- [ ] 视觉排列不互相压叠（设计师看图确认）。

### B · 代码健康

#### B1 · `social.ts` 单一数据源
**修复方向**
- `src/lib/social.ts`：数据只在 `src/consts.ts:90-102` 的 `SOCIAL` 一处维护。`social.ts` 改为 `import { SOCIAL } from '../consts'`；导出纯函数 `buildSocialLinks(social)` 由 `SOCIAL` 派生 `SOCIAL_LINKS`（顺序与 label 保持现状：GitHub / Gitee / 掘金 / CSDN / Email / RSS；`email` 非空时拼 `mailto:${SOCIAL.email}`，空则空串；GitHub/Gitee/掘金/CSDN/RSS 直接取对应字段）；`filterSocialLinks` 保留，负责剔除空链接。
- `src/components/Footer.astro:2,15-18`：改为消费 `SOCIAL_LINKS`（配 `isExternalHref` 决定是否加 `target="_blank" rel="noopener"`），不再直接读 `SOCIAL.github/email/rss`；`social.ts:3-15` 的注释按实际消费方改（ProfileCard、Footer；Hero 当前没有社交链接，删掉「三处」的说法）。
- `src/consts.test.ts:149-168` 补一致性断言：`SOCIAL_LINKS` 里 github / email（`mailto:`） / rss 三项的 href 与 `SOCIAL` 对应字段一致；用 `buildSocialLinks` 喂一份「新填 gitee、juejin 为空」的对象，断言 gitee 出现、juejin 被滤掉。

**验收点**
- [ ] `grep -rn "1498690097@qq.com" src` 只命中 `src/consts.ts` 一处。
- [ ] `Footer.astro` 不出现 `SOCIAL.` 直接取字段；`social.ts` 不再有手抄的 URL 字面量（只从 `SOCIAL` 取值）。
- [ ] `npm test` 新断言绿；反证：临时改 `consts.SOCIAL.email` 跑 `npx vitest run src/consts.test.ts`，断言与实际链接跟着变（测完还原）。
- [ ] `npm run dev` 首页页脚与侧栏头像卡社交链接渲染与修前一致（GitHub / Email / RSS）。

#### B2 · ModelWidget 两份模型清单
**修复方向**
- 删掉 `src/components/ModelWidget.astro:5-16` 的 frontmatter `const MODELS`（模板没用到，死代码）。唯一清单 = `<script>` 里的 `const MODELS`（`:43`，10 个 id 的数组）；在那行上面加一句注释「桌宠模型清单只此一份，加模型改这里」。`label` 元数据当前无消费方，不保留。

**验收点**
- [ ] `grep -n "const MODELS" src/components/ModelWidget.astro` 只有 1 处（在 `<script>` 里）；frontmatter 不再有 `MODELS`。
- [ ] `npm run build` 过；`npm run dev` 点「换装」依次轮换 10 个看板娘，换猫 / 音效 / 显隐不回归。
- [ ] `npx tsc --noEmit` 不新增 `MODELS` 相关报错（C3 落地后以 `npm run check` 为准）。

#### B3 · `astro.config.mjs` 的 lastmod 提取
**修复方向**
- 把 `astro.config.mjs:10-64` 的 `collectLastmods` 提取为纯函数模块 `src/lib/lastmods.ts`（导出 `collectLastmods(blogDir: string): Map<string, string>`，key = sitemap 路径 `/blog/<id>/`，value = ISO 时间）；`astro.config.mjs` 只 import 并调它，`sitemap` 的 `serialize` 与 `AGGREGATE_PATHS` 行为不变。Astro 配置由 Vite 加载，import `.ts` 可行；若 `npm run build` 报加载错误，退路是落 `src/lib/lastmods.mjs` 同名纯函数（测试与行为不变）。
- 规则对齐 loader（`src/content.config.ts:6` 的 `glob({ pattern: '**/*.{md,mdx}' })`）：
  - **递归**遍历 `blogDir` 子目录（如 `readdirSync(dir, { withFileTypes: true })`），不再只扫顶层（现状 `astro.config.mjs:23` 非递归）；
  - **id = 相对 `blogDir` 的路径去 `.md`/`.mdx` 扩展名**（Astro glob loader 默认 id：`sub/a.md` → `sub/a`，sitemap key `/blog/sub/a/`），不再用 basename（现状 `astro.config.mjs:54` 附近）；
  - 其余语义不变：跳过 `draft: true`；取 `updatedDate` 优先、否则 `pubDate`；日期不可解析跳过；文件读失败跳过；目录不存在返回空 Map；输出 ISO 字符串。
- 新增 `src/lib/lastmods.test.ts`：用 `fs.mkdtempSync(os.tmpdir())` 造临时目录（测完删）覆盖：顶层 → `/blog/foo/`；子目录 `foo/bar.md` → `/blog/foo/bar/`；`draft: true` 排除；`updatedDate` 胜 `pubDate`；带引号日期；无日期排除；目录不存在返回空 Map。

**验收点**
- [ ] `npx vitest run src/lib/lastmods.test.ts` 全绿；上述用例齐全，且「子目录」「递归」两条在旧实现上会红。
- [ ] `astro.config.mjs` 不再有 `readdirSync` / `readFileSync` 的 frontmatter 正则解析（都搬进 `src/lib/lastmods.ts`）；`npm run build` 过，`dist/sitemap-0.xml` 里现有 6 篇文章 URL 与 lastmod 与修前一致。
- [ ] 手工验证后删临时文件：临时放 `src/content/blog/tmp-sub/t.md`（合法 frontmatter）→ `npm run build` 产物 `dist/sitemap-0.xml` 出现 `/blog/tmp-sub/` 且带该篇 `<lastmod>`；删掉临时文件。
- [ ] `npx tsc --noEmit` 不再报 `astro.config.mjs:42` 的隐式 any（C3 落地后以 `npm run check` 为准）。

### C · 文档与门禁

#### C1 · README 与现状一致（文档工程师）
**修复方向**
- `README.md:61`：`'none'（当前）` 去掉「当前」；`'twikoo'` 行标为当前启用（`src/consts.ts:159` 已是 `provider: 'twikoo'`，`envId` 见 `consts.ts:174`），表述与 `consts.ts:146-156` 注释一致。
- `README.md:38-47` 页面路由补全，对齐 `src/pages/`：漏了 `/series`、`/series/[series]`、`/friends`（逐条对 `series/index.astro`、`series/[series].astro`、`friends.astro`、`search.json.ts`、`rss.xml.js`、`404.astro`）。
- `README.md:17-36` 目录树补 `src/scripts/`、`src/vendor/kurocat/`（第三方桌宠引擎，含 LICENSE）、`docs/`、`my-blog-dev-team/`。
- 若 C3 落地：README「本地开发」命令块同步加 `npm run check`（与 C2 一起改）。

**验收点**
- [ ] `grep -n "none.*当前" README.md` 0 命中；README 写的当前 provider 与 `src/consts.ts:159` 一致。
- [ ] README 页面路由清单与 `ls src/pages` 实际路由一一对应，无漏无多（`/series`、`/series/[series]`、`/friends` 在列）。
- [ ] README 目录树包含 `src/scripts/`、`src/vendor/`、`docs/`、`my-blog-dev-team/`；列出的命令与文档链接都真实存在。

#### C2 · 项目层角色补充 / 配置注释漂移（文档工程师）
**修复方向**
- `my-blog-dev-team/roles/test-engineer.md:20`：「`none` 是默认，不接后端」改为现状：当前配置是 `twikoo`（`COMMENTS.provider='twikoo'`，`envId` 已配）；四档由 `COMMENTS.provider` 一行切换，`none` 是零后端静态卡档。
- `my-blog-dev-team/roles/test-engineer.md:9` 与 `roles/product.md:3` 的页面清单按 C1 新路由清单对齐（补 系列 / 友链 等）。
- `vitest.config.ts:3` 注释「靠 `npm run build` + 产物断言验证」改为实际：`.astro` 组件不在 vitest 里测，靠 `npm run build` + `npm run dev` 本地预览验证（仓里没有产物断言脚本）；C3 落地后加上 `npm run check`。
- 若 C3 落地：`my-blog-dev-team/project.md`「验证环境」与 `roles/frontend-engineer.md` / `roles/test-engineer.md` 的校验命令同步提 `npm run check`；`CLAUDE.md` 与 `AGENTS.md` 同步（两处只差互相指代的行，改一个记得同步另一个）。
- 只改注释/文档，不动行为代码。

**验收点**
- [ ] `grep -rn "none.*是默认" my-blog-dev-team/` 0 命中；`test-engineer.md` 写的 provider 现状 = `src/consts.ts:159`。
- [ ] `grep -rn "产物断言" vitest.config.ts my-blog-dev-team/` 0 命中。
- [ ] `my-blog-dev-team/roles/test-engineer.md`、`product.md` 的页面清单与 README 一致。
- [ ] 若动 `CLAUDE.md` / `AGENTS.md`：`diff CLAUDE.md AGENTS.md` 仅差互相指代那几行。

#### C3 · 类型检查门禁 —— 架构师结论：**本期加 `npm run check`（`astro check`），不建 CI**
**结论与理由**：`.astro` 与 TS 目前只有 `npm run build` 兜底。实测 `npx tsc --noEmit`（不装任何东西）已报 7 条现有错误：`src/lib/posts-core.ts:107/108/122/156` 的 `PostLike` 类型缺 `series?: string`（6 条，代码里确实在用 `series`），`astro.config.mjs:42` 隐式 any（1 条，B3 提取函数后自然消失）。门禁有真实收益。**CI（`.github/`）本期不做，要不要做由负责人后续定**——若负责人要，另立新事。

**修复方向**
- `package.json`：devDependencies 加 `@astrojs/check` 与显式 `typescript`（当前只是 astro 的传递依赖 5.9.3，不显式声明不可靠）；scripts 加 `"check": "astro check"`；`npm install` 后把 `package-lock.json` 改动一并提交。
- 补 `src/env.d.ts`：`/// <reference types="astro/client" />`；给全局 `window.loadlive2d`（`ModelWidget.astro:60/81/94` 在用）声明 `interface Window { loadlive2d?: (id: string, modelUrl: string) => void }`，不用 `any`。
- 修现有类型错误到 0：`src/lib/posts-core.ts:5-19` 的 `PostLike` 补 `series?: string`（对齐 `content.config.ts:24`）；`astro.config.mjs` 隐式 any 由 B3 解决。
- 不新建 `.github/`；不加 lint/format。

**验收点**
- [ ] `package.json` 有 `"check": "astro check"`，`@astrojs/check`、`typescript` 在 devDependencies，`package-lock.json` 同步。
- [ ] 干净安装后 `npm ci && npm run check` 退出码 0（0 error；warning 逐条记在 PR 评论）。
- [ ] `src/lib/posts-core.ts` 的 `PostLike` 含 `series?: string`，`npx tsc --noEmit` 无输出（退出 0）。
- [ ] `npm test` 全过（不低于基线 147）、`npm run build` 仍 33 页通过。
- [ ] `.github/` 仍不存在（本期不建 CI）。

### 合入前统一验收（测试工程师按此复核）
- [ ] `npm test`、`npm run build`、`npm run check`（C3 落地后）三件全过。
- [ ] 本页每条勾选项逐条过；A1–A7 的 `npm run dev` 项在 375px 与桌面宽度各看一遍，亮/暗主题各看一遍，截图留证。
- [ ] `git status` 里不出现 `dist/`；PR diff 里没有负责人 WIP 的 4 个文件 + `public/favicon.ico`。

### 与测试计划 `docs/tests/TEST-ISSUE-001-check-fixes.md` 的映射核对
13 条用例（A1–A7、B1–B3、C1–C3）与本页逐条一一对应，无缺无重。差异/补充点（测试工程师同步测试文档时按此改）：
- **A1**：守卫口径采用设计师版——扫 `background-clip: text` 块内的令牌，阈值常量 `AA_LARGE = 3`，对 `--bg` 两套主题断言，自检 `--brand`/`--brand-strong` 红、`--link`/`--text` 绿；实现保留 `linear-gradient(135deg, var(--link), var(--text))`。
- **A5**：补了可自动化的 `consts.test.ts` 源扫描守卫（`src/**/*.astro` 不得出现 `HERO_IMAGE` 字面值），用例②「是否有断言壁纸来源」= 有。
- **A7**：口径 = 40×40（设计师），量 `.icon-btn`、移动端 `.fa-btn`、`.tag` 三类；`.tag-lg` 本期不动。
- **C3**：脚本名 `npm run check`（`astro check`）；工具 `@astrojs/check` + `typescript`；本期不建 CI，CI 归负责人后续拍板。

