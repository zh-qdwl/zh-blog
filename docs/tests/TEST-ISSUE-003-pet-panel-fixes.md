---
id: TEST-ISSUE-003
title: ISSUE-003 桌宠面板焦点保持/侧栏遮挡/hover 与平板策略 · 测试计划与报告
status: passed
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
各仓 commit: my-blog@2ba0f3f（分支 fix/ISSUE-003-pet-panel-fixes）
来源引用:
  - docs/issues/ISSUE-003-pet-panel-fixes.md（含架构师 e98667f「修复方向与验收点」与设计师 PR #6 口径）
---

# TEST-ISSUE-003 · ISSUE-003 测试计划

## 范围

ISSUE-003：**P1-a + P2-2** 鼠标点按钮后不粘住 + hover-intent 延迟（JS 输入模态 + `data-panel` 状态机，120ms 开 / 160ms 关 / 键盘 0ms）；**P1-b** 侧栏/文章页避让（页脚 `--pet-safe: 240px` + `≤960` 0.8× + `(hover:none)` 隐藏并跳过挂载）；**P2-1** 暗色面板边界（新令牌 `--surface-raised`/`--border-raised`）；**P3（本期做，对应 P2-3）** 合并标题行（`#pet-current` 顶部单行 + aria-live）、桌宠悬停上浮 2px。
判据 = `docs/issues/ISSUE-003-pet-panel-fixes.md`「修复方向与验收点」（e98667f）+ 设计师 PR #6 口径。
回归基线：REQ-001 行为不能退步（1280 尺寸仍 135/200、面板 142 / gap 10 / 底对齐、切换/操作/收起恢复/记忆/Tab/375 隐藏、z 90/100）；注意两处新口径：① 0.8× 只作用于 641–960 鼠标窗口；② 悬停上浮 2px 期间底对齐按「静置或相对 dock 底边」判，不拿悬停中 ±1px 误判。
不纳入：256 缩按钮/减少字号、loading/error 兜底、拖拽、停靠页脚、`(hover:none)` 点按开合（B 案待负责人拍）。

## 修前基线（分支 fix/ISSUE-003-pet-panel-fixes @ b39a317，基于 master 8134b4b）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-003`，Node v24.23.0 / npm 11.13.0；`npm ci` 成功。
- 门禁：`npm test` **10 文件 / 170 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- 线上复现（生产 https://blog.zhgyx.dpdns.org/，master 8134b4b；证据 `~/.config/alma/scratch/issue003-baseline/`）：
  - **P1-a**：悬停桌宠 → 点 `#ms-refresh` → 鼠标移到 (800,300) 等 600ms：`hover=false`、`focus-within=true`、`activeElement=#ms-refresh`、`:focus-visible=false`，但 `.pet-panel` `opacity:1`、`pointer-events:auto`。截图 `P1a-after-click-mouseout.png`。
  - **P1-b**：1280×900 `/blog/`：「分类」卡 rect `[60,560,260,239]` 与桌宠视觉盒 `[8,704,135,180]` 重叠；点 (100,717)/(100,758)/(110,760)/(90,740) `elementFromPoint` 命中 `#live2d-container` 而非分类链接；页脚 `padding` 32px、无安全区。截图 `P1b-blog-1280x900.png`。768×1024 hasTouch：`(hover:none)` / `(pointer:coarse)` 命中、`#pet-widget` 仍 `display:block`。
  - **P2**：暗色面板 bg `rgb(17,26,43)` / border `rgb(31,42,61)`（1.21:1）；`transition 0.22s`，悬停即开始展开（无 120ms intent 延迟）。截图 `P2-dark-panel.png`、`P2-tablet-768.png`。

## 用例

前置说明：本项目无独立镜像/容器部署；页面项在本机分支 worktree 用 `npm run dev` 真 Chrome 实测并截图（亮/暗、1280×900、768×1024 触屏模拟与桌面鼠标、375×812）；线上复核前置为合入 master 后 Cloudflare Pages 自动部署完成。
**向 DevOps 的环境需求：0 条**；**向负责人预告的真人陪测项：0 条**（暗色边界 / 延迟 / 平板策略以设计师口径 + 截图确认为准）。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| P1A-1 | 鼠标点面板按钮后移出不粘住（P1-a） | 无 | 1280×900 首页/文章页：悬停桌宠 → 依次点 `#ms-refresh`、`#ms-skin`、`#pet-kuro`、`#kuro-skin`、`#kuro-sound` → 鼠标移到 (800,300)，等 ~600ms（160ms 离开延迟 + 220ms 过渡）：查 `.pet-panel` computed opacity / pointer-events、`#pet-widget` `data-panel`、`:hover` / `:focus-within`、`activeElement` | 各按钮操作照常生效；移出后面板收起：`data-panel === 'closed'`、`opacity === '0'`、`pointer-events === 'none'`；即使 `activeElement` 仍是刚点的按钮也不因残留焦点展开（不再用裸 `:focus-within` 当展开条件） | ✅ 通过（第 1 轮） |
| P1A-2 | 收起/叫回（鼠标）与键盘焦点路径（P1-a） | 无 | ① 鼠标：点 `#ms-toggle` → off 态、`#pet-restore` 可点、面板不展开；鼠标点 `#pet-restore` 叫回 → `document.activeElement !== #pet-live2d`（不抢焦点）；鼠标移到 (800,300) 等 ~600ms → 面板 `opacity:0` / `data-panel:'closed'`；② 键盘（鼠标不在桌宠上）：Tab 进面板按钮（`:focus-visible`）→ `data-panel === 'open'` 立即（focusin 后 ≤50ms，不等 120ms）、焦点环 2px `--link`；面板内 Enter/Space 操作后焦点保留、面板保持展开；Tab 走完面板离开 widget → `data-panel === 'closed'` 立即（0ms，不套 160ms）；收起态 Tab 只达 `#pet-restore`，键盘 Enter 叫回 → 焦点 `#pet-live2d` 且面板立即展开 | 鼠标路径：叫回不抢焦点、移开即收（600ms 内 opacity 0）；键盘路径：进入立即开 / 离开立即关 / Tab 顺序与焦点环正常 / 收起态仅恢复胶囊可达 / 键盘叫回焦点回首项并立即展开 | ✅ 通过（第 1 轮） |
| P1A-3 | `pet-panel.test.ts` 守卫与反证（P1-a） | 无 | ① `npm test` 看新增 `src/lib/pet-panel.test.ts`：`isKeyboardActivation(0)===true`、`isKeyboardActivation(1)===false`；`PET_OPEN_DELAY_MS ∈ [100,150]`、`PET_CLOSE_DELAY_MS === 160`；自检（恒 true / 0ms / 500ms 伪实现判失败）；源扫描 `ModelWidget.astro`：不得含 `.pet-widget:is(:hover, :focus-within)` 或裸 `:focus-within` 展开条件；须有 `.pet-widget[data-panel='open'] .pet-panel`、延迟常量、`pointerenter`/`pointerleave`、`focusin`/`focusout`、`modality` 区分、`isKeyboardActivation` 用于 `#pet-restore` 焦点转移；② **反证**：临时把 `ModelWidget.astro` 改回旧写法（裸 `:focus-within` / 无 `data-panel` / 无延迟）跑对应断言必须红，还原后绿 | 纯函数与源扫描断言齐全且对旧写法敏感、自检有效、`npm test` 全绿 | ✅ 通过（第 1 轮） |
| P1B-1 | 1280 侧栏页页底不遮挡分类卡/链接（P1-b） | 无 | 1280×900 亮/暗打开 `/blog/`、`/tags/`、`/categories/`、`/archive/`、`/series/`：① `getComputedStyle(.site-footer).paddingBottom === '240px'`；② `scrollTo(0, scrollHeight)` 滚到页底后，`aside.sidebar > .card` 全部 `rect.bottom ≤ #pet-widget` rect.top；③ 页底时在「分类」卡链接/页脚链接中心 `elementFromPoint` 命中链接/文字而非 `#live2d-container`/`#pet-widget`，实际点击可跳转；截图 | 页脚安全区 240px 生效；页底时侧栏所有卡（含「分类」）与链接在桌宠上方且可点；亮/暗正常。**滚动中段桌宠短暂掠过内容属固定层常态，不判缺陷** | ✅ 通过（第 1 轮） |
| P1B-2 | 1280 文章页页底正文/表格不被遮挡（P1-b） | 无 | 1280×900（亮/暗）`/blog/tmux-guide/`、`/blog/pocket-tools/`：滚到页底后 `.prose` 最后一个块级元素（含表格/代码块）`rect.bottom ≤ pet.top`；末段 `elementFromPoint` 命中正文；`scrollWidth <= innerWidth`；页脚 padding 240px；截图 | 页底时正文末块（含表格/代码块）在桌宠上方、末段文字可选中/链接可点、无横向溢出；滚动中段掠过不判缺陷 | ✅ 通过（第 1 轮） |
| P1B-3 | 768×1024 触屏 `(hover:none)` 默认 A：隐藏 + 跳过挂载（P1-b / P1-b-3） | 无 | 触屏模拟（`hasTouch`、`isMobile`，`(hover:none)` 命中）768×1024 打开 `/blog/`、`/`：查 `#pet-widget` computed display、`.site-footer` padding-bottom、页面是否插入 `/live2d.min.js` `<script>` / 是否请求 kurocat vendor chunk、localStorage 是否被写、是否留 240px 空白；截图 | `#pet-widget` `display:none`（桌宠/面板/恢复胶囊均不出现）；页脚 padding-bottom `32px`；无 `/live2d.min.js` script 注入、无 kurocat 引擎 chunk 请求（初始化 `matchMedia('(hover:none)')` 直接 return）；不写 localStorage；无多余 240px 空白 | ✅ 通过（第 1 轮） |
| P1B-4 | 768×1024 桌面鼠标 `(hover:hover)`：0.8× 桌宠（P1-b） | 无 | 768×1024 无 touch（`hover:hover`）打开 `/` 与 `/blog/`：悬停看板娘与打字猫：量 `.pet-stage-wrap` rect（看板娘 108×144 / 打字猫 160×168）、`#live2d-container` computed transform（`matrix(0.36, …)`）、面板 computed `left`（≈118px/170px）、宽 142、`bottom` 相对 dock 对齐、页脚 padding-bottom 240；滚到页底正文末块不被压；截图 | 768 鼠标窗口桌宠可见且 0.8×（108×144 / 160×168）；面板仍贴新右缘 +10、宽 142、底对齐；页脚 240px；页底内容在桌宠上方 | ✅ 通过（第 1 轮） |
| P1B-5 | 375×812 与其它页页脚回归（P1-b） | 无 | 375×812 亮/暗打开 `/`、`/blog/`：`#pet-widget` display none、`.site-footer` padding-bottom 32px、无横向滚动；1280 首页 `/`、404 页：页脚 padding-bottom 240 且不压页脚以上内容 | 375 桌宠不出现、页脚 32 无多余空白、无横向滚动；1280 其它页页脚 240 安全区生效 | ✅ 通过（第 1 轮） |
| P2-1 | 暗色面板边界新令牌与亮色不变（P2-1） | 无 | ① `npm test` 看 `tokens.test.ts` 新断言：亮/暗成对声明 `--surface-raised` / `--border-raised`；亮两枚 == `--card` / `--border`；暗 `border-raised` 对 `surface-raised` ≥1.8（1.92）且对 `--card` ≥2.0（2.29），自检旧 `--border` 值 1.21 判不达标；亮暗 `--text-soft`/`--link` 对 `--surface-raised` ≥4.5；选中底合成后 `--text`/`--link` ≥4.5（暗 8.99/5.17）；② 暗色 `/`、`/blog/` 悬停面板：computed bg `rgb(26,41,66)`（#1a2942）、border-color `rgb(64,85,115)`（#405573）、box-shadow 含 inset 顶部高光 `rgba(255,255,255,0.08)`；③ 亮色：面板 bg `rgb(255,255,255)`、border `rgb(227,232,239)`、box-shadow 仅 `--shadow-lift`（无 inset）；选中 tab 仍 `--brand-soft` 底 + `--brand` 边；hover 未选中底为 `color-mix` 新值（≈#f4f4f4）；截图亮/暗交设计师确认 | 新令牌/断言绿且自检有效；暗色面板轮廓可辨（bg/border/inset 高光实测符合口径）；亮色基础 surface/border/shadow 不变、hover/分隔线按新口径；HC-1 组件无裸色值 | ✅ 通过（第 1 轮） |
| P2-2 | hover-intent 120/160 延迟（P2-2） | 无 | 桌面 1280×900：鼠标从远处移入桌宠，按 `data-panel` / opacity 采样：进入后 100ms 仍 closed、~120ms（±20ms 抖动）才 open、等 ~500ms 后 `opacity:1`；120ms 内移出 → 全程未显示；已展开后移出 → ~160ms（±20ms）后 closed/opacity 0；宽限内重新进入 → 取消收起保持展开；鼠标经 10px 桥移入面板不触发离开、不重新计时；键盘 focus 0ms（见 P1A-2）；`prefers-reduced-motion` 下过渡归零但 120/160 功能延迟保留 | 进入 120ms 后才展开（100ms 采样仍 closed）；120ms 内离开不闪出；离开 160ms 后才收起（宽限内回来取消）；桥接不重置计时；键盘 0ms；reduced-motion 过渡 0 但延迟仍在 | ✅ 通过（第 1 轮） |
| P2-3 | P3 合并标题行 / `aria-live` / 悬停上浮 2px（本期做） | 无 | ① DOM：面板内首元素为 `#pet-current`（`aria-live="polite"`、`aria-atomic="true"`）、无 `.pet-panel-title`、底部无第二条 `.pet-current`；面板高度约 233–235px（≤240，修前 260.7）；② 文案：初始 `桌宠 · koharu`；换装 → `桌宠 · {下一个模型 id}`；切打字猫/换猫 → `桌宠 · {猫名}`（如 `桌宠 · 大肥鱼`）；长文案 ellipsis 一行；③ 按钮 `.pet-tab,.pet-btn` computed height 仍 32px、字号 0.82rem、面板 padding 8px、组 gap 3px；④ 悬停桌宠：`.pet-stage-wrap` 过渡后 computed translate `0px -2px`（rect.top 静置 -2px、宽高不变），移开回 `0px 0px`；面板仍左缘贴桌宠右缘 +10、宽 142；静置底对齐 ±1；reduced-motion 无过渡瞬时到位；off 态不生效；截图 | 只有顶部一条标题行（`桌宠 · …`）且 aria-live 播报、面板高 233–235px；按钮尺寸未缩；悬停上浮 2px 可回归、移开复原；底对齐口径正确；reduced-motion 瞬切 | ✅ 通过（第 1 轮） |
| R-1 | REQ-001 核心行为回归（1280 几何 / 切换 / 操作 / 收起恢复 / 记忆） | 无 | 1280×900 亮/暗（静置或相对 dock 底边，悬停上浮 2px 不按 ±1 误判）：悬停面板右缘 +10、width 142、底对齐、不挤出视口；看板娘 stage 仍 135×180 / 打字猫 200×210；切看板娘/打字猫只显适用操作；刷新/换装/换猫/音效生效且 `#pet-current`/title 同步；收起 → `#pet-restore` 胶囊、不 hover 可点、恢复后按记忆回来；5 个 localStorage key 刷新保留、`?kanban=off` 生效 | 与 REQ-001 验收一致，无退步；1280 尺寸不变；面板标题行文案按新口径（`桌宠 · …`） | ✅ 通过（第 1 轮） |
| R-2 | 键盘/层级/窄屏与 641–960 断点回归 | 无 | ① Tab 顺序不变、焦点环、焦点进入立即开/离开立即关；收起态仅 `#pet-restore` 可达；② 搜索遮罩 z 100 盖住桌宠（z 90）；③ 375 隐藏 & 页脚 32（见 P1B-5）；④ 641–960（如 700、800 宽）鼠标窗口 0.8×；961+ 恢复 1×；641 边界与 ≤640 见口径 | 键盘、层级、窄屏、断点行为符合口径、无新回归 | ✅ 通过（第 1 轮） |
| G1 | 三件门禁与改动面 | 无 | 分支上跑 `npm test`、`npm run build`、`npm run check`；`git diff --name-only 8134b4b..HEAD` 核对改动清单（源码/测试仅 `ModelWidget.astro`、`layout.css`、`tokens.css`、`src/lib/pet-panel.ts`（新）、`src/lib/pet-panel.test.ts`（新）、`src/styles/tokens.test.ts` + docs）；`consts.ts` 未改；按 HC-1 起手式扫改动组件裸色值 | `npm test` 全过（基线 10 文件 170 条 + 新增 `pet-panel.test.ts` + `tokens.test.ts` 新断言）；`npm run build` 33 页；`npm run check` 0 errors；改动面与验收点清单一致；HC-1 无裸色值 | ✅ 通过（第 1 轮） |
| G2 | 合入后线上复核 | 环境:合入 master 后生产自动部署 | 合入并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：P1A-1/P1A-2（点击移出不粘、鼠标叫回不抢焦点）、P1B-1（/blog/ 页底分类卡可点）、P1B-3（768 触屏隐藏）、P2-1（暗色面板 bg/border）、P2-2（延迟）、P2-3（标题行/上浮 2px），截图留证 | 线上与本地一致，无回归、零 pageerror / console error | 待合入后复核 |

## 结果 · 第 1 轮（分支 fix/ISSUE-003-pet-panel-fixes @ 2ba0f3f，本机）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-003`（Node v24.23.0 / npm 11.13.0）；无登录项（身份：无）；视口 1280×900 / 768×1024（触屏 & 鼠标）/ 375×812 / 断点 640、641、700、900、960、961；亮/暗两套。
- `npm ci`：成功
- `npm test`：**11 个文件 / 178 通过 / 0 失败**（原 170 + `pet-panel.test.ts` 4 + `tokens.test.ts` 新增 4；原有用例未改坏）
- `npm run build`：**通过，33 页**
- `npm run check`：**退出 0，0 errors / 0 warnings / 8 hints**
- 改动面：`git diff --name-only 8134b4b..2ba0f3f` = `ModelWidget.astro`、`src/lib/pet-panel.ts`（新）、`src/lib/pet-panel.test.ts`（新）、`layout.css`、`tokens.css`、`tokens.test.ts` + docs 2 份；`consts.ts` 无 diff；HC-1：`ModelWidget.astro` 裸色值 0 命中
- 证据：`~/.config/alma/scratch/issue003-evidence/`（截图 11 张 + `resultsA.json` / `resultsB.json` / `resultsC.json`）；浏览器运行零 pageerror（唯一 console 404 来自故意访问 `/no-such-page-404`）

逐条结果：
- **P1A-1 ✅** 悬停展开 → 依次点 `#ms-refresh`（loading class 出现）、`#ms-skin`（skin koharu→shizuku、`#pet-current` = `桌宠 · shizuku`）、`#pet-kuro`（kind kuro）、`#kuro-skin`（ragdoll、`桌宠 · 布偶猫`）、`#kuro-sound`（sound=1、aria-pressed=true）→ 鼠标移 (800,300) 等 680ms：`data-panel='closed'`、opacity `0`、pointer-events `none`；`activeElement` 仍是 `#kuro-sound`、`:focus-within` 仍 true、`:hover` false，但面板不粘住。截图 `P1A1-after-click-mouseout.png`。
- **P1A-2 ✅** 鼠标：点 `#ms-toggle` → mode off、panel display none、`#pet-restore` inline-flex 高 36；点 `#pet-restore` → mode 2d、`activeElement !== #pet-live2d`（不抢焦点，落在 body/非首项）、恢复胶囊隐藏；鼠标移到 (800,300) 等 700ms → `data-panel='closed'`、opacity 0。键盘：Tab 聚焦 `#pet-live2d` 时 `data-panel='open'`（即时，focusin 同步）、焦点环 `solid 2px rgb(3,105,161)`、过渡后 opacity 1；顺序 `pet-live2d → pet-kuro → ms-refresh → ms-skin`；聚焦 `#ms-skin` 按 Enter → skin koharu→shizuku、焦点仍在 `#ms-skin`、面板保持 open；Tab 到 `ms-toggle` 再 Tab 离开 widget（activeId=fa-top、inPet false）→ `data-panel='closed'`、opacity 下降中（60ms 时 0.21）；收起态 Tab 只命中 `pet-restore`；键盘 Enter 叫回 → mode 2d、`data-panel='open'`、`activeElement=#pet-live2d`、300ms 后 opacity 1。
- **P1A-3 ✅** `src/lib/pet-panel.test.ts` 4 条通过（`isKeyboardActivation(0)=true` / `(1)=false`、`PET_OPEN_DELAY_MS=120` ∈[100,150]、`PET_CLOSE_DELAY_MS=160`、源扫描 + 自检）。**反证**：临时把 `ModelWidget.astro` 展开规则改回旧 `.pet-widget:is(:hover, :focus-within) .pet-panel` → `npx vitest run src/lib/pet-panel.test.ts` **红**（1 failed / 3 passed）；`git checkout` 还原后 **4 passed**、worktree 干净。
- **P1B-3 ✅** 768×1024 触屏模拟：`(hover:none)` 命中；`#pet-widget` display `none`；`.site-footer` padding-bottom `32px`；无 `script[src*=live2d]`；监听请求里无 `kurocat` / `live2d` 引擎请求；localStorage 的 `kanban-mode`/`pet-kind`/`kanban-skin` 未被写（null）。截图 `P1B3-tablet-touch-768.png`。
- **P1B-4 ✅** 768×1024 桌面鼠标（hover:hover）：桌宠可见；静置 `.pet-stage-wrap` **108×144**、`#live2d-container` transform `matrix(0.36, 0, 0, 0.36, 0, 0)`；悬停面板 computed left `118px`、宽 142、gap 10.0、bottomDiff 0；切打字猫静置 **160×168**、面板 left `170px`、宽 142、gap 10.0；页脚 padding-bottom `240px`；/blog/ 页底 cards maxBottom 664 ≤ petTop 840。截图 `P1B4-tablet-mouse-768-kuro.png`。
- **P1B-1 ✅** 1280 亮（`/blog/`、`/tags/`、`/categories/`、`/archive/`、`/series/`、`/friends/`）与暗（`/blog/`、`/series/`）共 8 组：页脚 padding-bottom `240px`；页底 `aside.sidebar .card` 最大 bottom（`/blog/` 539，其余同量级）≤ `#pet-widget` top 704；页脚可见链接 6 个（归档/分类/标签/GitHub/Email/RSS）`elementFromPoint` 全部命中自身且不在桌宠内。注：短页在页底时「分类」卡已滚到视口上方（normal），另在 `/blog/` 上滚到分类卡可见位置（卡内链接 top 138–300，均 < petTop 704）4 条链接全部命中自身，实际点击首条跳到 `/categories/教程/` 成功。截图 `P1B1-blog-bottom-1280-{light,dark}.png`。
- **P1B-2 ✅** 1280 亮/暗 `/blog/tmux-guide/`、`/blog/pocket-tools/` 4 组：页脚 padding-bottom `240px`；页底 `.prose` 最后一个块级元素（`P`）bottom 在视口上方（≤ petTop 704）；把末块滚到可见位置（lastBottom 640–613 ≤ petTop 704）时 `elementFromPoint` 命中 `P` 且在 `.prose` 内、不在桌宠内；`scrollWidth==innerWidth==1280`。截图 `P1B2-article-lastblock-*.png`。
- **P1B-5 ✅** 375×812 亮/暗：`#pet-widget` display none、`.site-footer` padding-bottom `32px`、`scrollWidth 375 == innerWidth 375`；截图 `P1B5-mobile-375-*.png`；1280 `/` 与 404 页页脚 padding-bottom 均 `240px`（404 h1=404）。
- **P2-1 ✅** 亮色：tokens `--surface-raised #ffffff` / `--border-raised #e3e8ef`；面板 bg `rgb(255,255,255)`、border `rgb(227,232,239)`、box-shadow 只有 `rgba(15,23,42,0.1) 0 8px 24px`（无 inset）；hover 未选中 `color(srgb 0.947 0.948 0.949)`；选中 tab bg `rgba(56,189,248,0.16)` / border `rgb(56,189,248)`；分隔线 `color(srgb 0.890 0.910 0.937 / 0.6)`。暗色：`--surface-raised #1a2942` / `--border-raised #405573`；面板 bg `rgb(26,41,66)`、border `rgb(64,85,115)`、box-shadow 含 `rgba(255,255,255,0.08) 0 1px 0 0 inset`；`--pet-safe 240px`；`tokens.test.ts` 4 条新断言绿（共 50）；截图 `P2-1-panel-{light,dark}-1280.png`。
- **P2-2 ✅** 进入→展开延迟实测 **127.2ms**（80ms 采样仍 closed；310ms 时 open、opacity 0.9996 过渡中；~600ms opacity 1）；离开→收起延迟 **160.8ms**（80ms 采样仍 open；280ms 后 closed）；120ms 内离开：事件无 `panel=open`；宽限：离开 70ms 内回来 → 保持 open、无 `panel=closed`，再离开 500ms 后 closed；经 10px 桥进面板：无 `leave`、保持 open；键盘 0ms（P1A-2）；`prefers-reduced-motion`：70ms 仍 closed、进入→展开 **120.9ms**（延迟保留）、transitionDuration `1e-05s`（0s 序列化）。
- **P2-3 ✅** 面板首元素 `P#pet-current`（`aria-live="polite"`、`aria-atomic="true"`）；`.pet-panel-title` 0 个、`#pet-current` 仅 1 个；初始 `桌宠 · koharu`；换装 → `桌宠 · shizuku`（skin=shizuku）；切打字猫 → `桌宠 · 小黑猫`；换猫 → `桌宠 · 布偶猫`；面板高 **234px**（≤240）、宽 142、padding `8px`；按钮高 32px、字号 13.12px（0.82rem）、组 gap `3px`；静置 stage top 704 → 悬停 top 702、translate `0px -2px`、宽高不变 135×180；移开 600ms 后 translate `0px`、面板 closed / opacity 0；面板 bottom == widget bottom（884，悬停中仍对齐 dock 底）。截图 `P2-3-panel-open-light.png`。
- **R-1 ✅** 1280：静置看板娘 135×180；悬停面板 gap 10.0、宽 142、bottomDiff 0、bottom `16px`、z `90`；先把 skin 换 shizuku、kuro skin ragdoll、sound 1 → 刷新后 5 个 localStorage key 全沿用，`pet=kuro`、`#pet-current`=`桌宠 · 布偶猫`、stage 200×210；hover 收起 → off + restore inline-flex；恢复 → mode 2d、pet kuro；空存储 `?kanban=off` → mode off + restore inline-flex。
- **R-2 ✅** 断点：640 → pet display none / footer 32px；641、700、900、960 → 108×144 / footer 240px；961 → 135×180；层级：`#pet-widget` z 90、搜索遮罩 z 100，文章页滚动 900 打开搜索时桌宠位置 `elementFromPoint` 命中 `#search-overlay`、Esc 关闭后回桌宠内。
- **G1 ✅** 三件门禁全过（见上）；改动面 6 个源码/测试文件 + docs 2 份；`consts.ts` 无改动；HC-1 0 裸色值。
- **G2**：待合入 master 自动部署后线上复核。

**通过率：12 / 12（P1A-1～P1A-3、P1B-1～P1B-5、P2-1～P2-3、R-1～R-2、G1 全部通过；G2 为合入后线上复核项，待执行）。**

## 未覆盖 / 风险

- 口径以架构师 e98667f 验收点 + 设计师 PR #6 评论为准；若实现中再调整由上游回写并同步本计划。
- P1-b 的判定按设计师口径：**滚到页底**验（`rect.bottom ≤ pet.top`、`elementFromPoint`、链接可点）；滚动中段桌宠短暂掠过内容属固定层常态、**不判缺陷**；「全程零重叠 / 侧栏页隐藏桌宠 / 停靠页脚」不在本期默认（待负责人另拍）。
- `(hover:none)` 平板默认按 A（隐藏 + 跳过挂载）；B「点按开合」待负责人拍，不在本期验收。768 触屏用 Playwright `hasTouch` 模拟，非真机；断点边界（640/641/960/961）按口径看。
- 悬停上浮 2px 是设计口径：悬停中 stage rect.top 比静置高 2px，底对齐不按悬停态 ±1px 误判（用静置或相对 dock 底边）。
- hover-intent 延迟用 `data-panel`/opacity 轮询采样，受浏览器调度抖动约 ±20ms，按口径区间判。
- 线上复核在合入自动部署后执行，执行前确认线上已是新构建。
- 备注（P1B-1）：短页（如 `/blog/` 高 1830）滚到页底时侧栏「分类」卡已在视口上方（不等于被挡）；页底实测为「卡片 maxCardBottom ≤ pet.top + 页脚可点链接全部命中自身」，另在 `/blog/` 上滚到分类卡可见位置（链接 top 138–300 均 ≤ pet.top 704）逐条 `elementFromPoint` 命中自身并实际点击跳到 `/categories/教程/`。
- 备注（P1B-2）：文章页 `.prose` 后还有评论区与 240px 页脚，页底时末块在视口上方（bottom 为负，≤ pet.top 成立）；另把末块滚到可见位置（lastBottom 613–640 ≤ pet.top 704）做 `elementFromPoint` 命中正文 `P`、不在桌宠内。`.prose` 末尾的 `flower-canvas` 为 `display:inline` 装饰、不计块级。
- 备注（P2-2）：opacity 有 220ms 过渡，「展开」以 `data-panel='open'` 时刻计（实测进入 127.2ms / 离开 160.8ms）；reduced-motion 下 transitionDuration 序列化为 `1e-05s`（即 0s）但功能延迟仍在（120.9ms）。
- 备注（P2-1）：`color-mix` 的 computed 值 Chrome 序列化为 `color(srgb …)`；亮色 hover 未选中约 `rgb(242,242,242)` 区间（0.947 sRGB），暗色 hover `color(srgb 0.149 0.206 0.300)`。
- 备注（P2-3）：悬停上浮 2px 后切换为打字猫时，静置 stage top 由 674（200×210 底边贴 dock）计算；移开复原 translate `0px`、面板 closed opacity 0。
