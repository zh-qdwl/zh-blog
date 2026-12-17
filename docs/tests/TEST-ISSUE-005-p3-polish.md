---
id: TEST-ISSUE-005
title: ISSUE-005 P3 收口（uptime / 友链触控 / 搜索 Esc / 768 头像卡 / 令牌 / skip link）· 测试计划
status: passed
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
各仓 commit: my-blog@e30076c（分支 fix/ISSUE-005-p3-polish；含 P3-6 聚焦圆角返修）
来源引用:
  - docs/issues/ISSUE-005-p3-polish.md（含架构师 cb00fe0「修复方向与验收点」）
---

# TEST-ISSUE-005 · ISSUE-005 测试计划

## 范围

ISSUE-005（设计师整站评估 P3 收口）的 6 条：**P3-1** `.uptime` 撑满空胶囊；**P3-2** `/friends/` 触控目标/页脚链接偏矮；**P3-3** 手机搜索仍显示 `Esc`；**P3-4** 768 头像卡拉成 728px；**P3-5** 组件写死时长/圆角未走令牌；**P3-6** 全站无 skip link。
判据 = `docs/issues/ISSUE-005-p3-polish.md`「修复方向与验收点」（架构师 cb00fe0）+ 设计师 PR #8 口径；默认方案：P3-1 `fit-content` 居中胶囊；P3-2 ≤640 最小 40×40；P3-3 `≤640` 或 `(hover:none)` 隐藏 kbd；P3-4 768 限宽 420 居中；P3-5 `--dur-fast/--dur-slow` + `--radius-xs/sm/md/pill`（无 `--radius-lg`）+ `tokens-usage.test.ts`；P3-6 body 首子元素 `.skip-link` 跳 `#content`（z-index 130、`:focus` 显形、`#content` `tabindex=-1` 激活后聚焦）。
不纳入：`.pet-current` aria-live（ISSUE-003 已做）、REQ-001 loading/error 兜底、换 Hero 图；圆角 2/4/5/6/7px、999px、50% 不令牌化（8/10/14 才是本次口径，12/16 已有 `--radius`/`--radius-card`）。

## 修前基线（分支 fix/ISSUE-005-p3-polish @ 5a3aabe，基于 master 8596319）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-005`，Node v24.23.0 / npm 11.13.0；`npm ci` 成功。
- 门禁：`npm test` **13 文件 / 190 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- 线上基线（生产 https://blog.zhgyx.dpdns.org/，master 8596319；证据 `~/.config/alma/scratch/issue005-baseline/`）：
  - **P3-1**：1280 首页 `.uptime` 宽 **868px**（= 父容器 868，flex center，高 46）。截图 `P3-1-uptime-1280.png`。
  - **P3-2**：375 `/friends/`：`.fmt-tab` **54×26 / 76×26 / 56×28**，`.fmt-copy` **52×29**，页脚链接高 **24**（RSS 23×24）。截图 `P3-2-friends-375.png`。
  - **P3-3**：375 搜索面板 `kbd`（Esc）`display:block` 可见 33×26（1280 亦可见）。截图 `P3-3-search-375.png`。
  - **P3-4**：768×1024 首页 `.widget-profile` 宽 **728px**（单列撑满），高 283。截图 `P3-4-profile-768.png`。
  - **P3-5**：`0.15s|0.2s|border-radius:(8|10|12|14|16)px` grep **36 处命中**。
  - **P3-6**：无 skip link；首页首次 Tab 聚焦 `a.nav-brand`（HOWARD）；`#content` 仅 hero 内 `.hero-down`。

## 用例

前置说明：本项目无独立镜像/容器部署；页面项在本机分支 worktree 用 `npm run dev` 真 Chrome 实测并截图（1280×900、768×1024、375×812，亮/暗，必要时触屏模拟）；线上复核前置为合入 master 后生产自动部署完成。
**向 DevOps 的环境需求：0 条**；**向负责人预告的真人陪测项：0 条**（观感看 PR 截图，设计师确认）。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| P3-1 | `.uptime` 胶囊按内容收紧（P3-1，设计师口径：fit-content 胶囊、不做分格数据卡） | 无 | 1280×900 首页亮/暗：量 `.uptime` rect 宽/高、卡中心与父容器中心偏差、`margin-bottom`、父容器宽；375×812：宽 ≤ 容器、`scrollWidth<=innerWidth`、不裁切、秒位每秒变化（等 1.2s 对比数字）；查 `.dot`/文字 `--text-soft`/数字 `--link`/`tabular-nums` 未改、无新增动效；截图 | 1280 `.uptime` 宽 **≤340px**（设计师实测 295×46；修前 868）居中（卡中心≈父容器中心 ±2px）、下边距 24px；375 宽 ≤343（实测 295×46）、无溢出、数字仍每秒更新；不做数据卡/不加动效；配色数字样式沿用 | ✅ 通过（第 1 轮） |
| P3-2 | `/friends/` 与页脚触控目标 ≥40×40（P3-2） | 无 | 375×812 `/friends/`：逐个量 `.fmt-tab`（3，padding 0 12px、min-height 40）、`.fmt-copy`（padding 0 12px）rect，查 `.fmt-tabs` 的 `align-items:center` 与 `gap:4px` 未改；点三个 tab 切换、点复制（逻辑不回归）；页面 375 任意页量 `.footer-links a, .footer-social a` 宽高（padding 0 4px、min 40）与相邻中心距、`.footer-links/.footer-social` gap 16；1280 量 `.fmt-tab/.fmt-copy` 尺寸与页脚外观；亮/暗截图 | 375 `.fmt-tab`/`.fmt-copy` 全部 `h≥40 && w≥40`（约 54/80/60 / 50 宽）、不缩字号、不换行溢出、一行放得下；`.fmt-tabs` gap 4 / 居中不改；375 页脚每链接 `w≥40 && h≥40`、可点不重叠、页脚 gap 16；1280 桌面尺寸与修前一致（54×26 / 52×31 级） | ✅ 通过（第 1 轮） |
| P3-3 | 手机/触屏搜索隐藏 `Esc`（P3-3，口径：`(max-width:640px), (hover:none)` 隐藏 `.field kbd`、不加关闭按钮） | 无 | 375×812 亮/暗、768触屏（`hover:none`）、1280×900 打开搜索面板：查 `.field kbd` computed `display`/是否占位、`.field` padding/gap、放大镜与输入框宽度；375 点遮罩/搜索触发按钮关闭；1280 按 Esc 关闭；搜索上下键/Enter/Tab 焦点陷阱回归；确认无新增关闭按钮；截图 | 375 亮/暗及 768 触屏 `.field kbd display:none`、不占位、`.field` padding/gap 与 input 不变；1280 仍显示 Esc 提示；无额外关闭按钮；桌面 Esc 可关、手机点遮罩可关；搜索交互无回归 | ✅ 通过（第 1 轮） |
| P3-4 | 768 头像卡限宽 420 居中（P3-4） | 无 | 768×1024 `/`、`/blog/`：量 `.widget-profile` 宽、左右边距（居中偏差）、与其它 widget 顺序/宽度；375：宽 ~343 无溢出；1280：侧栏 `.widget-profile` ~260 与修前一致；亮/暗截图 | 768 `.widget-profile` `width ≤ 420px` 且水平居中（左右差 ±2px），不再 728px；头像/名字/社交排版正常；375 宽 ~343 不变；1280 侧栏 ~260 不变；其它 widget 无错位 | ✅ 通过（第 1 轮） |
| P3-5 | 时长/圆角令牌化 + `tokens-usage.test.ts` 守卫（P3-5，设计师定稿清单） | 无 | ① `tokens.css :root` 查 `--dur-fast:150ms`、`--dur-slow:320ms`、`--radius-xs:4px`、`--radius-sm:8px`、`--radius-md:10px`、`--radius-pill:999px` 存在，且 `--dur:220ms`、`--radius:12px`、`--radius-card:16px`、`--ease` 保留（**无 `--radius-lg`**）；② `npm test` 看 `tokens-usage.test.ts`：去注释并剔除 prefers-reduced-motion 块后扫 `src/**/*.css`+`.astro`（排除 tokens.css/vendor）——`transition`/`transition-duration` 声明不得有裸时长 `\d+(\.\d+)?m?s`、`border-radius` 值不得有裸 `\d+px`（只允许 var/50%/inherit/0，999 也须 token）；自检旧样本 `0.15s`/`10px`/`999px` 必红、新写法通过、扫描文件数 >0、6 枚新令牌各有 ≥1 引用；③ **反证**：临时改回 `0.15s` 或 `border-radius: 10px`/`999px` → 测试红，还原绿；④ 验收点两条 grep（排除 tokens.css/vendor）0 命中（reduced-motion 的 0.01ms 除外）；⑤ 迁移核对：0.15s/0.12s→var(--dur-fast)、0.2s→var(--dur)、0.32s+bezier→var(--dur-slow) var(--ease)、ease→var(--ease)、FloatingActions 不用 `transition: all`；8→radius-sm、10→radius-md、12→radius、14→radius-card、7→radius-sm、6/5/4/2→radius-xs、999→radius-pill（含 comments.css 的 !important）；动画/序列 delay 不改；⑥ 亮/暗关键组件圆角/过渡 computed 与修前等值或仅毫秒级差；`tokens.test.ts` 原用例仍绿 | 令牌定义（含 xs/sm/md/pill/slow、无 lg）+引用齐全；`tokens-usage.test.ts` 绿且自检/反证有效；transition 裸时长与 border-radius 裸 px 0 命中；FloatingActions 无 `all`；视觉/过渡无回退；原 190+ 测试全过 | ✅ 通过（第 1 轮） |
| P3-6 | skip link 全站首 Tab 可达（P3-6，设计师口径：胶囊 + z 130 + `:focus` + 激活聚焦 `#content`） | 无 | 1280×900 首页/文章页/`/friends/`/404：① 未聚焦量 `.skip-link` rect 在视口外（`bottom<=0`）且不占布局；② 加载后首次 Tab → 焦点 `.skip-link`，rect 在视口内、焦点环 2px `--link`；③ Enter → `location.hash === '#content'`、**`document.activeElement === #content`**、`#content` 顶部进入视口（含 76px 偏移）；再 Tab → 落在 `#content` 内首个可聚焦元素；④ `.skip-link` 是 `<body>` 首子元素、文本「跳到正文」、`href="#content"`、目标 `#content` 存在且带 `tabindex="-1"`；⑤ 样式：`--card` 底 / `--brand` 边 / `--text` 字 / `var(--radius-pill)` 胶囊 / `--shadow-lift`、`z-index: 130`（> 搜索 100）、显形规则用 `.skip-link:focus`、`#content:focus { outline:none }`；375 同样可聚焦不溢出；⑥ 源码守卫（`BaseLayout.astro` skip-link 在 `<Header` 之前 + `#content` 带 `tabindex="-1"`、`base.css` 有 `.skip-link` 与 `:focus`、旧样本无 skip-link 判违规）；亮/暗截图 | 首 Tab 聚焦 skip link 可见（聚焦环 2px --link）；未聚焦移出视口不占位；Enter 后 hash=#content 且 activeElement===#content，后续 Tab 进正文；首页/文章/friends/404 均有且为 body 首子元素、目标带 tabindex=-1；z 130、胶囊 radius-pill、:focus 显形；375 可用无溢出；守卫有效 | ✅ 通过（第 2 轮：e30076c 聚焦态 `border-radius` 999px 胶囊；第 1 轮 4px 不通过记录见结果） |
| R-1 | 既有交互/页面回归冒烟 | 无 | 1280 首页：搜索开/Esc 关、桌宠悬停面板、Hero 位置/底托；375 首页无横向滚动；`/blog/`、`/series/`、`/friends/` 200 正常；`npm test` 原 190 条全过 | 既有验收行为（REQ-001/ISSUE-002/003/004）无退步 | ✅ 通过（第 1 轮） |
| G1 | 三件门禁与改动面 | 无 | 分支上跑 `npm test`、`npm run build`、`npm run check`；`git diff --name-only 8596319..HEAD` 核对改动清单（P3-1～P3-6 列出文件 + 新 `tokens-usage.test.ts` + docs；`consts.ts`/`astro.config.mjs`/依赖未动）；HC-1 起手式扫改动文件无裸色值 | `npm test` 全过（原 190 + 新守卫）；`npm run build` 33 页；`npm run check` 0 errors；改动面一致；HC-1 通过 | ✅ 通过（第 1 轮） |
| G2 | 合入后线上复核 | 环境:合入 master 后生产自动部署 | 合入并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：P3-1（1280 `.uptime` 宽）、P3-2（375 `/friends/` 触控目标与页脚）、P3-3（375 搜索隐藏 kbd / 1280 显示）、P3-4（768 头像卡宽）、P3-6（首 Tab skip link），截图留证 | 线上与本地一致；零 pageerror / 无新增 console error | 待合入后复核 |

## 结果 · 第 1 轮（分支 fix/ISSUE-005-p3-polish @ d4f6f47，本机）— ❌ 测试不通过

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-005`（Node v24.23.0 / npm 11.13.0）；无登录项（身份：无）；视口 1280×900 / 768×1024（触屏 & 鼠标）/ 375×812，亮/暗。
- `npm ci`：成功
- `npm test`：**14 个文件 / 197 通过 / 0 失败**（原 190 + `tokens-usage.test.ts` 7）
- `npm run build`：**通过，33 页**
- `npm run check`：**退出 0，0 errors / 0 warnings / 8 hints**
- 改动面：`git diff --name-only 8596319..d4f6f47` = 组件/样式/布局/P3 相关文件 + 新 `src/styles/tokens-usage.test.ts` + docs 2 份；`consts.ts`/`astro.config.mjs`/`package.json`/锁文件无 diff；新增行裸色值 0（HC-1）；grep `transition` 裸时长仅剩 `motion.css` 的 `prefers-reduced-motion` `0.01ms`（允许），`border-radius` 裸 px 0 命中。
- 证据：`~/.config/alma/scratch/issue005-evidence/`（10 张截图 + `results.json`）

逐条结果：
- **P3-1 ✅** 1280 亮/暗：`.uptime` **295×46**（修前 868）、卡中心差 0、`margin-bottom:24px`、`.dot` 7px、`--text-soft` / `--link` / `tabular-nums` 未改；375：295×46 居中、无溢出、数字 1.3s 内变化（秒位 18→19）。截图 `P3-1-uptime-{1280,375}-light.png`。
- **P3-2 ✅** 375 `/friends/`：`.fmt-tab` **60×40 / 82×40 / 62×40**（padding `0 12px`、字号 12.16px）、`.fmt-copy` **52×40**；`.fmt-tabs` gap `4px` / align center、行宽 343 无溢出；三个 tab 依次点击 `is-active` 切换、复制文字 `复制`→`已复制`；页脚链接全部 `≥40×40`（归档/分类/标签/RSS 40×40、GitHub 52×40、Email 41×40）、gap 16、无横向溢出；1280 桌面与修前生产完全一致（62×27 / 85×27 / 64×29、copy 52×29、footer 24）。截图 `P3-2-friends-375-{light,dark}.png`。
- **P3-3 ✅** 375 亮/暗与 768 触屏：`.field kbd` `display:none`、rects 0；1280 `display:block` 1 rect；`.field` padding `14px 16px` / gap 10px 不变；375 点遮罩关闭、1280 Esc 关闭；overlay 内无新增按钮（0 个）。截图 `P3-3-search-{375,768-touch,1280}.png`。
- **P3-4 ✅** 768 `/` 与 `/blog/`：`.widget-profile` **420px**、左 174 / 右 174（centerDiff 0）、maxWidth 420px，其它 widget 仍 728px；375 宽 343；1280 宽 260。截图 `P3-4-profile-768.png`。
- **P3-5 ✅** `tokens.css` 定义 `--dur-fast:150ms` / `--dur-slow:320ms` / `--radius-xs:4px` / `--radius-sm:8px` / `--radius-md:10px` / `--radius-pill:999px`（无 `--radius-lg`；`--dur 220ms` / `--radius 12px` / `--radius-card 16px` 保留）；`tokens-usage.test.ts` 7 条通过；反证：临时把 `.uptime` 的 `var(--radius-pill)` 改回 `999px` → 1 failed / 6 passed，还原 7 passed；两条 grep（排除 tokens.css/vendor）transition 裸时长仅 reduced-motion 0.01ms、border-radius 裸 px 0；`FloatingActions` 不再 `transition: all`。
- **P3-6 ❌ 不通过**（行为项全过，**视觉胶囊圆角不符**）：首页/文章页/`/friends/`/404 的 `.skip-link` 均为 `body` 首子元素、文本「跳到正文」、`href="#content"`、目标 `#content` 带 `tabindex="-1"`；未聚焦 rect bottom -38（视口外）；首 Tab 焦点 `.skip-link`、视口内 [8,8,92,46]、焦点环 `solid 2px rgb(3,105,161)`、bg `--card`、border `--brand`、z 130、transition 0.15s；Enter 后 hash `#content`、`document.activeElement === #content`、contentTop 76、`:focus` outline none、scrollY 856；再 Tab 落在 `#content` 内（非 header）；375 可聚焦不溢出；暗色 card/text/border 正常。**但聚焦时 computed `border-radius` = `4px`（应为 `var(--radius-pill)` = 999px 胶囊）**：全局 `:focus-visible { border-radius: var(--radius-xs); }`（`src/styles/base.css:90-94`）在 `.skip-link`（`base.css:30-47`）之后、同权重覆盖了胶囊圆角。定位：`src/styles/base.css` `.skip-link` / `:focus-visible`。
- **R-1 ✅** 搜索遮罩开（z 100）/Esc 关；桌宠 hover 面板 open / gap 10 / z 90；Hero body topRel 0.76；`/blog/`、`/series/`、`/friends/` 200 正常。
- **G1 ✅** 三件门禁全过；改动面一致；`consts.ts`/`astro.config.mjs`/依赖未动；HC-1 无裸色值。
- **G2**：待换版后线上复核。

**通过率：7 / 8（可执行条；P3-6 不通过），无被阻塞用例；不通过项归 `my-blog` 前端工程师（`src/styles/base.css` 聚焦态圆角），其余 7 条通过。**

## 结果 · 第 2 轮（P3-6 返修，分支 fix/ISSUE-005-p3-polish @ e30076c）— ✅ 通过

- 返修改动：`d4f6f47..e30076c` = `src/styles/base.css`（`.skip-link:focus, .skip-link:focus-visible { transform: translateY(0); border-radius: var(--radius-pill); }`，权重 (0,2,0) 压过全局 `:focus-visible` (0,1,0)）+ `src/styles/tokens-usage.test.ts`（`skipFocusRuleViolations` 守卫 + 自检）+ docs；其余代码未动。
- 门禁（e30076c）：`npm test` **14 文件 / 198 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**；**反证**：临时删聚焦规则里的 `border-radius: var(--radius-pill)` → `tokens-usage.test.ts` **1 failed / 7 passed**，还原后 8 passed。
- **P3-6 复测（真 Chrome）**：
  - 首页/文章页/`/friends/`/404：`.skip-link` 仍为 body 首子元素、文本「跳到正文」、`href="#content"`、`#content tabindex=-1`；未聚焦 `bottom -38`、圆角 `999px`。
  - 首 Tab 聚焦：视口内、**computed `border-radius: 999px` / borderTopLeft `999px`**（原 4px 已修）；焦点环 `solid 2px rgb(3,105,161)`、z 130、bg `--card`、border `rgb(56,189,248)`、transition 0.15s。
  - 首页 Enter → hash `#content`、`activeElement=#content`、contentTop 76、outline none；下一 Tab 落 `#content` 内 `A`（非 header）。
  - 暗色 1280：radius `999px`、bg `rgb(17,26,43)` / color `rgb(226,232,240)` / border `rgb(56,189,248)` / z 130；375：聚焦可见、radius `999px`、`scrollWidth 375 == innerWidth`。
  - 截图 `P3-6-r2-skiplink-focused-1280.png`（证据 `results-p36-r2.json`）。
- **通过率：8 / 8 可执行条全过（P3-1～P3-6、R-1、G1）；G2 为合入后线上复核项，待执行。**

## 未覆盖 / 风险

- 口径以架构师 cb00fe0 验收点 + 设计师定稿（87d7038：P3-1 fit-content 胶囊、P3-2 40×40 + padding 0 12/0 4 + gap 4 不变、P3-3 `(max-width:640px),(hover:none)` 隐藏 `.field kbd` 不加关闭按钮、P3-4 420 居中、P3-5 xs/sm/md/pill/slow 令牌清单无 lg、P3-6 z 130 + 胶囊 + `:focus` + 激活聚焦 `#content`）为准；若设计师再换数值/方案，按「换数值、底线不变」更新本计划并同步。
- 触控目标按实际 rect 量（等效命中区若用伪元素扩展，另按口径核）；页脚竖排高度增加属可接受。
- P3-5 grep 需排除 `src/vendor/`、`src/styles/tokens.css` 并去注释/剔除 prefers-reduced-motion 块；transition 裸时长与 border-radius 裸 px（含 999）均需 0 命中；`animation` 与序列 delay ms（motion/archive）不在本批替换范围。
- skip link：验收点为 Enter 后 `document.activeElement === #content`（`#content` 带 `tabindex="-1"`，`#content:focus{outline:none}`），用 Chromium 实测 `location.hash` + activeElement + 下一次 Tab 落点为准。
- 线上复核在合入自动部署后执行，执行前确认线上已是新构建。
