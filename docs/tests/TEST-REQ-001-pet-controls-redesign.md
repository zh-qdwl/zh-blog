---
id: TEST-REQ-001
title: REQ-001 桌宠控制区右侧展开重设计 · 测试计划与报告
status: passed
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
各仓 commit: my-blog@e8773e5（分支 req/REQ-001-pet-controls-redesign）
来源引用:
  - docs/requirements/REQ-001-pet-controls-redesign.md
  - docs/specs/SPEC-1-pet-controls-redesign.md
  - docs/design/REQ-001-pet-controls-redesign/prototype.html
---

# TEST-REQ-001 · REQ-001 测试计划

## 范围

REQ-001 的 10 条验收 + SPEC-1 §5 的技术细节验收点。改动面只有 `src/components/ModelWidget.astro`（`.pet-controls` → `.pet-panel` 右侧竖向面板 + `.pet-stage-wrap` + `#pet-restore`）。判据 = REQ-001 验收标准与 SPEC-1 §5 checklist；视觉以设计师定稿原型 `prototype.html` 为准。
不测（超范围）：原型里的加载占位/失败兜底（`data-state='loading'|'error'` / `#pet-retry`，SPEC-1 明示本期不做）；手机端不展示桌宠的现行行为只做「不出现」回归。

## 修前基线（master e36c87e / 当前线上）

- 门禁基线：`npm test` 9 文件 162 通过 · `npm run build` 33 页 · `npm run check` 0 errors / 0 warnings / 8 hints。
- 桌宠现状（线上实测，截图与 `baseline.json` 在 `~/.config/alma/scratch/req001-prep/`）：
  - 桌面 1280×900：`#pet-widget` 左下 fixed；`.pet-controls` 固定在桌宠**下方**（rect [10,838,162,54]，`belowPet:true`），默认 `opacity:0`，`:hover` 或 `data-mode='off'` 显示。
  - 现行按钮：`#pet-live2d` / `#pet-kuro`（`aria-pressed`）；看板娘显示 `#ms-refresh` / `#ms-skin`，打字猫显示 `#kuro-skin` / `#kuro-sound`（`aria-pressed`）；`#ms-toggle` 收起/恢复。
  - `localStorage`：`kanban-mode`（`2d`/`off`）、`pet-kind`（`live2d`/`kuro`）、`kanban-skin`、`kuro-skin`、`kuro-sound`（`1`/`0`）；刷新保留。
  - ≤640px：`#pet-widget` `display:none`。

## 用例

前置说明：本项目无独立镜像/容器部署；桌面项在本机分支 worktree 用 `npm run dev` 真 Chrome 实测（截图留证）；「线上复核」项前置为合入 master 后 Cloudflare Pages 自动部署完成（`环境:合入 master 后生产自动部署`）。
**向 DevOps 的环境需求：0 条**（本机验证 + 合入后自动部署，无需备环境/账号）。
**向负责人预告的真人陪测项：0 条**（无登录/扫码/人工判断项；亮暗视觉观感由设计师看截图确认）。
视口：桌面 1280×900 / 1280×720 / 1024×600，窄屏 375×812；亮/暗两套主题。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| T1 | 不悬停时面板不可见、不挡正文（REQ-1） | 无 | 桌面 1280×900 打开 `/` 与 `/blog/hello-world/`（亮/暗各一次），不把鼠标移到桌宠上：查 `.pet-panel` computed `opacity` / `pointer-events` / 可视性，页面左下角除桌宠本体外是否有按钮组（`.pet-controls` 应不存在；`.pet-panel` 无按钮可见） | `.pet-panel` `opacity === '0'` 且 `pointer-events === 'none'`；不悬停时无可见按钮组挡正文 | ✅ 通过（第 1 轮） |
| T2 | 悬停后控制面板出现在桌宠右侧、不挤动桌宠（REQ-2） | 无 | 鼠标移到桌宠本体（`.pet-stage-wrap` / `#live2d-container` 可见区域）中心，等待过渡（~250ms）：量 `#pet-panel` rect.left 与 `.pet-stage-wrap` rect.right，量悬停前后 `#live2d-container` / `#kuro-stage` 的 rect；检查桌宠下方是否有按钮 | 面板 `rect.left ≈ stageWrap.right + 10`（±1px）；桌宠下方无任何按钮；悬停前后桌宠 rect 完全不变（不被挤动）；面板 `opacity:1` / `pointer-events:auto` | ✅ 通过（第 1 轮） |
| T3 | 面板几何：不重叠、底对齐、不出视口、按钮完整（REQ-3 + 技术细节） | 无 | 分别在 **1280×720** 与 **1024×600** 视口、看板娘与打字猫两种状态（宽 135 / 200）下：量 `#pet-panel` 与 `#pet-widget` 的四边、`width`、`bottom`；`getComputedStyle(panel).left` 解析值；检查每个面板按钮 rect 是否在面板/视口内且无横向裁剪（scrollWidth ≤ clientWidth）；查 `.pet-widget` 静置 `bottom:16px`、dock `z-index:90` | 面板与桌宠不重叠（`panel.left ≥ pet.right`）；`panel.bottom === pet.bottom`（±1px，底部对齐）；四边均在视口内（left≥0∧right≤innerWidth∧top≥0∧bottom≤innerHeight）；`width === 142`；按钮全部完整可见可点、无横向裁剪；computed `left` 解析为 145px（看板娘）/ 210px（打字猫）；静置 bottom 16px | ✅ 通过（第 1 轮） |
| T4 | 切换到另一只桌宠后只显示适用的操作（REQ-4） | 无 | 悬停展开面板 → 点 `#pet-kuro`（打字猫）→ 记录 `data-pet`、`aria-pressed`、各按钮 `offsetParent`/可见性；再点 `#pet-live2d` 切回；两种状态截图 | 切到打字猫：`data-pet='kuro'`、`#pet-kuro[aria-pressed='true']`、`#pet-live2d[aria-pressed='false']`、`#ms-refresh`/`#ms-skin` 隐藏、`#kuro-skin`/`#kuro-sound` 显示、`#ms-toggle` 始终显示；切回看板娘反之；`#pet-current` 同步为 `打字猫 · …` / `看板娘 · …` | ✅ 通过（第 1 轮） |
| T5 | 各操作在右侧面板里正常生效（REQ-5） | 无 | ① 看板娘：点 `#ms-refresh` 看 `is-loading` 出现并于 ~1.2s 后消失、画面恢复；点 `#ms-skin` 看切到下一个模型、`localStorage['kanban-skin']` 变化、`#pet-current` 变 `看板娘 · {新 id}`、按钮文案恒为「换装」、title 带 `换装（当前：{新 id}）`；② 打字猫：点 `#kuro-skin` 看 `localStorage['kuro-skin']` 变化、`#pet-current` 变 `打字猫 · {猫名}`、`#kuro-skin` title 带当前猫名、按钮文案恒为「换猫」；点 `#kuro-sound` 看 `aria-pressed` 取反、title 在「开启猫叫音效/关闭猫叫音效」切换、`localStorage['kuro-sound']` 在 `1`/`0` 切换、`.ico-sound-off/.ico-sound-on` 随 `aria-pressed` 切显隐、文本恒为「音效」 | 四类操作点击即生效且与现状行为一致；持久化 key 与值域不变；按钮文案固定、当前值由 `#pet-current` + title 展示 | ✅ 通过（第 1 轮） |
| T6 | 收起与恢复胶囊（REQ-6） | 无 | 悬停展开 → 点 `#ms-toggle`：查 `data-pet`/`data-mode`、`.pet-stage-wrap` 与 `.pet-panel` 的 display、`#pet-restore` 的 display/高度/文案/`aria-label`、`localStorage['kanban-mode']`、`document.activeElement`；鼠标移开（不 hover）直接点 `#pet-restore`：查 `data-mode` 回到 `2d`、记住的种类/皮肤恢复、焦点位置、`localStorage['kanban-mode']`；亮/暗截图 | 收起后 `data-mode='off'`、`.pet-stage-wrap` 与 `.pet-panel` `display:none`；`#pet-restore` 可见（`inline-flex`，36px 高，含爪印图标 +「桌宠」，`aria-label="叫回桌宠"`）且不依赖 hover 可直接点；收起后焦点在 `#pet-restore`；点恢复后 `data-mode='2d'`、按记住的种类/皮肤回来、`document.activeElement === #pet-live2d`；`kanban-mode` 在 `off`/`2d` 间正确写 | ✅ 通过（第 1 轮） |
| T7 | 移入面板不闪断、移出后隐藏（REQ-7） | 无 | 悬停桌宠展开 → 鼠标沿桌宠右缘缓慢移向面板（经过 10px 空隙，含在空隙中停留检查）→ 再移到页面其他区域（正文）；记录面板 opacity/pointer-events 变化、是否 `isOpen` 中断；查 `.pet-panel::before` 桥接宽度（≈12px） | 经过空隙和移入面板时面板保持展开（不闪断）；移到非桌宠/非面板区域后 `opacity:0`、`pointer-events:none`，正文不再被挡 | ✅ 通过（第 1 轮） |
| T8 | 刷新后五项记忆保留 + `?kanban=off`（REQ-8） | 无 | 设一组状态（如打字猫 + 换一只猫 + 音效开 + 换装皮肤）→ 刷新页面逐项核对 5 个 `localStorage` key 与 DOM/`#pet-current`；再测：收起态刷新仍收起且恢复胶囊在；`?kanban=off` 强制收起；`?kanban=2d` 覆盖 | 刷新后 `pet-kind` / `kanban-skin` / `kuro-skin` / `kuro-sound` / `kanban-mode` 均被沿用：收起态刷新仍收起、打字猫+猫皮肤刷新仍是那只猫、音效开关保持；`?kanban=off` 仍能强制收起 | ✅ 通过（第 1 轮） |
| T9 | 键盘 Tab、焦点展开、焦点环、可读名称（REQ-9） | 无 | 桌面 1280×900 用键盘：Tab 进入桌宠控制区，记录焦点顺序、面板是否因 `:focus-within` 展开、当前焦点元素的 `outline`（样式/颜色/宽度）与可读名称（文本或 `aria-label`，非纯图标）；收起态下 Tab 只能到 `#pet-restore`、面板内按钮不可达（面板 `display:none`）；点收起后焦点在 `#pet-restore` | Tab 依次聚焦 `#pet-live2d` → `#pet-kuro` → `#ms-refresh` → `#ms-skin` → `#ms-toggle`（看板娘）或 `#pet-live2d` → `#pet-kuro` → `#kuro-skin` → `#kuro-sound` → `#ms-toggle`（打字猫）；焦点进入即展开（`:focus-within`）；可见焦点环（全局 `:focus-visible` `2px solid var(--link)`）；每个按钮有可读文本/`aria-label`；收起态 Tab 可达 `#pet-restore`、面板按钮不可达 | ✅ 通过（第 1 轮） |
| T10 | 375px 窄屏不出现桌宠与控制区（REQ-10） | 无 | 375×812 打开 `/`、`/blog/hello-world/`（亮/暗）：查 `#pet-widget`（含快照/面板/恢复胶囊）computed display 与是否有可见节点；确认无横向溢出 | `#pet-widget` 整体 `display:none`，页面不出现桌宠、面板、恢复胶囊；与修前一致；无横向滚动 | ✅ 通过（第 1 轮） |
| T11 | 层级与遮挡：搜索遮罩盖住桌宠（技术细节） | 无 | `git grep -n "z-index" -- src/components/ModelWidget.astro src/components/SearchPanel.astro` 复核 dock 90 < 遮罩 100；桌面滚动后打开搜索：对桌宠中心与面板位置做 `document.elementFromPoint`，查命中 `#search-overlay`；关闭后恢复 | z-index dock 90、遮罩 100；搜索遮罩打开时盖住桌宠与面板且点不到；关闭后恢复 | ✅ 通过（第 1 轮） |
| T12 | 亮/暗主题面板视觉 + 减弱动效（技术细节） | 无 | 亮/暗主题下分别悬停展开看板娘/打字猫面板截图（交设计师确认）：查 `background`/`border`/选中态 `aria-pressed` 的 `--brand-soft`/`--brand` 令牌生效；DevTools 模拟 `prefers-reduced-motion: reduce` 后悬停：查 `.pet-panel`/`.pet-stage-wrap`/`.pet-tab`/`.pet-btn`/`.pet-restore` 的 `transition-duration`/computed transition 为 none 或 0s，面板立即出现/消失 | 亮/暗下 `--card` 底、`--border` 边、选中态 `--brand-soft`/`--brand` 观感正常（设计师确认）；reduced-motion 下无过渡动画 | ✅ 通过（第 1 轮） |
| T13 | 门禁与改动面（SPEC-1 §5 / HC-1） | 无 | 分支上跑：`npm test`、`npm run build`、`npm run check`；按 HC-1 起手式扫 `src/components/ModelWidget.astro` 的裸色值（十六进制 / rgb( 均 0 命中）；`git diff --name-only` 核对改动文件 | `npm test` 9 文件 162 通过（不新增/不改 `src/**/*.test.ts`）；`npm run build` 33 页；`npm run check` 0 errors；ModelWidget.astro 无裸色值（HC-1）；源码改动只有 `src/components/ModelWidget.astro`（外加 docs/tests 本文件） | ✅ 通过（第 1 轮） |
| T14 | 合入后线上复核（核心项） | 环境:合入 master 后生产自动部署 | 合入 master 并 Cloudflare Pages 自动部署后，在 https://blog.zhgyx.dpdns.org/ 重跑 T1–T10 的可线上化项（面板右侧几何/底对齐、切换、操作、收起恢复、刷新记忆、Tab 焦点、375 隐藏、搜索遮罩层级），截图留证 | 线上行为与本机轮一致，无回归 | 待合入后复核 |

## 结果 · 第 1 轮（分支 req/REQ-001-pet-controls-redesign @ e8773e5，本机）

- 环境：本机 worktree `E:/github/my-blog-wt/REQ-001`（Node v24.23.0 / npm 11.13.0）；无登录项（身份：无）；视口 1280×900 / 1280×720 / 1024×600 / 375×812，亮/暗两套。
- `npm ci`：成功
- `npm test`：**9 个文件 / 162 通过 / 0 失败**（不新增/不改 `src/**/*.test.ts`）
- `npm run build`：**通过，33 页**
- `npm run check`：**退出 0，0 errors / 0 warnings / 8 hints**
- HC-1：`git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" -- 'src/components/ModelWidget.astro'` 0 命中；`git diff --name-only e36c87e..HEAD` 源码仅 `src/components/ModelWidget.astro`（其余为 docs）
- 证据：`~/.config/alma/scratch/req001-evidence/`（截图 11 张 + `results.json`）

逐条结果：
- **T1 ✅** 4 组合（亮/暗 × `/`、`/blog/hello-world/`）：`.pet-panel` opacity `0`、pointer-events `none`、`.pet-controls` 不存在、面板可见按钮 0。截图 `T1-idle-1280-light.png`。
- **T2 ✅** 悬停桌宠中心：`panel.left − stageWrap.right = 10.0px`、opacity `1`、pointer-events `auto`；桌宠下方按钮 0；悬停前后 `#live2d-container` 视觉 rect 不变 `[8,704,135,180]`。截图 `T2-hover-1280-light-live2d.png`。
- **T3 ✅** 1280×720 与 1024×600 × 亮/暗 × 看板娘/打字猫 **8/8 全通过**：不重叠、底对齐（±1）、四边在视口内、`width === 142`、面板按钮 5/5 完整不裁剪、computed `left` = `145px`/`210px`、gap 10px、静置 `bottom:16px`、z-index 90；面板底色亮 `rgb(255,255,255)` / 暗 `rgb(17,26,43)`，边框亮 `rgb(227,232,239)` / 暗 `rgb(31,42,61)`。
- **T4 ✅** 切打字猫：`data-pet='kuro'`、`#pet-kuro[aria-pressed='true']`、`#pet-live2d[aria-pressed='false']`、`#ms-refresh`/`#ms-skin` 隐藏、`#kuro-skin`/`#kuro-sound` 显示、`#ms-toggle` 始终显示；切回看板娘反之；`#pet-current` 同步（`打字猫 · 小黑猫` / `看板娘 · …`）。截图 `T4-kuro-panel.png`。
- **T5 ✅** 刷新：`#ms-refresh.is-loading` 点击后出现、~1.6s 后消失；换装：`kanban-skin koharu→shizuku`、`#pet-current` = `看板娘 · shizuku`、`#ms-skin-label` = 换装、title = `换装（当前：shizuku）`；换猫：`kuro-skin black→ragdoll`、`#pet-current` = `打字猫 · 布偶猫`、title = `换一只猫（当前：布偶猫）`、label = 换猫；音效：`aria-pressed false→true`、title `关闭猫叫音效`、`localStorage['kuro-sound']='1'`、`.ico-sound-off` none / `.ico-sound-on` block、文本恒为「音效」。截图 `T5-kuro-ops.png`。
- **T6 ✅** 收起：`data-mode='off'`、`.pet-stage-wrap`/`.pet-panel` display none、`#pet-restore` inline-flex 77×36（高 36）、文本「桌宠」、`aria-label="叫回桌宠"`、pointer-events auto、焦点 `pet-restore`、`kanban-mode='off'`；鼠标移开后 `elementFromPoint` 命中恢复胶囊自身；点恢复：`data-mode='2d'`、pet 仍 `kuro`（记住的种类回来，`#pet-current`=`打字猫 · 小黑猫`）、焦点 `pet-live2d`、`kanban-mode='2d'`、胶囊隐藏。截图 `T6-collapsed.png` / `T6-restored.png`。
- **T7 ✅** 悬停后鼠标经 10px 空隙中点、再到面板内，面板保持 opacity 1 / pointer-events auto（不闪断）；`::before` 桥宽 `12px`；移到正文区域后 opacity `0`、pointer-events `none`。
- **T8 ✅** 设「看板娘换装 shizuku + 打字猫布偶猫 + 音效开」后刷新：5 个 key（`kanban-mode/pet-kind/kanban-skin/kuro-skin/kuro-sound`）全部沿用，DOM 为 `kuro` + `打字猫 · 布偶猫` + `aria-pressed=true` + `关闭猫叫音效`；收起态刷新仍 `off` 且恢复胶囊 inline-flex；存储 `off` 时 `?kanban=2d` 覆盖回 2d；空存储 `?kanban=off` 强制收起 + 胶囊显示。
- **T9 ✅** Tab 顺序：`#pet-live2d → #pet-kuro → #ms-refresh → #ms-skin → #ms-toggle`；每个按钮有可读文本（看板娘/打字猫/刷新/换装/收起），焦点环 `solid 2px rgb(3,105,161)`（`--link`）；焦点进入后（等 220ms 过渡）`#pet-panel` opacity 1、translate 0；收起态循环 Tab 只命中 `#pet-restore`、面板按钮 `offsetParent` null（不可达）。截图 `T9-focus-panel.png`。
- **T10 ✅** 375×812 亮/暗 × `/`、`/blog/hello-world/`：`#pet-widget` display `none`、无可见后代、`scrollWidth==innerWidth==375`。截图 `T10-mobile-375-light/dark.png`。
- **T11 ✅** `#pet-widget` z-index 90；搜索遮罩 z-index 100；打开搜索时桌宠中心位置 `elementFromPoint` 命中 `#search-overlay`（非桌宠）；Esc 关闭后命中回到桌宠内。
- **T12 ✅** 亮/暗主题面板截图 4 张（`T12-panel-1280-{light,dark}-{live2d,kuro}.png`），底色/边框/选中态令牌生效；`prefers-reduced-motion: reduce` 命中时 `.pet-panel`/`.pet-stage-wrap`/`.pet-tab`/`.pet-btn`/`.pet-restore` 的 `transition-property` 均为 `none`（Chromium 把 0s 序列化为 `1e-05s`，等同无过渡），悬停面板立即可见（opacity 1）。
- **T13 ✅** 三件门禁全过（见上）；ModelWidget.astro 无裸色值；源码改动仅该文件。本轮不涉及 `src/lib/` 纯数据层，无新增单测为预期。
- **T14**：待合入 master 自动部署后线上复核。

**通过率：13 / 13（T1–T13 全部通过；T14 为合入后线上复核项，待执行）。**

## 未覆盖 / 风险

- 桌宠/看板娘依赖 Live2D 引擎与外网 CDN 模型加载，离屏/无头环境下部分画布渲染可能不完整；以 DOM/几何/状态断言 + 截图为准，必要时等网络空闲后再量。
- 面板展开有约 `--dur` 过渡，量几何前需等待过渡完成（~300ms），避免读到中间帧。
- 设计师视觉确认（亮/暗观感、原型一致性）以截图在 PR #4 评论交付，不计入自动化判据。
- 原型中不落地的 loading/error 兜底（`#pet-retry` 等）不在本计划验收范围（SPEC-1 §7.4）。
- 线上复核在合入自动部署后执行，期间线上可能短暂为旧版本，需确认新版本已生效再记录结果。
