---
id: ISSUE-003
title: 桌宠面板：点击后焦点保持不收起 + 侧栏遮挡 + hover/平板策略
status: verified
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 设计师 REQ-001 上线后设计回看（PR #4 评论 7767483346）
  - 2026-12-16 设计师整站设计评估（PR #4 评论 7768031100）
---

# ISSUE-003 · 桌宠面板：点击后焦点保持不收起 + 侧栏遮挡 + hover/平板策略

设计师清单第二条（桌宠 / 平板策略）。基线 `origin/master` `8134b4b`。

## 现象

### P1-a · 鼠标点面板按钮后、移出面板不收起（REQ-001 回看 P1）

- 复现：悬浮桌宠 → 点「刷新」/ tab / 换装 / 换猫 / 音效 → 把鼠标移到 (800,300)。实测 `hover=false`、`activeElement=#ms-refresh`、`:focus-visible=false`，但 `focus-within=true` → 面板 `opacity:1` 一直盖正文，直到点别处。
- 「叫回桌宠」后同样：`src/components/ModelWidget.astro:376`/`:379-382` 无条件把焦点给恢复按钮/桌宠，面板展开并保持。
- 根因：`ModelWidget.astro:534` 把 `:focus-within` 当展开条件（`507-508` 注释也是这么写的）；鼠标 click 的后继焦点不是可见焦点，不等于键盘聚焦。
- 违反 REQ-001 验收 7「鼠标移出桌宠与控制区后，控制项按设计隐藏」。

### P1-b · 桌宠压住侧栏「分类」卡与文章内容、拦掉点击（整站评估 P2）

- 1280 侧栏页（`/blog/`、`/tags/`、`/categories/`、`/archive/`、`/series/` 等）桌宠 200×210 正压侧栏「分类」卡（`src/components/widgets/CategoryList.astro`，见 `Sidebar.astro:10-18`），名称全被挡且链接点不到；文章页盖正文 / 表格。
- 768 平板仍显示且无 hover 入口，同样压在卡片上（`ModelWidget.astro:665` 一带的响应式/媒体查询）。

### P2 · 交互与视觉

- 暗色面板边界偏弱：面板 `#111a2b` 与文章卡片几乎同色，边框 `#1f2a3d` 对面板仅 1.21:1，轮廓主要靠文字。
- 缺 hover-intent 延迟：鼠标划过左下角立刻弹出面板，读文章时容易误触闪出遮字（建议延迟 100–150ms，键盘 focus 不等）。
- 641px 以上触屏（如 768 竖屏平板）：`(hover:none)` 无 hover，面板缺入口 —— 隐藏或改点按开合需要口径。
- P3：面板 260.7px 比桌宠高 51–81px；桌宠悬停无本体反馈；`#pet-current` 无 `aria-live`。

## 复现

- P1-a：1280 桌面悬浮桌宠 → 点「刷新」→ 鼠标移到 (800,300) → 面板还在。
- P1-b：打开 `/blog/` 或 `/tags/`（1280）看侧栏「分类」卡被桌宠压住点不到；768×1024 打开站看桌宠压卡片。
- P2：暗色主题看面板边界；鼠标划过桌宠看是否立即弹出。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：点按钮后鼠标移出面板按设计收起，键盘焦点进入（`:focus-visible`）仍可展开；侧栏页与文章页桌宠不再遮挡可交互内容 / 文字；暗色下能看清面板边界；有 hover-intent 延迟；无 hover 的触屏有明确策略；对应回归断言（红→绿自检）。
- 实际：见上。

## 修复方向与验收点

> 架构师落笔（2026-12-17）。行号以 `b39a317`（= master `8134b4b` + 本 issue 文档）为准。
> **已并入设计师 PR #6 定稿口径**（评论 7779409595）：暗色面板两枚令牌（`--surface-raised` / `--border-raised`）、hover 延迟（进入 120ms / 离开 160ms / 键盘 0ms）、`(hover: none)` 默认隐藏 + 跳过挂载、页脚 240px 安全区、≤960 0.8×、P3 合并标题行 + 悬停上浮 2px + `aria-live`。数值有冲突以设计师为准；本页数值即定稿值。
> **两项需负责人拍板（默认按标注的 A / 默认执行）**：
> 1. `(hover: none)` 平板：默认 **A 与手机同策隐藏**（含跳过引擎挂载）。若负责人选 B「点按开合」，需设计师另出交互稿，本期不自行实现，B 另补验收。
> 2. 桌面滚动**全程零重叠**：默认按「页脚 240px 安全区 + ≤960 0.8× + 平板隐藏」（滚动中段桌宠短暂掠过内容，按固定挂件通例接受）。若负责人要全程零遮挡，需在「侧栏页隐藏桌宠 / 停靠页脚」里另拍，本期不做。
> **契约边界**：桌宠是 `position: fixed` 悬浮件；本 ISSUE 的「不遮挡」= 滚到页底时页脚、主内容、侧栏全部卡片都在桌宠矩形之上可点可读（页脚底部 240px 安全区），不再出现「永远压在桌宠下面点不到」；滚动中段掠过属固定层常态，不判缺陷。

### 总约束（四组都适用）

- 单仓 `my-blog`，分支 `fix/ISSUE-003-pet-panel-fixes`，worktree `E:/github/my-blog-wt/ISSUE-003`；不 push `master`，别动负责人主仓 `E:/github/my-blog` 的 WIP。
- 改动面（预计）：`src/components/ModelWidget.astro`、`src/styles/tokens.css`、`src/styles/layout.css`、`src/lib/pet-panel.ts`（新，纯函数/常量）+ `src/lib/pet-panel.test.ts`（新）+ `src/styles/tokens.test.ts`（补断言）；不改 `src/consts.ts`、其它组件/路由/依赖。
- 门禁：`npm test`、`npm run build`（33 页）、`npm run check`（0 errors）全过；新颜色只进 `tokens.css` 令牌（HC-1，组件无裸色值）；新测试带自检（旧写法样本必须红）。
- 分工：前端工程师编码 + 配套测试；设计师看亮/暗面板与页面截图；测试工程师按 `docs/tests/TEST-ISSUE-003-pet-panel-fixes.md` 验证。

---

### P1-a + P2-2 · 展开只认「指针 hover」与「键盘可见焦点」（含 hover-intent 计时）

**根因**：见上。CSS 展开条件 `.pet-widget:is(:hover, :focus-within) .pet-panel`（`ModelWidget.astro:534`）把鼠标残留焦点当展开；`#ms-toggle`（`:371-377`）与 `#pet-restore`（`:379-382`）无条件转移焦点。

**修复方向（架构师定：JS 输入模态 + JS 计时状态机，CSS 不用 `:hover`/`:focus-within` 做展开条件）**
- 新增 `src/lib/pet-panel.ts`（纯常量 / 纯函数，可单测）：
  - `export const PET_OPEN_DELAY_MS = 120;`（指针进入 → 延迟开始展开；设计师可接受 100–150）
  - `export const PET_CLOSE_DELAY_MS = 160;`（指针离开 → 延迟开始收起；比展开略长容忍擦边）
  - `export function isKeyboardActivation(detail: number): boolean { return detail === 0; }`（Enter/Space 触发的 click detail=0；指针点击 >0）
- `ModelWidget.astro` 脚本（新建一个面板状态机，全局只有这一个控制展开的地方）：
  - 状态：`hoverOpen`（指针在 `.pet-widget` 内）、`keyboardFocus`（键盘模态下焦点在 widget 内）、`openTimer`/`closeTimer`；`sync()` 写 `#pet-widget` 的 `data-panel="open" | "closed"`（初值 `closed`，DOM 上也可先写 `data-panel="closed"`）。
  - 输入模态：`document.addEventListener('pointerdown', () => { modality='pointer'; if (keyboardFocus) { keyboardFocus=false; sync(); } }, true)`；`document.addEventListener('keydown', () => { modality='keyboard'; }, true)`。
  - 指针 hover：`#pet-widget` 上 `pointerenter` → 清 `closeTimer`；若未开，`openTimer = setTimeout(() => { hoverOpen=true; sync(); }, PET_OPEN_DELAY_MS)`（120ms 内离开则取消、不显示）。`pointerleave` → 清 `openTimer`（未打开的待开取消）；若 `hoverOpen`，`closeTimer = setTimeout(() => { hoverOpen=false; sync(); }, PET_CLOSE_DELAY_MS)`（160ms 宽限内再进入 `pointerenter` 清掉 `closeTimer`、保持展开）；`pointerleave` 只在离开整个 `.pet-widget`（桌宠 + 10px 桥 + 面板）时触发，dock 内移动不重新计时。
  - 键盘焦点：`focusin`（`#pet-widget` 内，`modality==='keyboard'`）→ `keyboardFocus=true; sync()` **立即展开（0ms，不套 120/160）**；`focusout` 到 widget 之外 → `keyboardFocus=false; sync()` **立即收起（0ms）**。鼠标点击留下的焦点（`modality==='pointer'` 或 `:focus-visible=false`）不设置 `keyboardFocus`，不得钉住面板。
  - 收起/叫回焦点：
    - `#ms-toggle` click：照旧 `setMode(next)`；`next==='off'` 时重置面板状态（`hoverOpen=false; keyboardFocus=false;` 清两个 timer、`data-panel='closed'`），焦点可落 `#pet-restore`（鼠标/键盘皆可；off 态面板 `display:none` 不会展开）。
    - `#pet-restore` click：`(e) => { const k = isKeyboardActivation(e.detail); setMode('2d'); if (k) document.getElementById('pet-live2d')?.focus(); }` —— **只有键盘激活（detail===0）才把焦点给首项「看板娘」**（随后 `focusin` + keyboard 模态 → 面板 0ms 展开、焦点环出现）；**鼠标激活不 focus 面板按钮**（叫回后保持静置，只有指针仍在 widget 上再次进入/悬停才按 120ms 展开）。
  - `setMode('off')` / 页面 `visibilitychange` 等其它逻辑不动；不引入 `:has()`，不改 Tab 顺序。
- CSS（`ModelWidget.astro`）：
  - 删除 `.pet-widget:is(:hover, :focus-within) .pet-panel`，改为：
    ```css
    .pet-widget[data-panel='open'] .pet-panel { opacity: 1; translate: 0 0; pointer-events: auto; }
    ```
    `.pet-panel` 基础 `opacity:0; translate:-6px 0; pointer-events:none; transition: opacity var(--dur) var(--ease), translate var(--dur) var(--ease);` 不变；`507-508` 的注释按新状态机改写（不再说 `:focus-within` 展开）。
  - `prefers-reduced-motion: reduce` 的 `transition: none` 列表保留：延迟仍是 120/160 的功能延迟（设计口径：不要求清零），过渡时长归零。
- **守卫 / 回归断言**（新增 `src/lib/pet-panel.test.ts`，带自检）：
  - 纯函数：`isKeyboardActivation(0) === true`、`isKeyboardActivation(1) === false`；`PET_OPEN_DELAY_MS` ∈ [100,150]、`PET_CLOSE_DELAY_MS === 160`（自检：把「恒 true」伪实现 / 0ms、500ms 伪值喂入必须被判失败）。
  - 源扫描 `ModelWidget.astro`：① `<style>` 不含旧片段 `.pet-widget:is(:hover, :focus-within)`，也不含任何裸 `:focus-within` 作为展开条件；② 展开规则是 `.pet-widget[data-panel='open'] .pet-panel`；③ 脚本出现 `PET_OPEN_DELAY_MS`/`PET_CLOSE_DELAY_MS`、`pointerenter`/`pointerleave`、`focusin`/`focusout`、`modality` 区分、`isKeyboardActivation` 用于 `#pet-restore` 焦点转移。旧写法片段（无模态/无延迟/裸 focus-within）必须判违规。

**验收点**
- [ ] 鼠标点按钮不粘：1280×900 悬停桌宠 → 依次点 `#ms-refresh`、`#ms-skin`、`#pet-kuro`、`#kuro-skin`、`#kuro-sound` 后移到 (800,300)，等 ~600ms（160 离开延迟 + 220 过渡）：`.pet-panel` `opacity === '0'`、`pointer-events === 'none'`、`#pet-widget` `data-panel === 'closed'`；即使 `document.activeElement` 还是按钮也不展开；各按钮操作照常生效。
- [ ] 收起/叫回（鼠标）：鼠标点 `#ms-toggle` → off 态、`#pet-restore` 可点、面板不展开；鼠标点 `#pet-restore` 叫回 → `document.activeElement !== #pet-live2d`（不抢焦点）；鼠标移开 (800,300) 后面板 `opacity:0`。
- [ ] 键盘路径：鼠标不在桌宠上，按 Tab 进面板按钮（`:focus-visible`）→ `data-panel === 'open'` **立即**（focusin 后 ≤50ms 内、不等 120ms）、焦点环 2px `--link` 可见；面板内按 Enter/Space 操作后焦点保留、面板保持展开；Tab 走完面板（焦点离开 widget）→ `data-panel === 'closed'` 立即（0ms，不套 160）；收起态 Tab 只达 `#pet-restore`，键盘 Enter 叫回 → 焦点在 `#pet-live2d` 且面板立即展开。
- [ ] hover-intent（P2-2）：鼠标从远处移入桌宠——`data-panel` 在进入后 ~120ms（±20ms 实测抖动）才变 `open`，100ms 采样仍 `closed`/`opacity:0`；120ms 内移出 → 全程不显示；停在上面 ≥120+220+余量（约 500ms）→ `opacity:1`；已展开后离开 → `data-panel` 在 ~160ms（±20ms）后变 `closed`，宽限内重新进入 → 取消收起、保持展开；经 10px 桥移入面板不触发离开、不重新计时；键盘 focus 无 120ms 延迟（见上条）。
- [ ] `npm test`：`pet-panel.test.ts` 绿 + 自检在；把 `ModelWidget.astro` 临时改回旧写法（裸 `:focus-within` / 无 `data-panel` / 无延迟）对应断言红（测完还原）。

---

### P1-b · 侧栏/文章页避让（页脚安全区 + ≤960 0.8× + 平板隐藏）

**修复方向（设计师口径定稿；默认不做挪位/停靠）**
1. **页脚底部安全区 240px**：
   - `tokens.css` `:root` 加布局令牌 `--pet-safe: 240px;`（= 桌宠最高 210 + bottom 16 + 余量 14；“页脚底部内边距”用途）。
   - `layout.css` 的 `.site-footer`（现 `padding: 32px 0`）→ `padding: 32px 0 var(--pet-safe);`（底部由 32 → 240）。不单独给 `.sidebar` 加 padding、不加 `body` 留白。效果：滚到页底时 `.site-footer` 底边在视口高−240，页脚/主内容/侧栏最后一张卡都高于桌宠顶边（800 高时桌宠最高顶 574、页脚底 560，留 14px 缝）。
   - 桌宠隐藏的环境恢复 32px：`layout.css` `@media (max-width: 640px), (hover: none) { .site-footer { padding-bottom: 32px; } }`（或等价覆盖；不留多余空白）。
2. **≤960 桌宠 0.8×（仅 641–960 且 hover 可用时可见）**：`ModelWidget.astro` 加 `@media (max-width: 960px)`：
   - `.pet-stage-wrap`：看板娘 `108px × 144px`、打字猫 `160px × 168px`（原 135×180 / 200×210 的 0.8×）；
   - `:global(#live2d-container)` `transform: scale(0.36)`（0.45×0.8；300×0.36=108、400×0.36=144；`transform-origin: left bottom` 不变）；`.kuro-stage` 仍 `inset: 0` 随 160×168 盒铺满；
   - `left: 8px; bottom: 16px;` 不变；`.pet-panel` 仍 `left: calc(100% + 10px)`（随 108/160 自动贴新右缘，computed `left` 约 118/170px）；按钮 32px 行高/字号/字号不缩；过渡沿用 `--dur`，reduced-motion 瞬切。
3. **`(hover: none)` 默认 A：与手机同策隐藏 + 跳过引擎挂载**：
   - CSS：`ModelWidget.astro` 隐藏媒体查询扩为 `@media (max-width: 640px), (hover: none) { .pet-widget { display: none; } }`（桌宠、面板、恢复胶囊都不出现）。
   - 脚本：初始化最前面 `if (window.matchMedia('(hover: none)').matches) return;` —— **不挂载 Live2D/KuroCat、不加载 `/live2d.min.js` 或 vendor 引擎 chunk、不跑事件监听**（不改 localStorage、不写任何状态；纯 no-op）。
   - 641–960 的**桌面鼠标**窗口（`hover: hover`）不属于此列：仍显示 0.8× 桌宠 + 安全区。
   - 若负责人拍 B（点按开合）：等设计师交互稿再实现，本页另补验收；本期按 A。
4. 不动 `z-index: 90`、不动侧栏 DOM/粘性规则、不做挪位/停靠页脚/桌宠拖拽。滚动中段短暂掠过内容按设计师口径接受。

**验收点**
- [ ] 1280×900（亮/暗）`/blog/`、`/tags/`、`/categories/`、`/archive/`、`/series/`：`getComputedStyle(document.querySelector('.site-footer')).paddingBottom === '240px'`；滚到页底（`scrollTo(0, document.documentElement.scrollHeight)`）后，`aside.sidebar > .card` 全部 `rect.bottom ≤ #pet-widget.getBoundingClientRect().top`；侧栏「分类」卡链接与页脚链接在页底 `elementFromPoint` 命中链接/文字而非 `#live2d-container`/`#pet-widget`，实际点击可跳转。
- [ ] 文章页 `/blog/tmux-guide/`、`/blog/pocket-tools/` 1280×900：滚到页底后 `.prose` 最后一个块级元素（含表格/代码块）`rect.bottom ≤ pet.top`；末段 `elementFromPoint` 命中正文；无横向溢出。滚动中段掠过不判缺陷（契约边界）。
- [ ] 768×1024 触屏模拟（Playwright `hasTouch`，`(hover: none)` 命中）：`#pet-widget` computed `display === 'none'`；`.site-footer` padding-bottom `32px`；无 `/live2d.min.js` 的 `<script>` 被插入、无 kurocat 动态 chunk 请求（跳过挂载）；无 240px 空白。
- [ ] 768×1024 桌面鼠标（`hover: hover`，无 touch）：桌宠可见且为 0.8×——看板娘 `.pet-stage-wrap` rect `108×144`、打字猫 `160×168`；`#live2d-container` computed transform 为 `matrix(0.36, …)`；面板仍右缘 +10px（`left` computed ≈118/170px）、宽 142、底对齐；页脚 padding-bottom 240；滚到页底内容不压桌宠。
- [ ] 375×812：`#pet-widget` 不出现、页脚 padding-bottom 32（无多余空白）、无横向滚动（REQ-001 回归）。
- [ ] 1280 桌面其它页（首页 `/`、404 等）页脚 padding-bottom 240，页面底部有安全区但不压页脚以上内容；观感由设计师看截图确认。

---

### P2-1 · 暗色面板边界（令牌与配套细节，设计师口径）

**修复方向**
- `src/styles/tokens.css` 在 `:root`（亮）与 `:root[data-theme='dark']`（暗）**成对**声明两枚新令牌：
  - `--surface-raised`：亮 `#ffffff`（= 亮色 `--card`）；暗 **`#1a2942`**
  - `--border-raised`：亮 `#e3e8ef`（= 亮色 `--border`）；暗 **`#405573`**
- `ModelWidget.astro`：
  - `.pet-panel`：`background: var(--surface-raised); border: 1px solid var(--border-raised); box-shadow: var(--shadow-lift);`
  - 暗色再叠顶部内高光（亮色不加，保亮色面板底/边/影不变）：`:global(:root[data-theme='dark']) .pet-panel { box-shadow: var(--shadow-lift), inset 0 1px 0 var(--glass-border); }`（复用现有 `--glass-border`，不加第三枚令牌）。
  - 未选中按钮 hover 底色：`.pet-tab:hover, .pet-btn:hover { background: color-mix(in srgb, var(--text) 6%, var(--surface-raised)); color: var(--text); }`（不再用 `--bg-soft`——在暗色新表面上会变暗；`[aria-pressed='true']` 仍 `--brand-soft` 覆盖，保持原顺序在其后）。
  - `.pet-sep`：`background: color-mix(in srgb, var(--border-raised) 60%, transparent);`（原 `--border` 在 `#1a2942` 上仅 ~1.02:1 几乎消失）。
- `src/styles/tokens.test.ts` 新断言（数值已用 `contrast.ts` 同公式复核，与设计师一致）：
  1. 亮色 `:root` 与暗色 `:root[data-theme='dark']` 块都声明 `--surface-raised` / `--border-raised`；**亮色两枚必须分别等于 `--card` / `--border`**（守亮色像素不变）；
  2. 暗色 `--border-raised` 对 `--surface-raised` ≥ **1.8**（实测 1.92）且对 `--card` ≥ **2.0**（实测 2.29）；**自检**：旧 `--border #1f2a3d` 对 `--card #111a2b` = 1.21 必须判不达标；
  3. 亮暗两套 `--text-soft` 与 `--link` 对 `--surface-raised` ≥ **4.5**（暗实测 5.56 / 6.81；亮实测 5.45 / 5.93）；
  4. 选中底：`--brand-soft` 合成到 `--surface-raised` 上后 `--text` 与 `--link` 均 ≥ 4.5（暗合成 `rgb(30,62,91)`：`--text` 8.99、`--link` 5.17；亮按同公式算 ≥4.5）。

**验收点**
- [ ] `npm test` 上面 4 类断言绿且自检在（换旧 `--border` 值必须红）；`git grep -n "#[0-9a-fA-F]\{3,6\}" src/components/ModelWidget.astro` 0 命中（HC-1）。
- [ ] 暗色 `/`、`/blog/` 悬停展开面板：computed `background-color` = `rgb(26, 41, 66)`（#1a2942）、`border-color` = `rgb(64, 85, 115)`（#405573）、`box-shadow` 含 `inset ... rgba(255,255,255,0.08)` 顶部高光线；面板轮廓与正文卡片不再糊成一片（设计师看截图确认）。
- [ ] 亮色模式：面板底 `#ffffff`、边框 `#e3e8ef`、`box-shadow` 仍只有 `--shadow-lift`（无 inset）；未选中按钮 hover 底为新 `color-mix` 值（亮 ~#f4f4f4）、分隔线为半透明 `--border-raised`，面板整体与修前观感可接受（设计师看截图）。
- [ ] 选中 tab `aria-pressed='true'` 仍 `--brand-soft` 底 + `--brand` 边；hover 未选中不出现暗色变黑。

---

### P3 · 合并标题行 / 桌宠悬停上浮 / `#pet-current` aria-live（设计师定稿：本期做）

**修复方向**
1. **合并标题行**（面板 260.7 → 约 233–235px）：删掉 `.pet-panel-title`（「桌宠」行）与底部 `.pet-current` 行，把 `#pet-current` 升为面板**顶部单行标题**：
   - 模板：面板内首个元素改为 `<p class="pet-current" id="pet-current" aria-live="polite" aria-atomic="true">桌宠 · koharu</p>`；删掉原 `<p class="pet-panel-title">桌宠</p>` 与末尾 `<p class="pet-current">…</p>`；删 `.pet-panel-title` 样式。
   - `.pet-current` 样式（沿用旧标题样式）：`margin: 2px 8px 6px; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.08em; line-height: 1.4; color: var(--text-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`
   - `updateCurrent()` 文案改为：看板娘 `桌宠 · ${model}`（如 `桌宠 · koharu`）；打字猫 `桌宠 · ${catName}`（如 `桌宠 · 大肥鱼`）；初始 SSR 文案 `桌宠 · koharu`。
   - **32px 按钮行高、0.82rem 字号、8px 面板内边距、3px 组 gap 全部不减**。
2. **桌宠悬停本体反馈**：`.pet-stage-wrap` 的 transition 列表加 `translate var(--dur) var(--ease)`；加规则 `.pet-widget:hover .pet-stage-wrap { translate: 0 -2px; }`（不加 scale/发光；`prefers-reduced-motion` 下现有 `.pet-stage-wrap { transition: none }` 已覆盖）。off 态不可见不生效。
3. **`aria-live`**：即上面的 `#pet-current` 上 `aria-live="polite" aria-atomic="true"`；换装/换猫/切宠物后 `textContent` 变化即播报（如「桌宠 · shizuku」「桌宠 · 大肥鱼」）。
- **本期不做**：不压按钮 32px 行高/字号/内边距；不加缩放/弹跳/发光等额外动效；不做 loading/error 兜底 UI、拖拽、侧栏卡片重排、Hero 构图。

**验收点**
- [ ] 面板 DOM 只有一个标题行：`#pet-current` 是 `role=group` 面板内首元素、带 `aria-live="polite"` 与 `aria-atomic="true"`；页面无 `.pet-panel-title` 元素、面板底部无第二条 `.pet-current`；`document.querySelector('.pet-panel').getBoundingClientRect().height` 在 233–235px 左右（≤240px；修前 ~260.7px）。
- [ ] 初始文案 `桌宠 · koharu`；换装 → `桌宠 · {下一个模型 id}`；切打字猫/换猫 → `桌宠 · {猫名}`（如 `桌宠 · 大肥鱼`）；长猫名/模型名不撑破面板（ellipsis 生效，一行）。
- [ ] 按钮 `.pet-tab, .pet-btn` computed height 仍 `32px`、字号 0.82rem、面板 padding 8px、组 gap 3px（未缩）；点击命中正常。
- [ ] 悬停桌宠：`.pet-stage-wrap` 经过 ~220ms 过渡后 computed `translate` 为 `0px -2px`（`getBoundingClientRect().top` 比静置高 2px，宽高不变），移开回 `0px 0px`；面板仍 `left` 贴桌宠右缘 +10px；reduced-motion 无过渡动画（瞬时到位）；off 态不生效。
- [ ] 面板底对齐回归口径：悬停上浮 2px 时桌宠视觉底边比面板底高 2px（设计口径）；静置（不悬停）时仍 `panel.bottom === 桌宠底`（±1px），面板可 hover 前由状态机打开后同样按 dock 底对齐。

---

### 合入前统一验收（测试工程师按此复核）
- [ ] 门禁：`npm test`（原 10 文件 170 条 + 新增 `pet-panel.test.ts` + `tokens.test.ts` 断言全过）、`npm run build`（33 页）、`npm run check`（0 errors）；HC-1 改动组件无裸色值。
- [ ] 改动面：源码/测试仅 `ModelWidget.astro`、`layout.css`、`tokens.css`、`src/lib/pet-panel.ts`（新）、`src/lib/pet-panel.test.ts`（新）、`src/styles/tokens.test.ts`（+ `docs/`）；`src/consts.ts` 未改。
- [ ] P1-a、P1-b、P2-1、P2-2、P3 勾选项逐条截图过；R-1 / R-2（REQ-001 回归）无退步——**注意两处新口径**：① 尺寸只在 641–960 为 0.8×（1280 仍 135/200、142、gap 10）；② 悬停上浮 2px 期间 `getBoundingClientRect` 高度差按设计口径，底对齐判据用「静置 / 相对 `.pet-widget` dock 底边」。
- [ ] 设计师口径若在实现中再调整，回写本页并同步测试计划。

### 待负责人拍板（不阻塞默认实现）
1. **`(hover: none)` 平板（768 触屏）**：默认按 A「与手机同策隐藏 + 跳过引擎挂载」实现；负责人若选 B「点按开合」，需设计师另出交互稿，再另补验收与实现。
2. **桌面滚动全程零重叠**：默认按「页脚 240px 安全区 + ≤960 0.8× + 平板隐藏」（滚动中段短暂掠过接受）；负责人若要全程零遮挡，在「侧栏页隐藏桌宠 / 停靠页脚」中另拍，不在本期默认。
