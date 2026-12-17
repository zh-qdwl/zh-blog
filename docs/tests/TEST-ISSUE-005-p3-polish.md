---
id: TEST-ISSUE-005
title: ISSUE-005 P3 收口（uptime / 友链触控 / 搜索 Esc / 768 头像卡 / 令牌 / skip link）· 测试计划
status: draft
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
来源引用:
  - docs/issues/ISSUE-005-p3-polish.md（含架构师 cb00fe0「修复方向与验收点」）
---

# TEST-ISSUE-005 · ISSUE-005 测试计划

## 范围

ISSUE-005（设计师整站评估 P3 收口）的 6 条：**P3-1** `.uptime` 撑满空胶囊；**P3-2** `/friends/` 触控目标/页脚链接偏矮；**P3-3** 手机搜索仍显示 `Esc`；**P3-4** 768 头像卡拉成 728px；**P3-5** 组件写死时长/圆角未走令牌；**P3-6** 全站无 skip link。
判据 = `docs/issues/ISSUE-005-p3-polish.md`「修复方向与验收点」（架构师 cb00fe0）+ 设计师 PR #8 口径；默认方案：P3-1 `fit-content` 居中胶囊；P3-2 ≤640 最小 40×40；P3-3 `≤640` 或 `(hover:none)` 隐藏 kbd；P3-4 768 限宽 420 居中；P3-5 `--dur-fast` + `--radius-sm/md/lg` + `tokens-usage.test.ts`；P3-6 body 首子元素 `.skip-link` 跳 `#content`。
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
| P3-1 | `.uptime` 胶囊按内容收紧（P3-1） | 无 | 1280×900 首页亮/暗：量 `.uptime` rect 宽、左右居中偏差、`margin-bottom`、父容器宽；375×812：宽 ≤ 容器、`scrollWidth<=innerWidth`、flex-wrap 不裁切、秒位每秒变化（等 1.2s 对比数字）；查 `.dot`/文字 `--text-soft`/数字 `--link`/`tabular-nums` 未改；截图 | 1280 `.uptime` 宽 **≤340px**（修前 868）居中（左右空间差 ≤2px）、下边距 24px；375 宽 ≤343 无溢出、数字仍每秒更新、不裁切；配色/数字样式沿用 | 待测 |
| P3-2 | `/friends/` 与页脚触控目标 ≥40×40（P3-2） | 无 | 375×812 `/friends/`：逐个量 `.fmt-tab`（3）、`.fmt-copy` rect 宽高；点三个 tab 切换、点复制按钮（逻辑不回归）；页面 375 任意页量 `.footer-links a, .footer-social a` 宽高与相邻中心距；1280 量 `.fmt-tab/.fmt-copy` 尺寸与页脚外观；亮/暗截图 | 375 `.fmt-tab`/`.fmt-copy` 全部 `w≥40 && h≥40`；tab 切换/复制可用、文字不换行不溢出；375 页脚每链接 `w≥40 && h≥40`、可点、相邻中心距 ≥40；1280 桌面尺寸与修前一致（54×26 / 52×31 级）、页脚外观不变 | 待测 |
| P3-3 | 手机/触屏搜索隐藏 `Esc`（P3-3） | 无 | 375×812 亮/暗、768触屏（`hover:none`）、1280×900 打开搜索面板：查 `kbd` computed `display`/是否占位、输入框宽度；375 点遮罩关闭；1280 按 Esc 关闭；搜索上下键/Enter/Tab 焦点陷阱回归；截图 | 375 亮/暗及 768 触屏 `kbd display:none`、不占位、输入框不被挤压；1280 仍显示 Esc 提示；桌面 Esc 可关、手机点遮罩可关；搜索交互无回归 | 待测 |
| P3-4 | 768 头像卡限宽 420 居中（P3-4） | 无 | 768×1024 `/`、`/blog/`：量 `.widget-profile` 宽、左右边距（居中偏差）、与其它 widget 顺序/宽度；375：宽 ~343 无溢出；1280：侧栏 `.widget-profile` ~260 与修前一致；亮/暗截图 | 768 `.widget-profile` `width ≤ 420px` 且水平居中（左右差 ±2px），不再 728px；头像/名字/社交排版正常；375 宽 ~343 不变；1280 侧栏 ~260 不变；其它 widget 无错位 | 待测 |
| P3-5 | 时长/圆角令牌化 + `tokens-usage.test.ts` 守卫（P3-5） | 无 | ① `tokens.css :root` 查 `--dur-fast:150ms`、`--radius-sm:8px`、`--radius-md:10px`、`--radius-lg:14px` 存在且与 `--dur`/`--radius`/`--radius-card`/`--ease` 原值共存；② `npm test` 看 `tokens-usage.test.ts`：扫 `src/**/*.css`+`.astro`（排除 vendor 与 `tokens.css`、去注释）不得出现 `0.15s`/`0.2s` 与 `border-radius` 取 8/10/12/14px 的写值；自检旧片段必红、新写法通过、扫描文件数 >0、新令牌至少 1 处引用；③ **反证**：临时把任一文件改回 `0.15s` 或 `border-radius: 8px` → 测试红，还原绿；④ 按验收点两条 grep 命令（排除 tokens.css/vendor）0 命中；⑤ 亮/暗关键组件（按钮/卡片/面板）圆角/过渡 computed 与修前等值或仅 0.2s→220ms 差；`tokens.test.ts` 原有「引用不存在令牌」等仍绿 | 新令牌定义+引用齐全；`tokens-usage.test.ts` 绿且自检/反证有效；旧写值 0 命中；视觉/过渡无回退；原 190+ 测试全过 | 待测 |
| P3-6 | skip link 全站首 Tab 可达（P3-6） | 无 | 1280×900 首页/文章页/`/friends/`/404：① 未聚焦量 `.skip-link` rect 在视口外（`bottom<=0`）且不占布局；② 加载后首次 Tab → 焦点 `.skip-link`，rect 在视口内、焦点环 2px `--link`；③ Enter → `location.hash === '#content'`、`#content` 顶部进入视口（含 76px 偏移）；再 Tab → 落在 `#content` 内首个可聚焦元素；④ `.skip-link` 是 `<body>` 首子元素、`href="#content"`、目标存在；⑤ 配色 `--card/--brand/--text/--shadow-lift`、`z-index: 200` 高于页头 20；375 同样可聚焦不溢出；⑥ 源码守卫（`BaseLayout.astro` skip-link 在 `<Header` 之前、`base.css` 有 `.skip-link` 与 `:focus-visible`、旧样本无 skip-link 判违规）；亮/暗截图 | 首 Tab 聚焦 skip link 可见（聚焦环 2px --link）、未聚焦移出视口不占位；Enter 跳 `#content` 并把后续 Tab 落到正文；首页/文章/ friends/ 404 均有且为 body 首子元素；375 可用无溢出；亮/暗对比正常；守卫有效 | 待测 |
| R-1 | 既有交互/页面回归冒烟 | 无 | 1280 首页：搜索开/Esc 关、桌宠悬停面板、Hero 位置/底托；375 首页无横向滚动；`/blog/`、`/series/`、`/friends/` 200 正常；`npm test` 原 190 条全过 | 既有验收行为（REQ-001/ISSUE-002/003/004）无退步 | 待测 |
| G1 | 三件门禁与改动面 | 无 | 分支上跑 `npm test`、`npm run build`、`npm run check`；`git diff --name-only 8596319..HEAD` 核对改动清单（P3-1～P3-6 列出文件 + 新 `tokens-usage.test.ts` + docs；`consts.ts`/`astro.config.mjs`/依赖未动）；HC-1 起手式扫改动文件无裸色值 | `npm test` 全过（原 190 + 新守卫）；`npm run build` 33 页；`npm run check` 0 errors；改动面一致；HC-1 通过 | 待测 |
| G2 | 合入后线上复核 | 环境:合入 master 后生产自动部署 | 合入并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：P3-1（1280 `.uptime` 宽）、P3-2（375 `/friends/` 触控目标与页脚）、P3-3（375 搜索隐藏 kbd / 1280 显示）、P3-4（768 头像卡宽）、P3-6（首 Tab skip link），截图留证 | 线上与本地一致；零 pageerror / 无新增 console error | 待测 |

## 结果

> 编码完成后按轮次追加；每条结果记版本（分支 commit）。

- `npm test`：待编码后重跑（基线 13 文件 190 通过）
- `npm run build`：待编码后重跑（基线 33 页）
- `npm run check`：待编码后重跑（基线 0 errors / 0 warnings / 8 hints）
- 页面检查：待编码后 `npm run dev` 逐条截图留证
- 线上复核：待合入 master 自动部署后执行（G2）

## 未覆盖 / 风险

- 口径以架构师 cb00fe0 验收点 + 设计师 PR #8 评论为准（默认：fit-content 胶囊 / 40×40 / 隐藏 kbd / 420 居中 / token 方案 / body 首子 skip-link）；若设计师换数值/方案，按「换数值、底线不变」更新本计划并同步。
- 触控目标按实际 rect 量（等效命中区若用伪元素扩展，另按口径核）；页脚竖排高度增加属可接受。
- P3-5 grep 需排除 `src/vendor/`、`src/styles/tokens.css` 并去注释；`0.12s`/`0.32s` 与动画 delay ms 不在本批替换范围。
- skip link 激活后浏览器把顺序焦点起点移到目标处的行为在各浏览器实现一致；用 Chromium 实测 `location.hash` + 下一次 Tab 落点为准。
- 线上复核在合入自动部署后执行，执行前确认线上已是新构建。
