---
id: ISSUE-005
title: 修复 P3 收口：.uptime 胶囊 / 友链触控目标 / 手机搜索 Esc / 768 头像卡 / 动效与圆角令牌 / skip link
status: verified
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 设计师整站设计评估（PR #4 评论 7768031100）P3 段
---

# ISSUE-005 · 修复 P3 收口

设计师整站评估 P3 段（最后一批）。基线 `origin/master` `8596319`。

## 现象

- **P3-1 `.uptime` 撑满 868px 空胶囊**：`src/components/UptimeBar.astro:21-35` `.uptime` `display:flex; justify-content:center` 无宽度约束，桌面下是一条几乎撑满的空胶囊。建议 `fit-content` 或分格数据卡。
- **P3-2 `/friends/` 触控目标偏小**：`src/components/FriendInfoCode.astro:132-160` 一带 `.fmt-tab` 实测 54×26、`.fmt-copy` 52×31；页脚链接高 24（手机上偏小）。
- **P3-3 手机搜索面板仍显示 `Esc` 键**：`src/components/SearchPanel.astro:22` `<kbd>Esc</kbd>` 在窄屏 / 触屏没有隐藏入口。
- **P3-4 768 头像卡拉成 728px 偏空**：`src/components/widgets/ProfileCard.astro` 在 768 断点下卡宽 728px 显得空。
- **P3-5 组件里写死的时长与圆角**：组件里仍有 `0.15s` / `0.2s` 写值（未走 `--dur/--ease`）；圆角 8 / 10 / 12 / 14 / 16 写值未成令牌。建议补 `--dur-fast`、`--radius-*` 令牌。
- **P3-6 全站无 skip link**：键盘用户进页面须跳过导航才能到正文。

## 不做

- `.pet-current` 的 `aria-live`（ISSUE-003 已做）；REQ-001 的「加载中 / 失败兜底」原型项（已决定不做）；换 Hero 图（内容决定）。

## 复现

- P3-1：1280 首页 → 看侧栏 `.uptime` 胶囊宽度（~868px）。
- P3-2：`/friends/` 手机视口 → 量 `.fmt-tab` / `.fmt-copy` / 页脚链接。
- P3-3：375 打开搜索面板 → 看 `Esc`。
- P3-4：768 视口 → 看头像卡。
- P3-5：`git grep -nE "0\.15s|0\.2s|border-radius:\s*(8|10|12|14|16)px" -- 'src/**/*.astro' 'src/**/*.css'`
- P3-6：Tab 从地址栏进入页面 → 应出现「跳到正文」。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：P3-1 胶囊按内容收紧或分格；P3-2 触控目标达到最小尺寸（设计师定数）；P3-3 窄屏 / 触屏不显示 Esc；P3-4 768 头像卡不再拉空；P3-5 时长 / 圆角走令牌且守卫能拦旧写法；P3-6 有 skip link 且键盘可达、聚焦可见。
- 实际：见上。

## 修复方向与验收点

> 架构师落笔（2026-12-17）。行号以 `5a3aabe`（= master `8596319` + 本 issue 文档）为准。
> **设计师口径已定稿**（PR #8 评论 7796902872）：P3-1～P3-4 与本页默认一致（采用默认）；P3-5 令牌与迁移映射按下文「设计师定稿」为准（`--dur-fast 150ms` / `--dur 220ms` 保留 / `--dur-slow 320ms`；`--radius-xs 4` / `--radius-sm 8` / `--radius-md 10` / `--radius 12` 保留 / `--radius-card 16` 保留 / `--radius-pill 999`；14px→`--radius-card`、7px→`--radius-sm`、6/5/4/2px→`--radius-xs`、999px→`--radius-pill`；只迁移 transition 不碰 animation）；P3-6 skip link 视觉按设计师附注（`z-index:130`、胶囊 `--radius-pill`、`:focus` 显形、激活后聚焦 `#content`）。验收底线不变。
> 不纳入本 ISSUE：`.pet-current` 的 `aria-live`（ISSUE-003 已做）；REQ-001 的加载中/失败兜底；换 Hero 图；圆角 2/4/5/6/7px 与 `999px`/`50%` 不在本批令牌化（`8/10/12/14/16` 才是本次口径；`12`/`16` 已有 `--radius` / `--radius-card`）。

### 总约束（六题都适用）

- 单仓 `my-blog`，分支 `fix/ISSUE-005-p3-polish`，worktree `E:/github/my-blog-wt/ISSUE-005`；不 push `master`，别动主仓 `E:/github/my-blog`。
- 预计改动面：`src/components/UptimeBar.astro`（P3-1）、`src/components/FriendInfoCode.astro` + `src/styles/layout.css`（P3-2 页脚链接）、`src/components/SearchPanel.astro`（P3-3）、`src/styles/layout.css`（P3-4 头像卡，与 P3-2 同文件）、`src/styles/tokens.css` + 各组件/样式里 0.15s/0.2s/8/10/14px 的替换文件（P3-5，见下）、`src/layouts/BaseLayout.astro` + `src/styles/base.css` 或 `layout.css`（P3-6）；新测试 `src/styles/tokens-usage.test.ts`。不改 `src/consts.ts`、`astro.config.mjs`、不动依赖/路由。
- 门禁：`npm test`、`npm run build`（33 页）、`npm run check`（0 errors）全过；HC-1：新样式只用现有/新增令牌，不写裸色值；新守卫带自检（旧写法样本必须红）。
- 分工：前端工程师编码 + 配套测试；设计师看 `.uptime` / 头像卡 / 友链触控 / 搜索面板 / skip link 截图定观感；测试工程师按 `docs/tests/` 计划验证。

---

### P3-1 · `.uptime` 撑满 868px 空胶囊

**现状**：`src/components/UptimeBar.astro:21-31` `.uptime` 是 `<p>` 块级 flex，无宽度约束 → 在首页 `.page-main` 列（~868px）里整条撑满，胶囊大半是空的。

**修复方向（默认：`fit-content` 居中胶囊；设计师若选「分格数据卡」按其口径另做）**
- `UptimeBar.astro` `<style>` 的 `.uptime`：
  ```css
  .uptime {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: fit-content;
    max-width: 100%;
    margin: 0 auto 24px;      /* 胶囊按内容宽居中，上下留白与修前一致 */
    padding: 10px 16px;
    border-radius: 999px;     /* 或 var(--radius-pill)（P3-5） */
    color: var(--text-soft);
    font-size: 0.88rem;
  }
  ```
  - 设计师实测同值：1280 与 375 均为 **295×46** 居中（原 868×46 通栏），375 容器 343 单行放得下。
  - 极窄 320px（可选、不加可接受）：`@media (max-width: 340px) { .uptime { padding: 8px 10px; border-radius: var(--radius); } }`（折行时避免 70px 高椭圆）。
  - 其余 `display:flex; align-items:center; justify-content:center; gap:6px; padding:10px 16px; font-size:.88rem` 与 `.dot`/`strong` 不动；不做分格数据卡、不新增令牌/结构/动效；`.dot` 维持静态（不补呼吸动画）。

**验收点**
- [ ] 1280×900 首页亮/暗：`.uptime` `getBoundingClientRect().width` 按内容收紧（≤340px，设计师实测 295×46；修前 ~868px），不再有整条空白胶囊；左右居中（卡中心≈父容器中心 ±2px）；下边距 24px。
- [ ] 375×812 首页：`.uptime` 宽 ≤ 容器宽（343px，实测 295×46）、无横向溢出（`scrollWidth <= innerWidth`）、数字仍每秒更新（秒位变化）；不裁切。
- [ ] `.dot` / 文字颜色 `--text-soft` / 数字 `--link` / `tabular-nums` 与修前一致；亮/暗观感由设计师确认（设计师口径：不做数据卡、不加动效）。

---

### P3-2 · `/friends/` 触控目标偏小 + 页脚链接偏矮

**现状**：`FriendInfoCode.astro:131-174` `.fmt-tab` 实测 54×26、`.fmt-copy` 52×31（≤640 时 padding/font 还被压小）；`layout.css:356-359` 页脚 `.footer-links a, .footer-social a` 是纯 inline 文字，高度 ~24px。沿用 ISSUE-001 A7 的项目口径：**≤640px 可点目标命中区最小 40×40 CSS px**（设计师若给更高口径如 44，取大值）。

**修复方向（设计师口径定稿，≤640px；桌面 >640 全部尺寸/样式不变）**
- `FriendInfoCode.astro` 的 `@media (max-width: 640px)` 块内（现有 200-208 行块）：
  ```css
  .fmt-tab {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    padding: 0 12px;        /* 保留 0.76rem 字号；圆角按 P3-5 由 7px → var(--radius-sm) */
  }
  .fmt-copy {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    padding: 0 12px;        /* 原 margin-left:auto 保留 */
  }
  ```
  `.fmt-tabs` 的 `align-items:center; gap:4px` **不改**（设计师实测三 tab + 复制一行约 252px < 343px 放得下）；`.fmt-tab` 宽度约 54/80/60、`.fmt-copy` 约 50px，均 ≥40；不缩字号、不改选中样式/焦点环/复制逻辑。
- `layout.css` `@media (max-width: 640px)` 内：
  ```css
  .footer-links a,
  .footer-social a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 40px;
    min-height: 40px;
    padding: 0 4px;
  }
  ```
  页脚容器 `.footer-links/.footer-social` 的 `gap: 16px` 保持；「归档/分类/标签」2 字宽 28+8 经 min-width 补到 40，GitHub/Email/RSS 自然 ≥40；窄屏换行不溢出。
- 不改文案/字号/颜色/焦点环。

**验收点**
- [ ] 375×812 `/friends/`：`.fmt-tab`、`.fmt-copy` 全部 `rect.width ≥ 40 && rect.height ≥ 40`；三个格式 tab 可依次点切换、`复制` 可点（复制逻辑不回归）；按钮文字不换行/不溢出容器；亮/暗观感正常（设计师确认）。
- [ ] 375×812 任意页页脚：`.footer-links a, .footer-social a` 每个 `rect.height ≥ 40 && rect.width ≥ 40`；链接仍可点、不重叠（相邻中心距 ≥40）；页脚文字对齐/换行不破版。
- [ ] 桌面 1280×900：`.fmt-tab/.fmt-copy` 尺寸与修前一致（54×26 / 52×31 级，鼠标无回归）；页脚链接外观与修前一致（≤640 才加高）。

---

### P3-3 · 手机搜索面板仍显示 `Esc`

**现状**：`SearchPanel.astro:22` `<kbd>Esc</kbd>` 在窄屏/触屏没有键盘可关，占位还容易误导。

**修复方向（设计师口径定稿：`@media (max-width: 640px), (hover: none)` 下隐藏 `.field kbd`，不加关闭按钮）**
- `SearchPanel.astro` `<style>` 末尾加：
  ```css
  @media (max-width: 640px), (hover: none) {
    .field kbd { display: none; }
  }
  ```
  - 条件同时覆盖「窄窗口」与「无 hover 设备」，与 ISSUE-003 的 `hover:none` 语言一致（不需要 `(pointer: coarse)`）；只隐藏 `kbd`，`.field` 的 padding/gap、放大镜、input 不变。
  - **不加额外关闭按钮**：手机点遮罩 / 点搜索触发按钮可关闭，`input type=search` 自带清空；`kbd` 本就不承载交互。`Esc` 的 `keydown` 关闭逻辑不动；≥641 桌面鼠标窗口仍保留 `Esc` 提示。

**验收点**
- [ ] 375×812（亮/暗）打开搜索面板：`kbd` computed `display === 'none'`（不可见、不占位），输入框宽度不被挤压；桌面 1280×900 仍显示 `Esc` 键样式；768 触屏（`hover:none`）同样隐藏。
- [ ] 桌面按 `Esc` 仍关闭面板；手机点遮罩仍关闭；搜索/键盘上下/Enter/Tab 焦点陷阱无回归（沿用 ISSUE-002 已验收项）。

---

### P3-4 · 768 头像卡拉成 728px 偏空

**现状**：`layout.css:372-394` `@media (max-width: 960px)` 把 `.sidebar` 设成 `display: contents`，`.sidebar > .widget-profile` 成为单列网格的整宽项（768 下 728px），内容只是居中头像+名字，显得空。

**修复方向（设计师口径定稿：≤960 限宽 `max-width: 420px` 居中，不做横排）**
- `layout.css` 的 `@media (max-width: 960px)` 块内，`.sidebar > .widget-profile`（现有 `order:-1` 处）加：
  ```css
  .sidebar > .widget-profile {
    order: -1;
    width: 100%;
    max-width: 420px;
    margin-inline: auto;
    /* 若 grid 对齐不生效再加 justify-self: center; */
  }
  ```
- 其它侧栏卡片仍整宽（不改 `display: contents`/`order` 逻辑）；≤640 手机卡片宽 343 < 420 自然不变；≥961 桌面侧栏 260px 不变；卡内 padding/头像/链接居中样式全部不动。

**验收点**
- [ ] 768×1024 任意侧栏页（`/`、`/blog/`）：`.widget-profile` `rect.width ≤ 420px` 且水平居中（左右边距相等 ±2px）；不再拉成 ~728px 空卡；头像/名字/社交图标排版正常（设计师看截图）。
- [ ] 375×812：`.widget-profile` 宽度与修前一致（约 343px），无横向溢出。
- [ ] 1280×900：侧栏 `.widget-profile` 仍 ~260px 列宽，与修前一致；其它 sidebar widget 宽度/顺序不变。

---

### P3-5 · 写死时长/圆角 → `--dur-fast` / `--radius-*` 令牌 + 守卫

**现状（已 grep）**
- 时长：`0.15s` 出现在 `ContactCard.astro:143,164`、`FriendInfoCode.astro:146-147,167`、`pages/blog/[...slug].astro:197,238,277`、`pages/categories/index.astro:37`、`pages/series/index.astro:43`、`styles/base.css:202`、`styles/layout.css:321`；`0.2s` 出现在 `FloatingActions.astro:68`、`FriendApply.astro:101`、`Toc.astro:133`、`styles/base.css:18`（均写死 `ease`，未走 `--dur/--ease`）。
- 圆角：`border-radius` 写死 `8px` / `10px` / `12px` / `14px` 共 21 处、分布在 14 个文件（`ContactCard`、`FriendApply`、`FriendInfoCode`、`FriendLinks`、`SearchPanel`、`Toc`、`widgets/*`、`archive.astro`、`base.css`、`layout.css`）；`12` / `16` 已有令牌 `--radius` / `--radius-card`，`8/10/14` 无令牌。

**修复方向**
1. `src/styles/tokens.css` `:root` 的 `--radius` / `--dur` 附近新增（只加 `:root` 即可，亮暗相同；`--dur` 220ms、`--radius` 12px、`--radius-card` 16px、`--ease` 原值保留）：
   ```css
   --dur-fast: 150ms;
   --dur: 220ms;       /* 既有，作 base */
   --dur-slow: 320ms;

   --radius-xs: 4px;
   --radius-sm: 8px;
   --radius-md: 10px;
   --radius: 12px;       /* 既有，保留原名 */
   --radius-card: 16px;  /* 既有，保留原名 */
   --radius-pill: 999px;
   ```
2. **迁移映射**（`src/**/*.css` 与 `src/**/*.astro`，排除 `src/vendor/`、`tokens.css` 定义处；只迁 `transition`，不改 `animation`/`keyframes` 时长，`prefers-reduced-motion` 的 `0.01ms` 覆盖保留）：
   - 时长：`0.15s` → `var(--dur-fast)`（同值 150ms）；`0.12s`（`base.css` `.btn:active` 缩放）→ `var(--dur-fast)`；`0.2s`（body 主题过渡、FloatingActions、FriendApply、Toc 的 color、ContactCard、FriendInfoCode 等）→ `var(--dur)`（220ms，+20ms 可忽略）；`0.32s cubic-bezier(0.22, 1, 0.36, 1)`（`Toc.astro:133`）→ `var(--dur-slow) var(--ease)`；迁移行的 `ease` 关键词统一改 `var(--ease)`。
   - `FloatingActions.astro:68` 的 `transition: all 0.2s ease` 顺手把 `all` 收成实际属性（`background, color, box-shadow, translate`；若实现动画用 `transform` 则按实际列），时长用 `var(--dur) var(--ease)`。
   - 圆角：`8px` → `var(--radius-sm)`；`10px` → `var(--radius-md)`；`layout.css` 的裸 `12px` → `var(--radius)`；`FriendLinks.astro` 14px 卡 → `var(--radius-card)`（全站卡片统一 16，差 2px 不可察）；`7px`（`.fmt-tab`/`.fmt-copy`）→ `var(--radius-sm)`；`6px`（FeaturedPosts 序号）→ `var(--radius-xs)`；`5px`（kbd / 行内 code）→ `var(--radius-xs)`；`4px`（base `:focus-visible`）→ `var(--radius-xs)`；`2px`（section-title 短杠）→ `var(--radius-xs)`；复合值 `0 8px 8px 0` → `0 var(--radius-sm) var(--radius-sm) 0`；**全部 `999px` → `var(--radius-pill)`**（含 `comments.css` 的 `!important`：`border-radius: var(--radius-pill) !important;`；Hero、PostCard、UptimeBar、ModelWidget 等全部）。
   - 保留：`50%` 圆形、`inherit`、`0`、已有 `var(--radius)` / `var(--radius-card)`；不新增其它语义圆角；0 轴混合里的 `0` 不 token 化。
   - 不改 `animation-delay` 的 `ms` 写值（motion.css 的 80/160/…ms、archive 的 40ms 属序列编排，不在时长令牌范围）；不改 Hero 的 `0.7s/1s/2.2s` 等 animation 时长。
3. **守卫（新 `src/styles/tokens-usage.test.ts`，带自检；不碰既有 `tokens.test.ts`）**：
   - 读 `tokens.css` `:root` 块，断言新令牌值：`--dur-fast: 150ms`、`--dur-slow: 320ms`、`--radius-xs: 4px`、`--radius-sm: 8px`、`--radius-md: 10px`、`--radius-pill: 999px`（并确认 `--dur: 220ms`、`--radius: 12px`、`--radius-card: 16px` 仍在）。
   - 源扫描 `src/**/*.css` + `src/**/*.astro`（排除 `src/styles/tokens.css`、`src/vendor/**`、`*.test.ts`，**去注释**、并剔除 `@media (prefers-reduced-motion: reduce)` 块）：
     - `transition` / `transition-duration` 声明里不得出现裸的时长写值 `\d+(\.\d+)?m?s`（必须走 `var(--dur*)`）；
     - `border-radius` 值里不得出现裸的 `\d+px`（只允许 `var(...)` / `50%` / `inherit` / `0`）；
   - **自检**：样本 `.x{transition: color 0.15s ease}`、`.x{border-radius: 10px}`、`.x{border-radius: 999px}` 必须判违规；`transition: color var(--dur-fast) var(--ease)` 与 `border-radius: var(--radius-sm)` 必须通过；扫描到的文件数 > 0。
   - 确认 `var(--dur-fast)`、`var(--dur-slow)`、`var(--radius-xs)`、`var(--radius-sm)`、`var(--radius-md)`、`var(--radius-pill)` 在仓库里至少各有 1 处引用（防死令牌）。

**验收点**
- [ ] `npm test`：`tokens-usage.test.ts` 绿 + 自检在；临时把任一文件改回 `0.15s` 或 `border-radius: 10px` 或 `border-radius: 999px` 跑该测试必须红（测完还原）；`tokens.test.ts` 原有「引用不存在的令牌」等用例仍绿。
- [ ] 源码 grep：`git grep -nE "transition[^;]*[0-9]+(\.[0-9]+)?m?s" -- 'src/**/*.css' 'src/**/*.astro' ':!src/styles/tokens.css' ':!src/vendor/**'` 0 命中（`prefers-reduced-motion` 的 `0.01ms` 除外）；`git grep -nE "border-radius:\s*[^;]*[0-9]+px" -- 'src/**/*.css' 'src/**/*.astro' ':!src/styles/tokens.css' ':!src/vendor/**'` 0 命中（`999px` 也须换成 `var(--radius-pill)`）。
- [ ] 新令牌在 `tokens.css` 有定义、在源码里有引用；换令牌后组件 hover/过渡/圆角视觉与修前一致（差值仅 0.12s/0.15s→150ms、0.2s→220ms、0.32s→320ms 的毫秒级；亮/暗截图无回归；设计师确认）；`FloatingActions` 不再用 `transition: all`。
- [ ] 原有功能/交互（卡片 hover、按钮、搜索、桌宠面板、评论样式、页脚等）无回归；`npm run build` 33 页、`npm run check` 0 errors。

---

### P3-6 · 全站无 skip link

**现状**：`src/layouts/BaseLayout.astro:76-78` `<body>` 后直接是 `<Header>`，键盘用户每页要先 Tab 过顶栏品牌 + 导航 + 搜索等才能到正文。正文目标已存在：`<div class="page" id="content">`（`BaseLayout.astro:83`，Hero 向下箭头也锚它）。

**修复方向（设计师口径定稿：左上角胶囊 skip link + 激活后聚焦 `#content`）**
1. `BaseLayout.astro`：
   - `<body>` 内第一行（在 `<Header>` 之前）插：
     ```html
     <a class="skip-link" href="#content">跳到正文</a>
     ```
   - `<div class="page" id="content">` 加 `tabindex="-1"`（可编程聚焦落点，不进入 Tab 顺序；`scroll-padding-top: 76px` 锚点偏移沿用）。
2. `src/styles/base.css`（工具区）：
   ```css
   /* 键盘 skip link：默认移出视口；聚焦时显形为左上角胶囊 */
   .skip-link {
     position: fixed;
     left: 8px;
     top: 8px;
     z-index: 130;                  /* 高于搜索遮罩 100（设计师口径） */
     padding: 10px 16px;
     border-radius: var(--radius-pill);
     background: var(--card);
     color: var(--text);
     border: 1px solid var(--brand);
     box-shadow: var(--shadow-lift);
     font-size: 0.9rem;
     font-weight: 600;
     text-decoration: none;
     transform: translateY(-200%);
     transition: transform var(--dur-fast) var(--ease);
   }
   .skip-link:focus,
   .skip-link:focus-visible {
     transform: translateY(0);
     /* 必须同时在聚焦态声明胶囊圆角：base.css 后面还有全局 :focus-visible { border-radius: var(--radius-xs) }（同为 0,1,0 且更靠后），
        只写 .skip-link 的 border-radius 会在聚焦瞬间被它盖成 4px；这里用 (0,2,0) 权重压住 */
     border-radius: var(--radius-pill);
   }
   #content:focus { outline: none; }   /* 程序化聚焦正文容器时不画整页焦点框 */
   @media (prefers-reduced-motion: reduce) {
     .skip-link { transition: none; }
   }
   ```
   - 未聚焦时 `translateY(-200%)` 移出视口（不占布局、不可见、不拦点击）；Tab 聚焦时滑入左上角（`--card` 底、`--brand` 边、`--text` 字、胶囊 `--radius-pill`），焦点环沿用全局 2px `--link`；`--text` 对 `--card` ≥4.5（亮 15.8 / 暗 14.12）。
   - 激活（Enter/点击）：锚点 `#content` 收到焦点（`tabindex="-1"`），页面滚到正文（含 76px `scroll-padding` 偏移）；下一 Tab 进入 `#content` 内第一个可聚焦元素。
   - 滚动动画沿用 `html { scroll-behavior: smooth }`；reduced-motion 下 `transition: none`。
   - **聚焦态圆角坑（第 1 轮测试实测）**：`base.css` 全局 `:focus-visible { border-radius: var(--radius-xs) }`（4px）在 `.skip-link` 之后、同权重 (0,1,0)，会把聚焦时的胶囊压成 4px。修复：把 `border-radius: var(--radius-pill)` 写进 `.skip-link:focus, .skip-link:focus-visible`（权重 0,2,0，见上）；**不改全局 `:focus-visible` 的既有行为**（不影响全站其它元素焦点样式）。

**验收点**
- [ ] 键盘：从地址栏按第一次 `Tab`，焦点落在 `.skip-link`，`getBoundingClientRect()` 在视口内（`top ≥ 0 && left ≥ 0 && bottom ≤ innerHeight && right ≤ innerWidth`），可见焦点环（2px `--link`）；未聚焦时 rect 在视口外（`bottom <= 0`）且不占布局、不引发 CLS。
- [ ] 按 `Enter` 激活：`location.hash === '#content'`、`document.activeElement === #content`，页面滚到正文（`#content` 顶部进入视口，含 76px scroll-padding 偏移）；再按 `Tab` 焦点落在 `#content` 内的第一个可聚焦元素（文章链接/侧栏链接等），不再回到顶栏导航。
- [ ] 首页（带 Hero）、文章页、`/friends/`、`/404`：`.skip-link` 均存在且是 `<body>` 首个子元素、文本「跳到正文」、`href="#content"`、目标元素存在且带 `tabindex="-1"`；375×812 同样可聚焦、不溢出。
- [ ] 视觉：`--card` 底、`--brand` 边、`--text` 字、胶囊圆角（`var(--radius-pill)`）、`--shadow-lift`，亮/暗主题对比正常（设计师确认）；未聚焦时不遮挡页面内容/不出现横条；`z-index: 130` 高于搜索遮罩 100；**聚焦态 computed `border-radius` 必须 = `999px`（`var(--radius-pill)`），不得被全局 `:focus-visible` 的 `var(--radius-xs)` 覆盖成 4px**。
- [ ] 源码守卫（可并入 `tokens-usage.test.ts` 源扫描或 `tokens.test.ts`）：`BaseLayout.astro` 中 `skip-link` 锚点在 `<Header` 之前且 `href="#content"`、`#content` 带 `tabindex="-1"`；`base.css` 有 `.skip-link` 与 `:focus` 规则，且 `.skip-link:focus`（或 `:focus-visible`）规则内含 `border-radius: var(--radius-pill)`（防被全局 `:focus-visible` 盖掉回退）；旧写法样本（无 skip-link / 聚焦规则缺 pill 圆角）判违规。`tokens-usage.test.ts` 反证：临时删掉聚焦规则的 `border-radius` → 该断言红（测完还原）。

---

### 合入前统一验收（测试工程师按此复核）
- [ ] 门禁：`npm test`（原 190 + 新 `tokens-usage.test.ts` 等，全过）、`npm run build`（33 页）、`npm run check`（0 errors）；HC-1：改动文件无裸色值（新样式全走令牌）。
- [ ] 改动面：P3-1～P3-6 列出的组件/样式文件 + 新测试（+ `docs/`）；`consts.ts`、`astro.config.mjs` 未改；依赖未动。
- [ ] P3-1～P3-6 勾选项逐条截图过（1280×900 / 768×1024 / 375×812，亮/暗）；设计师确认 `.uptime`、头像卡、友链触控、搜索面板、skip link 观感。
- [ ] 回归：既有 Hero/桌宠/搜索/评论/表格（ISSUE-002/003/004）行为不变；`npm test` 原有用例不改。
- [ ] 设计师口径若在实现中调整，回写本页并同步测试计划。
