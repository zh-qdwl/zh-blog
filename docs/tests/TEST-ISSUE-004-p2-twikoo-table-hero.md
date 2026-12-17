---
id: TEST-ISSUE-004
title: ISSUE-004 Twikoo 评论区 / 移动端表格 / Hero 文案构图 · 测试计划与报告
status: passed
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
各仓 commit: my-blog@542760a（分支 fix/ISSUE-004-p2-twikoo-table-hero；含 T2-2 返修 table-layout: fixed）
来源引用:
  - docs/issues/ISSUE-004-p2-twikoo-table-hero.md（含架构师 87ca719「修复方向与验收点」）
---

# TEST-ISSUE-004 · ISSUE-004 测试计划

## 范围

ISSUE-004 的三条 P2：**T1** Twikoo 评论区控件圆角/按钮形态/页脚对比度；**T2** 手机端文章表格挤压（默认横向滚动容器，rehype 插件）；**T3** Hero 文案压在人物脸部（构图：下移到画面下三分之一）。
判据 = `docs/issues/ISSUE-004-p2-twikoo-table-hero.md`「修复方向与验收点」（架构师 87ca719）+ 设计师 PR #7 口径（数值可换、验收底线不变）。
回归基线：REQ-001 / ISSUE-002 / ISSUE-003 已验收行为不退步（Hero 亮暗 tint/底托/对比度合同、桌宠、搜索、404 等）。
不纳入：T3 换底图 / `HERO_FOCUS` / `HERO_TONE` / `HERO_IMAGE` 变更；T1 改 Twikoo 版本/后端；其它 P3。

## 修前基线（分支 fix/ISSUE-004-p2-twikoo-table-hero @ 742789c，基于 master a5553d1）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-004`，Node v24.23.0 / npm 11.13.0；`npm ci` 成功。
- 门禁：`npm test` **11 文件 / 178 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- **T1 线上基线**（`/blog/hello-world/` Twikoo 表单已渲染，评论列表 0 条；证据 `~/.config/alma/scratch/issue004-baseline/`）：
  - 输入框/文本域 `border-radius: 12px`、bg `rgb(255,255,255)`、border `rgb(227,232,239)`。
  - `.el-input-group__prepend`：`border-radius: 4px 0 0 4px`、bg `rgba(144,147,153,0.13)`、border `rgba(144,147,153,0.31)`（element-ui 默认灰，与 12px 圆角不搭）；相邻 `.el-input__inner` 仍 12px 四角。
  - `.tk-preview`：`border-radius: 3px`、灰底 `rgba(144,147,153,0.063)`；`.tk-send`：`border-radius: 999px`（同排两种形状，均 32px 高）。
  - 评论页脚 `.tk-time/.tk-extras/.tk-footer` 因 0 条评论未渲染；issue/设计师实测浅色 `#999` 对白底 **2.85:1**；`comments.css` 未覆盖 `.tk-footer`。截图 `T1-twikoo-1280.png`。
- **T2 线上基线**（375×812 `/blog/pocket-tools/`）：
  - 3 列表格吃满 `.prose` 宽 309px（表格 rect 宽 309，无横向滚动容器 `overflowX=false`）；列宽 **84 / 127 / 97px**。
  - 「OCR 图片转文字」单元格宽 84px、高 96px、**4 行**（字号 14.72px，每行约 2–4 字）；多个 td 4 行。截图 `T2-pokcet-tools-375.png`。
- **T3 线上基线**（首页）：
  - 1280×800：hero 800 高，`.hero-body` centerRel **0.5**、`.hero-type-wrap` centerRel **0.5**；375×812：hero 715 高、centerRel **0.5**（整块文案居中压图上人物脸部区域）。`.hero-body` `position: relative; top: 0; transform: none`。截图 `T3-hero-1280x800.png`、`T3-hero-375x812.png`。

## 用例

前置说明：本项目无独立镜像/容器部署；页面项在本机分支 worktree 用 `npm run dev` 真 Chrome 实测并截图（1280×900、1280×800、375×812，亮/暗）；Twikoo 为在线 CDN 脚本（评论数据当前 0 条，表单控件样式实测；页脚元信息对比度以 CSS 断言 + 有数据时补量）。线上复核前置为合入 master 后生产自动部署完成。
**向 DevOps 的环境需求：0 条**；**向负责人预告的真人陪测项：0 条**（视觉观感看 PR 截图由设计师确认）。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| T1-1 | Twikoo 输入组圆角配套（T1） | 无 | 打开有评论区页（`/blog/hello-world/`、`/guestbook/`，本机/线上 Twikoo 加载）：量 `.el-input-group__prepend` 的 `border-radius/background/border-color/color`，相邻 `.el-input__inner` 的 `border-radius`；亮/暗各一次；375px 看表单不溢出 | prepend `border-radius: 12px 0px 0px 12px`、bg `--bg-soft`（亮 `rgb(246,248,251)` / 暗 `rgb(19,28,46)`）、border `--border`、color `--text-soft`；相邻输入 `border-radius: 0px 12px 12px 0px` 拼成整圆角；375 表单不溢出 | ✅ 通过（第 1 轮） |
| T1-2 | 「预览」按钮统一胶囊 + 令牌（T1） | 无 | 量 `.tk-preview` computed `border-radius/background/border-color/color`，hover 后边框色；对比同排 `.tk-send`（999px、`--brand`/`--brand-ink` 不变）与 `.tk-send.is-disabled` 旧规则 | `.tk-preview` `border-radius: 999px`、bg `--bg-soft`、border `--border`、color `--text`；hover border `--brand`；与 `.tk-send` 同形状；禁用态仍走旧规则 | ✅ 通过（第 1 轮） |
| T1-3 | 评论区页脚/元信息对比度（T1） | 无 | ① `comments-css.test.ts` 断言核对；② 有评论数据时量 `.tk-footer` computed color 与页面/卡片底对比度；`.tk-time/.tk-extras` 仍 `--text-soft`；页脚内链接为 `--link`；③ 去注释后 `grep -n "#999\|#F5F7FA\|#DCDFE6" src/styles/comments.css` 0 命中；亮/暗截图 | `.tk-footer` color = `--text-soft`（亮 `rgb(91,107,127)` / 暗 `rgb(147,161,181)`），对底对比度亮 5.45 / 暗 6.64 ≥4.5；无 `#999/#F5F7FA/#DCDFE6` 残留（注释外）；链接 `--link` | ✅ 通过（第 1 轮） |
| T1-4 | `comments-css.test.ts` 守卫与反证（T1） | 无 | ① `npm test` 看新增守卫：posture（Twikoo 段每条声明 `!important`、每条选择器以 `.twikoo` 开头）、新规则存在性（prepend 圆角 / 相邻 input 右圆角 / tk-preview 999px+bg-soft / tk-footer text-soft）、无裸色值；自检样本（缺 `!important`、非 `.twikoo` 选择器、含 `#999` 判违规）；② **反证**：临时删掉任一新规则的 `!important` 跑 `npx vitest run src/styles/comments-css.test.ts` 必须红，还原后绿 | 守卫三类断言齐全、自检有效；对删 `!important`/旧写法敏感；`npm test` 全绿 | ✅ 通过（第 1 轮） |
| T1-5 | Twikoo 表单交互回归（T1） | 无 | 表单输入昵称/邮箱/网址/正文（字数计数变化）、点「预览」切换、发送禁用/可点态、聚焦输入框边框色；亮/暗、375 截图；确认 Twikoo 版本号未改 | 交互正常；聚焦边框 `--brand`；按钮禁用/可点态正常；布局无错位/溢出；不改 Twikoo 版本/结构/间距/字号 | ✅ 通过（第 1 轮） |
| T2-1 | 构建产物：表格被 `.table-scroll` 包裹（T2） | 无 | `npm run build` 后查含表格的文章 HTML（`pocket-tools`、`tmux-guide`、`gvm-go-version-manager`、`hello-world`）：`grep -c 'class="table-scroll"' dist/blog/pocket-tools/index.html`；查 wrapper 的 `tabindex="0"`、`role="region"`、`aria-label`；核对表头/单元格原样保留、无重复嵌套 | 产物中所有 `<table>` 均被 `<div class="table-scroll" tabindex="0" role="region" aria-label="…">` 包住（pocket-tools ≥1）；内部 thead/tbody/tr/th/td 原样；不重复包 | ✅ 通过（第 1 轮） |
| T2-2 | 375×812 表格可横滚、不再挤成 2–4 字/行（T2） | 无 | 375×812 亮/暗打开 4 篇含表格文章（pocket-tools / tmux-guide / gvm / hello-world）：量 `.table-scroll` `scrollWidth/clientWidth`、设 `scrollLeft` 可改变；表格 computed `min-width`（520px）、`table-layout`（≤640 应为 `fixed`）与三列/两列等分列宽（3 列≈173±2 / 2 列≈260±2）；逐个 `td` 按 Range 行聚类统计渲染行：单行 或 折行且除末行外每行非空白字符 ≥6、末行可短、不允许整格每行 ≤4 字（尤其 1 字/行）；`document.documentElement.scrollWidth <= innerWidth`；`scrollingElement` 仍纵向可滚；截图 | `.table-scroll` 可横向滚动；`min-width: 520px`、≤640 `table-layout: fixed` 等分列宽（3 列≈173 / 2 列≈260）——tmux-guide 表 3 首列不再 51px；按修订判据：整段单行通过，折行时除末行外每行 ≥6 非空白字符、末行可短、无 1 字/行；页面无横向溢出；亮/暗可读 | ✅ 通过（第 3 轮：table-layout: fixed 等分列宽 + 修订判据，4 篇全过；第 1/2 轮不通过记录见结果） |
| T2-3 | 表格键盘可达（T2） | 无 | 375/1280 下 Tab 到 `.table-scroll`：`document.activeElement` 命中、`focus-visible` 焦点环可见；按 ArrowRight 检查 `scrollLeft` 变化（或滚轮）；核对 `tabindex=0`、`role=region`、`aria-label` | Tab 可聚焦 `.table-scroll`，焦点环走全局 `:focus-visible`；左右方向键可滚动；ARIA 属性齐全 | ✅ 通过（第 1 轮） |
| T2-4 | 桌面 1280 表格回归与其它文章（T2） | 无 | 1280×900 亮/暗 `/blog/pocket-tools/`、`/blog/tmux-guide/`：量表格宽、外边距（容器 margin 1.2em、表 margin 0，不双倍）、滚动条是否出现、表头底/边框；对比修前观感；`npm run build` 33 页含表格文章全出 | 桌面表格宽 100%、边框/内边距/表头 `--bg-soft` 与修前一致；`.table-scroll` 无多余滚动条/双倍 margin；全部含表格文章构建正常 | ✅ 通过（第 1 轮） |
| T2-5 | `table-wrap.test.ts` 纯函数/源扫描与反证（T2） | 无 | ① `npm test` 看新增 `table-wrap.test.ts`：`wrapTables` 将 table 包入 `div.table-scroll`（`tabIndex:0`、`role:'region'`、`ariaLabel` 非空）、内容保留、幂等（再跑不重复嵌套）、非 table 原样；源扫描 `astro.config.mjs` 含 `rehypePlugins`+`rehypeTableWrap`、`base.css` 含 `.prose .table-scroll` 与 `@media (max-width: 640px)` 的 `min-width: 520px` 和 `table-layout: fixed`；自检（未包 tree 喂「已包」检查必须失败）；② **反证**：临时删 `astro.config.mjs` 的 `rehypePlugins` 行对应源扫描断言必须红，还原后绿 | 断言齐全、自检有效、对删插件写法敏感；`npm test` 全绿 | ✅ 通过（第 1 轮） |
| T3-1 | 1280 Hero 文案下移到下三分之一、不压箭头（T3） | 无 | 1280×800 与 1280×900 首页亮/暗：量 hero rect、`.hero-body` rect、`.hero-type-wrap` rect、`.hero-down` rect；计算 `body.top >= hero.top + hero.height * 0.55`、`body.bottom <= heroDown.top − 8`；截图（设计师确认不压脸） | `.hero-body` 整体在 hero 竖向 55% 以下；`.hero-body` 底边与 `.hero-down` 顶边留缝 ≥8px；亮/暗截图主次分明、不压人物面部；文案不被裁切 | ✅ 通过（第 1 轮） |
| T3-2 | 375×812 Hero 构图与两行预留（T3） | 无 | 375×812 首页亮/暗：同上量 `.hero-body`/`.hero-down` 位置与间隙；`.hero-type` `min-height` 仍 3.6em、打字切换不顶动布局；`scrollWidth <= innerWidth`；reduced-motion 静态首句；截图 | 375 文案在下半区、底边与向下箭头留缝 ≥8px；两行预留不变；无横向滚动；打字/静态首句正常 | ✅ 通过（第 1 轮） |
| T3-3 | Hero 合同/DOM 回归（T3 + REQ-001 / ISSUE-002） | 无 | `npm test` 全过（`tokens.test.ts` 原 50 条不改）；查 `git diff a5553d1 -- src/consts.ts` 空、`HERO_FOCUS` 50% 45% / `HERO_TONE` light / `HERO_IMAGE` 不变；Hero DOM 顺序 `img → hero-tint → hero-scrim → hero-body`、`fetchpriority="high"` 未动；亮/暗底托与打字机正常；375/1280 主题切换 | 原 Hero 对比度/tint/底托/fallback 合同全绿；consts/DOM 顺序/预加载未动；底托仅暗×浅底图、打字机/主题切换/向下箭头正常 | ✅ 通过（第 1 轮） |
| T3-4 | 首页交互冒烟（T3 协同） | 无 | 1280×900 首页：搜索遮罩打开/Esc、桌宠悬停右侧面板、页脚 240 安全区；1280 /blog/ 页底不被桌宠遮挡 | 既有交互/布局无回归（ISSUE-003 / REQ-001） | ✅ 通过（第 1 轮） |
| G1 | 三件门禁与改动面 | 无 | 分支上跑 `npm test`、`npm run build`、`npm run check`；`git diff --name-only a5553d1..HEAD` 核对改动清单；HC-1：改动文件 grep 无裸色值（`comments.css` Twikoo 段去注释后无 `#hex`/`rgb(`）；确认 `consts.ts` / `tokens.css` 未动 | `npm test` 全过（原 178 + `comments-css.test.ts` + `table-wrap.test.ts`）；`npm run build` 33 页；`npm run check` 0 errors；改动面 = `comments.css`、`base.css`、`astro.config.mjs`、`lib/table-wrap.ts`（新）、`lib/table-wrap.test.ts`（新）、`Hero.astro`、`styles/comments-css.test.ts`（新） + docs；`consts.ts`/`tokens.css` 未改；HC-1 通过 | ✅ 通过（第 1 轮） |
| G2 | 合入后线上复核 | 环境:合入 master 后生产自动部署 | 合入并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：T1-1/T1-2/T1-5（Twikoo 表单控件与预览按钮，有评论数据则补 T1-3）、T2-2/T2-3（375 pocket-tools 表格横滚与键盘）、T3-1/T3-2（1280/375 Hero 构图），截图留证 | 线上与本地一致；零 pageerror / 无新增 console error | 待换版后复核 |

## 结果 · 第 1 轮（分支 fix/ISSUE-004-p2-twikoo-table-hero @ d66ea0a，本机）— ❌ 测试不通过

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-004`（Node v24.23.0 / npm 11.13.0）；无登录项（身份：无）；视口 1280×900 / 1280×800 / 375×812，亮/暗两套。
- `npm ci`：成功
- `npm test`：**13 个文件 / 190 通过 / 0 失败**（原 178 + `comments-css.test.ts` 5 + `table-wrap.test.ts` 7）
- `npm run build`：**通过，33 页**
- `npm run check`：**退出 0，0 errors / 0 warnings / 8 hints**
- 改动面：`git diff --name-only a5553d1..d66ea0a` = `astro.config.mjs`、`Hero.astro`、`table-wrap.ts`（新）、`table-wrap.test.ts`（新）、`base.css`、`comments.css`、`comments-css.test.ts`（新） + docs；`consts.ts` / `tokens.css` 无 diff；HC-1：`Hero.astro` / `base.css` 裸色值 0 命中，`comments.css` 去注释后 `#999/#F5F7FA/#DCDFE6/rgb(` 0 命中
- 证据：`~/.config/alma/scratch/issue004-evidence/`（截图 10 张 + `results.json`）

逐条结果：
- **T1-1 ✅** 亮：`.el-input-group__prepend` `border-radius: 12px 0px 0px 12px`、bg `rgb(246,248,251)`、border `rgb(227,232,239)`、color `rgb(91,107,127)`；相邻 `.el-input__inner` `0px 12px 12px 0px`。暗：prepend bg `rgb(19,28,46)`、border `rgb(31,42,61)`、color `rgb(147,161,181)`；输入同右圆角。textarea 12px。截图 `T1-twikoo-{light,dark}-1280.png`。
- **T1-2 ✅** `.tk-preview` `border-radius: 999px`、bg `--bg-soft`、color `--text`（亮 `rgb(31,35,40)` / 暗 `rgb(226,232,240)`）、border `--border`，hover border `rgb(56,189,248)`（--brand）；`.tk-send` 仍 999px，禁用态 bg `--bg-soft` / color `--text-soft` 走旧规则。
- **T1-3 ✅（评论区 0 条，`.tk-footer` 实测）** `.tk-footer` light `rgb(91,107,127)` 对 `--card` 白 **5.45:1**，dark `rgb(147,161,181)` 对卡底 **6.64:1**；页脚链接 `rgb(3,105,161)` = `--link`；去注释 grep 0 命中。`.tk-time/.tk-extras` 无评论未渲染（由 T1-4 CSS 断言覆盖）。
- **T1-4 ✅** `comments-css.test.ts` 5 条通过（posture / 新规则存在性 / 无裸色 / 自检）；**反证**：删 `.tk-preview` 的 `!important` → 该测试 **2 failed / 3 passed**，还原后 5 passed。
- **T1-5 ✅** 375 表单 rect [16,359,343] 无溢出（scrollWidth 375）；正文输入「测试评论内容」→ 计数 `6/500`、预览可见、发送保持禁用（必填昵称/邮箱未填，预期）；无 pageerror。截图 `T1-twikoo-375.png`。
- **T2-1 ✅** 构建产物：`dist/blog/pocket-tools/index.html` 1 个 `div.table-scroll`、`tmux-guide` 3 个、`gvm-go-version-manager` 1 个、`hello-world` 1 个；wrapper 含 `tabindex="0" role="region" aria-label="表格（可横向滚动）"`，table 内容原样。
- **T2-2 ❌ 不通过**：375×812 light/dark `/blog/pocket-tools/`：`.table-scroll` `scrollWidth 520 > clientWidth 309`、`scrollLeft` 0→80 可滚、`overflow-x:auto`、`max-width:100%`、`overscroll-behavior-x:contain`；表格 computed `min-width: 520px`；页面 `scrollWidth 375 == innerWidth 375`；纵向可滚（scrollY 661）；暗色表头底 `rgb(19,28,46)` / 边框 `rgb(31,42,61)`。**但三列实际宽 135 / 242 / 142px，首列 td 宽 135px < 验收点 ≥150px**（`src/styles/base.css` 的 `.prose .table-scroll > table { min-width: 520px }` 在 auto 布局下按内容分配列宽）。注：「OCR 图片转文字」文字本身已单行（Range rect 单行宽 107px，不再折成 2–4 字/行），其余首行单元格 2 行——核心观感目标达成，仅「首列 ≥150px」这条数值判据未满足。截图 `T2-375-{light,dark}.png`。
- **T2-3 ✅** Tab 可聚焦 `.table-scroll`（DIV，`tabindex=0`、`role=region`、`aria-label=表格（可横向滚动）`），焦点环 `solid 2px rgb(3,105,161)`；ArrowRight×3 后 `scrollLeft` 0→120。
- **T2-4 ✅** 1280×900：`.table-scroll` 654 == table 654、`scrollWidth == clientWidth 654`（无滚动条）；wrapper margin `19.584px 0px`（=1.2em，无双倍）、table margin `0px`；th bg `rgb(246,248,251)`（--bg-soft）；`tmux-guide` 3 表 / 3 wrapper 且全部包裹。截图 `T2-1280-pocket-tools.png`。（初版脚本按 `19.2px` 字符串匹配误报，实测 19.584px 即 1.2em 正确。）
- **T2-5 ✅** `table-wrap.test.ts` 7 条通过（包裹/内容保留/幂等/递归/自检/插件入口/配置与样式源扫描）；**反证**：临时删 `astro.config.mjs` 的 `rehypePlugins` → 该测试 **红**（2 failed/9 passed 含 comments 测试），还原后 12 passed。
- **T3-1 ✅** 1280×800：hero 800、`.hero-body` 596–688（顶 **74.4%**）、`.hero-down` 顶 739，缝 **51px**；1280×900：682–774（顶 **75.7%**）、缝 **65px**；亮/暗同值；均满足 body.top ≥ 55%、缝 ≥8px；DOM 顺序/`fetchpriority=high` 未变；截图 `T3-hero-1280x800-light.png`、`T3-hero-1280x900-light.png` 等。
- **T3-2 ✅** 375×812：body 513–617（顶 **71.8%**）、`.hero-down` 653、缝 **36px**；`.hero-type` min-height 72px（3.6em）不变；`scrollWidth 375 == innerWidth 375`；`prefers-reduced-motion` 静态首句不变；打字机 2.6s 内文案增长（changed true）。
- **T3-3 ✅** `tokens.test.ts` 50 条全过（Hero 原用例未改）；`consts.ts`/`tokens.css` diff 0（HERO_FOCUS 50% 45% / TONE light / IMAGE 未动）；亮 tint/halo display none、暗 block；img filter none。
- **T3-4 ✅** 首页页脚 padding-bottom 240px；搜索遮罩 z 100 命中遮罩内、Esc 关闭；桌宠 hover 面板 open / gap 10 / z 90。
- **G1 ✅** 三件门禁全过；改动面 7 个源码/测试文件 + docs；`consts.ts`/`tokens.css` 未动；HC-1 通过。
- **G2**：待换版后线上复核。

**通过率：15 / 16；不通过 1 条：T2-2（首列 td 135px < 150px），无被阻塞用例；归 `my-blog` 前端工程师（`src/styles/base.css`）并请架构师确认该数值判据是否维持。**

## 结果 · 第 2 轮（T2-2 按新判据复测，分支 fix/ISSUE-004-p2-twikoo-table-hero @ f674fba，被测代码同 d66ea0a）

- 新判据（issue 68b4876 / PR #7 评论 7793248624）：**逐个 `td` 按实际渲染行数**——整段单行，或折行后**每行 ≥ 6 个汉字**，不允许每行仅 2–4 字；覆盖 375×812 的 4 篇含表格文章（pocket-tools / tmux-guide / gvm / hello-world）。
- 代码未改：`git diff d66ea0a..f674fba -- src astro.config.mjs` 为空（a92c258 加的首列保底 150px 已由 f674fba revert）；门禁复跑：`npm test` **13 文件 / 190 通过** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- 逐篇测量（375×812，逐字符 Range 取行、按行聚类；证据 `~/.config/alma/scratch/issue004-evidence/t22-lines.json` + 截图 `T2-2-*-375.png`）：
  - **pocket-tools ❌**：18 个 `td`，6 个折行 `td` 的尾行 < 6 汉字/行：`拍照/选图 → 识别印刷体 → 文字` / `可复制`(3 汉字)；`云函数代理百度` / `OCR`(0)；`图片压缩 / 格式` / `转换`(2)；`调质量或尺寸 → 导出，JPG ⇄` / `PNG`(0)；`简约 / 双语 / 黑白 三套 Word 模` / `板`(1)；`文字或图片水印，可拖拽定位，` / `实时预览`(4)。（「OCR 图片转文字」确为单行 ✓）
  - **tmux-guide ❌**：38 个 `td`；表 3 首列宽仅 **51px**（内容宽 ~27px）——`会话`→`会`/`话`、`窗口`→`窗`/`口`、`窗格`→`窗`/`格`、`其他`→`其`/`他`（**每行 1 个汉字**）；另有 `…` / `关闭`(2 汉字) 尾行。截图 `T2-2-tmux-guide-table3-375.png`。
  - **gvm ✅**：14 个 `td` 全部单行。**hello-world ✅**：6 个 `td` 全部单行。
  - 四篇均：`.table-scroll` `scrollWidth 520 > clientWidth 309`、`scrollLeft` 0→60 可滚、`document.documentElement.scrollWidth 375 == innerWidth`。
- **判定：T2-2 仍 ❌ 不通过（第 2 轮）**；不阻塞其他用例；其余 15 条结论沿用第 1 轮（代码未改）。
- 归属：`my-blog` 前端工程师（`src/styles/base.css` 表格列宽：tmux-guide 表 3 首列需保底、pocket-tools 折行尾行需控制）；并请架构师复核「同一判据在 tmux-guide 同样成立」的结论——实测表 3 首列 51px 不成立。

## 判据修订（架构师 9fea1e0）与第 3 轮结果（分支 @ 542760a）— ✅ 通过

- 架构师采纳第 2 轮复测结论并回写 issue `9fea1e0`：① ≤640px `.prose .table-scroll > table` 加 **`table-layout: fixed`**（3 列 ≈173 / 2 列 ≈260，修 tmux-guide 表 3 首列 51px）；② 判据修订为：**整段单行 → 通过；折行 → 除最后一行外每行非空白字符 ≥6，末行可短，不允许整格每行 ≤4 字（尤其 1 字/行）**；pocket-tools 短尾行 td 属正常不再判失败；③ `table-wrap.test.ts` 源扫描补 `table-layout: fixed`。
- 前端返修 `542760a`：`src/styles/base.css` 在 `@media (max-width: 640px) { .prose .table-scroll > table }` 增 `table-layout: fixed;`；`src/lib/table-wrap.test.ts` 增源扫描断言；其余代码未动。
- **第 3 轮门禁（542760a）**：`npm test` **13 文件 / 190 通过** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**；**反证**：临时删 `table-layout: fixed` → `table-wrap.test.ts` **1 failed / 6 passed**，还原后 7 passed。
- **第 3 轮 T2-2 实测（375×812，逐字符 Range 行聚类；证据 `results-t22-round3.json` + 截图 `T2-2-r3-*-375.png`）**：
  - **pocket-tools ✅** 18 td：`table-layout: fixed`、3 列 **173/173/173**、min-width 520px；5 个折行 td，非末行均 ≥6 非空白字符（如 `拍照/选图 → 识别印刷(10)` / `体 → 文字可复制(7)`；`简约 / 双语 / 黑白 三(9)` / `套 Word 模板(7)`；`文字或图片水印，可拖(10)` / `拽定位，实时预览(8)`）；`OCR 图片转文字` 单行。亮/暗同。
  - **tmux-guide ✅** 38 td：三张 2 列表均 **260/260**、fixed；「会话/窗口/窗格/其他」**全部单行**（原 51px 1 字/行已消除）；折行 td（如 `显示窗格编号，此时按数字直接跳(15)` / `过去(2)`）除末行外均 ≥6 字符。亮/暗同。
  - **gvm ✅** 14 td：2 列 **260/260**、fixed；3 个折行 td 非末行 ≥6、末行可短。**hello-world ✅** 6 td 全部单行、2 列 260/260。
  - 四篇均：`.table-scroll` scrollWidth 520 > clientWidth 309、scrollLeft 0→60、`document.documentElement.scrollWidth 375 == innerWidth 375`；亮/暗表头 `--bg-soft` / 边框 `--border`。
  - **桌面回归 1280 ✅**：`table-layout: auto`、wrap 654 == table 654、`scrollWidth == clientWidth`、margin 19.584px 0（1.2em）；桌面不带 fixed。
- **判定：T2-2 第 3 轮 ✅ 通过；16/16 全过**（T1/T2-1/3/4/5、T3-1..4、G1 沿用并复核门禁），G2 待合入后线上复核。

## 未覆盖 / 风险

- 架构师验收点（87ca719）按默认方案（T2 横向滚动 / T3 下移下三分之一 / T1 标签 12px+胶囊+footer text-soft）同步；设计师 PR #7 若给不同数值/方案（如 T2 转卡片、T3 其他偏移），按「换数值/方案、底线不变」更新本计划并同步。
- **T1 评论数据**：当前线上评论区列表 0 条，`.tk-time/.tk-extras/.tk-footer` 实际渲染本轮未量到；T1-3 以 CSS 守卫断言 + 有评论数据（或本地 fixture）时补实测；表单控件样式不受影响。
- Twikoo 为第三方 CDN 脚本、样式依赖内部 element-ui 类名（1.7.19 产物）；若版本变化类名漂移由守卫锁本站侧规则兜底。
- T2 若改「窄屏转卡片」需另注入 data-label 并按 <640 改 display，方案与验收另补（不在默认）；横向滚动方案要同时守页面不横向溢出与键盘可达。
- T3「不压脸」含主观：以几何（body.top ≥ hero 55%、与箭头 ≥8px）+ 设计师看截图确认；换图不在本 ISSUE。
- 线上复核在合入自动部署后执行，执行前确认线上已是新构建。
