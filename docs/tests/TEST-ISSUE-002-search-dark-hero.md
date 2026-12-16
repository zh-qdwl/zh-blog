---
id: TEST-ISSUE-002
title: ISSUE-002 搜索结果样式失效 + 暗色首页首屏过亮 · 测试计划与报告
status: draft
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
来源引用:
  - docs/issues/ISSUE-002-search-dark-hero.md
---

# TEST-ISSUE-002 · ISSUE-002 测试计划

## 范围

ISSUE-002 的两条 P1：**S1** 搜索结果样式整块失效（`SearchPanel.astro` 动态节点拿不到作用域样式）；**S2** 暗色首页首屏整屏亮图。
判据 = `docs/issues/ISSUE-002-search-dark-hero.md`「修复方向与验收点」（架构师回写后对齐）+ 设计师在 PR #5 定的暗色 Hero 视觉口径；不自行加码。
不纳入：负责人主仓工作区未提交的 WIP（仅作参考，不直接提交进本分支）；其他非 S1/S2 的设计评估项。

## 修前基线（分支 fix/ISSUE-002-search-dark-hero @ 4f946e7，基于 master 5ff6064）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-002`，Node v24.23.0 / npm 11.13.0；`npm ci` 成功。
- 门禁：`npm test` **9 文件 / 162 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- **S1 线上复现**（生产 https://blog.zhgyx.dpdns.org/，搜 `tmux`，1 条结果；证据 `~/.config/alma/scratch/issue002-baseline/`）：
  - 结果项 `a` / `.t` / `.d` computed 全部 `display: inline; font-size: 16px; font-weight: 400; padding: 0px; color: rgb(3,105,161)`，背景透明（作用域样式未命中：`SearchPanel.astro` 用 `createElement` 生成的节点没有 `data-astro-cid-*`）。
  - `li[aria-selected='true'] a` 背景 `rgba(0,0,0,0)`（选中态无高亮）；截图 `S1-search-results-dark-before.png`。
- **S2 线上复现**（暗色主题 1280×800 首页）：
  - `data-theme='dark'`、`data-hero-tone='light'`、无 `.hero-tint`、`--hero-image-tint` / `--hero-image-blend` 为空、img `filter: none`；首屏 800px 高为整屏 `/labixiaoxin2.webp` 亮图。
  - 截图首屏前 700px 平均亮度：**暗色 225.9**（亮色 226.0，几乎一样白）；截图 `S2-hero-dark-1280x800-before.png` / `S2-hero-light-1280x800-before.png`。

## 用例

前置说明：本项目无独立镜像/容器部署；桌面/窄屏项在本机分支 worktree 用 `npm run dev` 真 Chrome 实测并截图（亮/暗两套主题、1280×800 首屏、375×812 窄屏）；线上复核项前置为合入 master 后 Cloudflare Pages 自动部署完成。
**向 DevOps 的环境需求：0 条**；**向负责人预告的真人陪测项：0 条**（亮暗视觉观感看 PR 截图，由设计师确认）。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| S1-1 | 搜索结果项恢复卡片排版（S1） | 无 | `npm run dev` 1280×900 打开 `/` → 点 `#search-open` → 输入 `tmux`（结果命中 ≥1）：量 `#search-results li a`、`.t`、`.d` 的 computed `display/padding/font-size/font-weight/color/white-space/overflow/text-overflow/border-radius`；亮/暗主题各截图 | `a` 为块级卡片（`display:block`、`padding:10px 12px`、`border-radius:10px`、`color: var(--text)`）；`.t` 块级 600 / 0.96rem；`.d` 块级 0.84rem、`--text-soft`、单行省略（nowrap + hidden + ellipsis）；标题/摘要不再连成一段 | 待测 |
| S1-2 | 搜索结果悬停与键盘选中高亮（S1） | 无 | 搜一个有多条结果的词（如 `教程` / `部署`，确保 ≥2 条）：① 鼠标悬停某条结果的 `a` 看背景；② 按 ↓/↑ 在结果间移动，记录 `li[aria-selected='true']` 索引与对应 `a` 的 computed `background-color`；③ Enter 能跳到选中文章 | hover 与选中项 `a` 背景为 `--brand-soft`（非透明）；↑/↓ 改变 `aria-selected` 且高亮跟着走（看得出选中哪条）；Enter 跳转正确 | 待测 |
| S1-3 | 动态节点作用域样式守卫（S1 配套断言） | 无 | `npm test` 看新增断言：针对 `SearchPanel.astro` 这类「JS 动态创建节点 + 作用域 class」的写法能拦住（旧写法应判红，带自检/反证）；`SearchPanel.astro` 改动处使用能命中动态节点的写法（`:global` / 非作用域 class 等，按验收点）；核对断言不是空头支票 | 新增断言存在且对旧写法敏感、自检通过；`SearchPanel.astro` 修复后 `npm test` 全过 | 待测 |
| S1-4 | 搜索交互回归（S1） | 无 | 搜索结果点击跳转、输入空串/无结果空态、结果数量播报 `#search-status`、Esc 关闭遮罩、重新打开焦点回输入框；亮/暗截图；检查搜索遮罩 z-index 仍 100 | 交互与修前一致、无新回归；暗色下结果卡片底色/文字/选中对比正常 | 待测 |
| S2-1 | 暗色首页首屏不再整屏亮图（S2） | 无 | 暗色主题 1280×800 打开 `/`：查 `data-theme='dark'` 下 hero 的 tint/遮罩/图片 computed 样式（按设计师/架构师口径，如 `.hero-tint` + `--hero-image-tint`/`--hero-image-blend` 或其他定稿方案）；量首屏前 700px 截图平均亮度并与修前 225.9 对比；截图交设计师确认 | 暗色首屏有设计师认可的暗化处理，整屏亮度明显低于修前 225.9（按口径阈值），与暗色正文/导航协调；不再是一整屏粉白亮图 | 待测 |
| S2-2 | 亮色主题与对比度合同不退步（S2） | 无 | 亮色主题 1280×800 首页截图并与修前对比；`npm test` 全过（含 `tokens.test.ts` 全部对比度与 Hero 合同守卫、任何新增用例）；查亮/暗 `--hero-ink` / `--hero-scrim` / 底托相关令牌的 computed 值未破坏 AA | 亮色首屏无可见回退（除设计师确认的微调，如 `HERO_FOCUS`）；全部对比度合同测试通过；hero 文字亮/暗均保持 ≥4.5:1（大字号按合同），暗色主题底图调色不挤占 `--hero-scrim` 语义 | 待测 |
| S2-3 | 暗色 Hero 其他元素与跨页回归（S2） | 无 | 暗色首页检查：透明导航文字/图标（`--hero-ink`）可读、向下箭头可读、Hero 打字文案与底托（若口径含）显示正常；亮色主题切换后无闪烁/残留 overlay；切到 `/blog/hello-world/` 等深色正文页无变化；桌面 Hero 交互（点击向下箭头滚到 `#content`）正常 | 暗色首屏各层文字/导航/箭头可读、无残余亮色层；亮色主题不受影响（或按口径）；其他页面无回归 | 待测 |
| S2-4 | 暗色首页交互冒烟 + 窄屏 | 无 | 暗色 1280×900 首页跑一次：打开搜索（遮罩 z-index 100 盖住 Hero/桌宠）、Esc 关闭、桌宠悬停右侧面板仍 90 层级正常；375×812 首页亮/暗无横向滚动、Hero 不溢出、图片与遮罩正常 | 交互冒烟通过、无层级回归；窄屏亮/暗布局正常、无横向滚动 | 待测 |
| S2-5 | HC-1 与改动面（S1 + S2） | 无 | `git grep -n -E "#[0-9a-fA-F]{3,6}\|rgb\\("` 扫改动文件（`SearchPanel.astro` / `Hero.astro` / `tokens.css` / `consts.ts` 等）核对裸色值；`git diff --name-only 5ff6064..HEAD` 核对改动清单；不得把负责人主仓 WIP 直接搬进来 | 改动文件内无违规裸色值（HC-1）；改动面只含本 issue 必要文件（含测试/文档）；负责人 WIP 不混入 | 待测 |
| G1 | 三件门禁（S1 + S2） | 无 | 分支上跑 `npm test`、`npm run build`、`npm run check` | `npm test` 全过（不低于基线 162，含新增守卫）；`npm run build` 33 页通过；`npm run check` 0 errors（warning 逐条记录） | 待测 |
| G2 | 合入后线上复核（S1 + S2） | 环境:合入 master 后生产自动部署 | 合入并自动部署后，在 https://blog.zhgyx.dpdns.org/ 重跑 S1-1/S1-2（搜 `tmux` 看样式与键盘高亮）与 S2-1（暗色首屏亮度/样式）、S2-3 冒烟，截图留证 | 线上与本地结果一致：搜索结果卡片样式恢复、暗色首屏不再整屏亮图；零 console error | 待测 |

## 结果

> 编码完成后按轮次追加；每条结果记版本（分支 commit）。

- `npm test`：待编码后重跑（基线 9 文件 162 通过）
- `npm run build`：待编码后重跑（基线 33 页）
- `npm run check`：待编码后重跑（基线 0 errors / 0 warnings / 8 hints）
- 页面检查：待编码后 `npm run dev` 逐条截图留证（S1-1、S1-2、S1-4、S2-1～S2-4）
- 线上复核：待合入 master 自动部署后执行（G2）

## 未覆盖 / 风险

- 搜索结果与 Hero 视觉口径（暗色 tint 具体数值/阈值、`HERO_FOCUS` 是否调整、是否采用负责人 WIP 方案）以设计师/架构师在 PR #5 的评论与 issue 验收点为准，落定后同步本计划。
- 首屏亮度用截图前 700px 灰度均值作为相对指标（修前暗色 225.9），按口径阈值判定；最终观感由设计师看亮/暗截图确认。
- 暗色 Hero 的具体实现方式（tint 层 / filter / 令牌）未由本计划限定，只验结果（亮度、对比度合同、无回归）与验收点。
- 线上复核在合入自动部署后执行，执行前先确认线上已是新构建。
