---
id: TEST-ISSUE-005
title: ISSUE-005 P3 收口（uptime / 友链触控 / 搜索 Esc / 768 头像卡 / 令牌 / skip link）· 测试计划
status: draft
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
来源引用:
  - docs/issues/ISSUE-005-p3-polish.md
---

# TEST-ISSUE-005 · ISSUE-005 测试计划

## 范围

ISSUE-005（设计师整站评估 P3 收口）的 6 条：**P3-1** `.uptime` 撑满空胶囊；**P3-2** `/friends/` 触控目标偏小；**P3-3** 手机搜索仍显示 `Esc`；**P3-4** 768 头像卡拉成 728px；**P3-5** 组件写死时长/圆角未走令牌；**P3-6** 全站无 skip link。
判据 = `docs/issues/ISSUE-005-p3-polish.md`「修复方向与验收点」（架构师回写后对齐）+ 设计师 PR #8 口径（触控目标最小尺寸 / 768 头像卡做法 / `.uptime` 形态 / 手机搜索 Esc 隐藏）。
不纳入：`.pet-current` aria-live（ISSUE-003 已做）、REQ-001 loading/error 兜底、换 Hero 图。

## 修前基线（分支 fix/ISSUE-005-p3-polish @ 5a3aabe，基于 master 8596319）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-005`，Node v24.23.0 / npm 11.13.0；`npm ci` 成功。
- 门禁：`npm test` **13 文件 / 190 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- 线上基线（生产 https://blog.zhgyx.dpdns.org/，master 8596319；证据 `~/.config/alma/scratch/issue005-baseline/`）：
  - **P3-1**：1280 首页 `.uptime` 宽 **868px**（= 父容器 868，`display:flex; justify-content:center`，高 46，胶囊几乎撑满整列）。截图 `P3-1-uptime-1280.png`。
  - **P3-2**：375 `/friends/`：`.fmt-tab` **54×26 / 76×26 / 56×28**，`.fmt-copy` **52×29**，页脚链接 **高 24**（归档 28×24、GitHub 44×24、RSS 23×24）。截图 `P3-2-friends-375.png`。
  - **P3-3**：375 打开搜索面板 `kbd`（文本 `Esc`）`display:block` 可见、33×26（1280 也可见）。截图 `P3-3-search-375.png`。
  - **P3-4**：768×1024 首页 `.widget-profile` 宽 **728px**（单列撑满），高 283。截图 `P3-4-profile-768.png`。
  - **P3-5**：`git grep -nE "0\.15s|0\.2s|border-radius:\s*(8|10|12|14|16)px" -- 'src/**/*.astro' 'src/**/*.css'` **36 处命中**。
  - **P3-6**：无 skip link；首页第一次 Tab 聚焦到 `a.nav-brand`（HOWARD）——`#content` 只有 hero 内 `.hero-down`（非首焦点、无文字）。

## 用例

前置说明：本项目无独立镜像/容器部署；页面项在本机分支 worktree 用 `npm run dev` 真 Chrome 实测并截图（1280×900、768×1024、375×812，亮/暗，必要时触屏模拟）；线上复核前置为合入 master 后生产自动部署完成。
**向 DevOps 的环境需求：0 条**；**向负责人预告的真人陪测项：0 条**（观感/口径看 PR 截图，由设计师确认）。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| P3-1 | `.uptime` 胶囊不再撑满空列（P3-1） | 无 | 1280×900 首页亮/暗：量 `.uptime` 与其父容器 rect、computed `display`/`width`/`justify-content`、内部内容/分格结构；375×812 也看一次；对照修前 868px；截图 | 按设计师口径收紧（`fit-content` 胶囊按内容宽 / 分格数据卡等），不再 868px 撑满整列；内容居中/分格正常、可读，亮/暗一致；375 不溢出 | 待测 |
| P3-2 | `/friends/` 触控目标达标（P3-2） | 无 | 375×812 `/friends/`：量 `.fmt-tab`（3 个）、`.fmt-copy`、`.site-footer a` 的宽×高（`getBoundingClientRect`），按设计师最小尺寸口径（如 ≥40×40 / 44×44 / ±hit area）逐项核对；桌面 1280 观感不放大变形；亮/暗截图 | `.fmt-tab`、`.fmt-copy`、页脚链接在移动端达到口径最小触控尺寸（或等效命中区达标），排列不溢出/不重叠；桌面外观无回归 | 待测 |
| P3-3 | 手机搜索面板隐藏 `Esc`（P3-3） | 无 | 375×812 与 1280×900（必要时 `hasTouch`）打开搜索面板：查 `kbd`（Esc）的 `display`/可见性/rect；`Esc` 键仍能关闭面板（键盘）、遮罩点击可关；桌面端仍显示 Esc 提示（按口径）；亮/暗截图 | 窄屏/触屏按口径隐藏 `Esc` 提示（无空白占位/不破坏输入框布局）；桌面端保持显示；搜索打开/Esc/点击遮罩交互均正常 | 待测 |
| P3-4 | 768 头像卡不再拉空（P3-4） | 无 | 768×1024 首页：量 `.widget-profile`（及所在侧栏/列）宽高与布局（列数/max-width/网格）；对照修前 728px；检查其它 widget 与主内容列在同断点不乱；375/1280 不回归；亮/暗截图 | 按设计师口径（如列内 max-width / 2 列网格等），768 头像卡不再单卡拉成 728px 空条；布局协调、其它卡片无错位/溢出 | 待测 |
| P3-5 | 时长/圆角改令牌 + 守卫（P3-5） | 无 | ① 读 `tokens.test.ts` 新增断言：`--dur-fast`（及 `--radius-*` 等）令牌成对声明、组件/样式里 `0.15s`/`0.2s` 与 `border-radius: 8/10/12/14/16px` 写值走令牌，守卫带自检；② 全仓 grep 旧写值（`src/**/*.astro`、`src/**/*.css`）：应只在令牌定义/注释/允许列表内，组件内 0 命中；③ **反证**：临时恢复一处旧写值（或旧片段样本喂守卫）必须红，还原后绿；④ 亮/暗关键组件圆角/过渡 computed 值与原数值等值或按口径（视觉无回退） | 时长/圆角统一走令牌；源扫描守卫有效且自检在；组件内旧写值 0 命中；视觉与动效无回退 | 待测 |
| P3-6 | skip link 全站可达（P3-6） | 无 | 1280×900 首页/文章页/`/friends/`：加载后首次按 Tab → 首个焦点应是「跳到正文」skip link（可见焦点环/显形样式）；按 Enter 后 `document.activeElement`/滚动落到 `#content`（或 main）正文起点；继续 Tab 顺序正常；不按 Tab 时视觉隐藏不占位；亮/暗截图 | 全站（BaseLayout）有 skip link，首个 Tab 即聚焦且聚焦可见，Enter 跳到正文主内容；未聚焦时不占版面；不破坏原有 Tab 顺序 | 待测 |
| R-1 | 既有交互/页面回归冒烟 | 无 | 1280 首页：搜索开/Esc 关、桌宠悬停面板（ISSUE-003 行为）、Hero 位置/底托；375 首页无横向滚动；`/blog/`、`/series/`、`/friends/` 200 正常；`npm test` 原 190 条全过 | 既有验收行为（REQ-001/ISSUE-002/003/004）无退步 | 待测 |
| G1 | 三件门禁与改动面 | 无 | 分支上跑 `npm test`、`npm run build`、`npm run check`；`git diff --name-only 8596319..HEAD` 核对改动清单（按架构师验收点）；HC-1 起手式扫改动文件无裸色值；确认无关文件未动 | `npm test` 全过（原 190 + 新增守卫）；`npm run build` 33 页；`npm run check` 0 errors；改动面与验收点一致；HC-1 通过 | 待测 |
| G2 | 合入后线上复核 | 环境:合入 master 后生产自动部署 | 合入并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：P3-1（1280 `.uptime` 宽度）、P3-2（375 `/friends/` 触控目标）、P3-3（375 搜索 Esc 隐藏/1280 显示）、P3-4（768 头像卡宽）、P3-6（首 Tab skip link），截图留证 | 线上与本地一致；零 pageerror / 无新增 console error | 待测 |

## 结果

> 编码完成后按轮次追加；每条结果记版本（分支 commit）。

- `npm test`：待编码后重跑（基线 13 文件 190 通过）
- `npm run build`：待编码后重跑（基线 33 页）
- `npm run check`：待编码后重跑（基线 0 errors / 0 warnings / 8 hints）
- 页面检查：待编码后 `npm run dev` 逐条截图留证
- 线上复核：待合入 master 自动部署后执行（G2）

## 未覆盖 / 风险

- 架构师「修复方向与验收点」与设计师口径（P3-1 fit-content / 分格数据卡；P3-2 触控最小尺寸数值；P3-3 Esc 隐藏断点/触屏范围；P3-4 768 头像卡具体做法；P3-5 令牌命名与允许保留的写值；P3-6 skip link 文案/目标）尚未回写；落定后按验收点逐条对齐并同步本计划。
- 触控目标含「等效命中区」（如伪元素/内边距扩展）时以实际可点包围盒为准，按验收点口径测。
- P3-5 的 grep 会包含注释/令牌定义/第三方样式（vendor、shiki 等），按验收点允许列表核对，不误判。
- 线上复核在合入自动部署后执行，执行前确认线上已是新构建。
