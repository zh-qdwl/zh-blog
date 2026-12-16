---
id: SPEC-1
title: 桌宠控制区右侧展开重设计 · 技术方案
status: draft          # draft → confirmed
owner: 架构师
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - docs/requirements/REQ-001-pet-controls-redesign.md（abc86c9）
  - docs/design/REQ-001-pet-controls-redesign/prototype.html（f995419）
---

# SPEC-1 · 桌宠控制区右侧展开重设计

> 架构师落笔（2026-12-16），基线 `req/REQ-001-pet-controls-redesign` @ `f995419`。
> 视觉与交互以原型 `prototype.html` 为准（设计已定稿、AI 产品经理已确认）；本方案把落点、DOM 契约、几何数值、脚本改法与验收点钉死。
> 改动面只有一个文件：`src/components/ModelWidget.astro`。单仓 `my-blog`，`涉及: [my-blog]`。

## 1 · 目标

鼠标移到左下角桌宠上（或键盘 Tab 进入控制区）时，控制面板在桌宠**右侧** 10px 处展开、底边与桌宠底边对齐、静置在 `bottom: 16px`，不挤动桌宠本体、不溢出视口；鼠标移出即隐藏；收起后左下角常驻「桌宠」恢复胶囊。全部现有控制能力（切看板娘/打字猫、刷新、换装、换猫、音效、收起/恢复）与既有 `localStorage` 记忆保持不变。

## 2 · 改动清单

| 文件 | 改什么 |
|---|---|
| `src/components/ModelWidget.astro` | 唯一改动文件。DOM：`.pet-widget` 内新增 `.pet-stage-wrap`（包住两块画布）、把 `.pet-controls` 换成 `.pet-panel`（含标题/分组/分隔线/当前模型小字）、新增 `#pet-restore` 恢复胶囊。脚本：`#ms-skin` / `#kuro-skin` 固定文案、新增 `#pet-current` 更新、`#ms-toggle` 改为「收起」并在收起后焦点移到 `#pet-restore`、`#pet-restore` 点击恢复并焦点移到 `#pet-live2d`、`setSound` 不再改写按钮文字（改用 `aria-pressed` 驱动图标）。CSS：`.pet-widget` `bottom: 66px → 16px`；新增 `.pet-stage-wrap` 定宽（看板娘 135×180 / 打字猫 200×210）、`.pet-panel` 右侧绝对定位与 hover/focus-within 展开、按钮/恢复胶囊样式、`≤640px` 隐藏规则沿用并覆盖新节点、`prefers-reduced-motion` 选择器更新。 |
| 不改 | `src/styles/tokens.css`（不新增令牌）、`src/consts.ts`、`src/styles/*.css`、`src/content/**`、任何路由、`public/**`、项目层与 `docs/**` 其他文件。 |

## 3 · 契约

### 3.1 路由 / 配置
- URL 路由：无变更。
- `src/consts.ts`：无变更（不新增字段）。
- `COMMENTS`：无变更。

### 3.2 `localStorage` 与查询参数（沿用，不新增 key）
| key | 值域 | 语义 |
|---|---|---|
| `kanban-mode` | `'2d'` \| `'off'` | 收起状态（`off` = 收起） |
| `pet-kind` | `'live2d'` \| `'kuro'` | 当前桌宠种类 |
| `kanban-skin` | `MODELS` 里的 id | 看板娘当前模型 |
| `kuro-skin` | 猫皮肤 id（默认 `'black'`） | 打字猫当前皮肤 |
| `kuro-sound` | `'1'` \| `'0'` | 猫叫音效开关 |

- 不新增 key、不改名、不改值域；老访客已有选择直接继承（`README` / 需求第 8 条）。
- `?kanban=off|2d` 查询参数覆盖行为**保持现状**（`ModelWidget.astro` 初始化段 `urlMode ?? localStorage` 不变）。

### 3.3 DOM / ARIA 契约（id 是回归测试与样式的锚点，全部保留/新增如下）

根节点仍是 `<div id="pet-widget" class="pet-widget" data-pet="live2d|kuro" data-mode="2d|off">`，`data-pet` / `data-mode` 语义不变。内部结构：

```html
<div id="pet-widget" class="pet-widget" data-pet="live2d" data-mode="2d">
  <div class="pet-stage-wrap">
    <canvas id="live2d-container" class="model-stage" width="300" height="400"></canvas>
    <div id="kuro-stage" class="kuro-stage"><canvas id="kuro-canvas" aria-label="打字小黑猫"></canvas></div>
  </div>

  <div class="pet-panel" id="pet-panel" role="group" aria-label="桌宠控制">
    <p class="pet-panel-title">桌宠</p>
    <div class="pet-group" role="group" aria-label="选择桌宠">
      <button class="pet-tab" id="pet-live2d" type="button" aria-pressed="true"><svg class="ico" aria-hidden="true">…</svg><span>看板娘</span></button>
      <button class="pet-tab" id="pet-kuro" type="button" aria-pressed="false"><svg class="ico" aria-hidden="true">…</svg><span>打字猫</span></button>
    </div>
    <div class="pet-sep" role="separator"></div>
    <div class="pet-actions" role="group" aria-label="当前桌宠操作">
      <button class="pet-btn" id="ms-refresh" type="button" data-only="live2d" title="刷新看板娘"><svg class="ico" aria-hidden="true">…</svg><span>刷新</span></button>
      <button class="pet-btn" id="ms-skin" type="button" data-only="live2d" title="换装（当前：koharu）"><svg class="ico" aria-hidden="true">…</svg><span id="ms-skin-label">换装</span></button>
      <button class="pet-btn" id="kuro-skin" type="button" data-only="kuro" title="换一只猫（当前：小黑猫）"><svg class="ico" aria-hidden="true">…</svg><span id="kuro-skin-label">换猫</span></button>
      <button class="pet-btn" id="kuro-sound" type="button" data-only="kuro" aria-pressed="false" title="开启猫叫音效"><svg class="ico ico-sound-off" aria-hidden="true">…</svg><svg class="ico ico-sound-on" aria-hidden="true">…</svg><span>音效</span></button>
    </div>
    <div class="pet-sep" role="separator"></div>
    <button class="pet-btn" id="ms-toggle" type="button" title="收起桌宠"><svg class="ico" aria-hidden="true">…</svg><span>收起</span></button>
    <p class="pet-current" id="pet-current">看板娘 · koharu</p>
  </div>

  <button class="pet-restore" id="pet-restore" type="button" aria-label="叫回桌宠" title="叫回桌宠"><svg class="ico" aria-hidden="true">…</svg><span>桌宠</span></button>
</div>
```

- **保留的 id / 语义**：`pet-widget`、`live2d-container`、`kuro-stage`、`kuro-canvas`、`pet-live2d`、`pet-kuro`（`aria-pressed`）、`ms-refresh`、`ms-skin`、`ms-skin-label`、`kuro-skin`、`kuro-skin-label`、`kuro-sound`（`aria-pressed`）、`ms-toggle`。脚本现有 `getElementById` 全部仍能命中。
- **新增 id**：`pet-panel`、`pet-restore`、`pet-current`。
- **按钮文案（固定，产品已拍）**：`看板娘`、`打字猫`、`刷新`、`换装`、`换猫`、`音效`、`收起`、恢复胶囊 `桌宠`。`#ms-skin-label` 永远是「换装」、`#kuro-skin-label` 永远是「换猫」，**不再**把模型名/猫名写进按钮文字；当前是谁由面板最下一行 `#pet-current` 小字显示：
  - 看板娘：`看板娘 · {modelId}`（如 `看板娘 · koharu`）；
  - 打字猫：`打字猫 · {猫名}`（`BUILTIN_WEB_CATS[].name`，如 `打字猫 · 小黑猫`；引擎就绪前短暂显示 `打字猫 · {id}`，`applyKuroSkin()` 拿到猫名后更新）。
- **图标**：每个按钮一个 `<svg class="ico" aria-hidden="true">`（看板娘/打字猫/刷新/换装/换猫/音效/收起/爪印；路径取自原型 `prototype.html` 的 `<symbol id="i-…">`，可直接内联），纯装饰、不替代文字名称。音效开关用两枚图标（`.ico-sound-off` / `.ico-sound-on`）随 `aria-pressed` 切显隐；**脚本不再改写 `#kuro-sound` 的 `textContent`**（现状那行 `btn.textContent = on ? '🔊' : '🔇'` 删掉，初始化与 `setSound` 只改 `aria-pressed` 与 `title`）。
- **切换宠物只显当前适用的操作**：保留按 `data-pet` 的显隐（`[data-pet='live2d']` 只显 `ms-refresh`、`ms-skin`；`[data-pet='kuro']` 只显 `kuro-skin`、`kuro-sound`；`ms-toggle` 与 `pet-current` 常显）。`data-only` 属性可留作语义/样式钩子（与原型一致）。
- **收起态**：`data-mode="off"` 时 `.pet-stage-wrap` 与 `.pet-panel` 隐藏（`display: none`），只有 `#pet-restore` 显示（`display: inline-flex`）且 `pointer-events: auto`，不依赖 hover；点它把 `data-mode` 改回 `2d`、按记住的 `data-pet`/皮肤恢复，焦点移到 `#pet-live2d`。点 `#ms-toggle` 收起后焦点移到 `#pet-restore`。
- **键盘与焦点**：Tab 可依次聚焦面板按钮（面板隐藏态用 `opacity: 0; pointer-events: none`，**不用 `display:none`/`visibility:hidden`**，否则 Tab 进不去）；`:focus-within` 时面板展开。焦点环复用 `src/styles/base.css:64-66` 的全局 `:focus-visible`（`2px solid var(--link)`，offset 2），不另写。`ms-skin` / `kuro-skin` 的 `title` 带当前值：`换装（当前：{modelId}）`、`换一只猫（当前：{猫名}）`。

### 3.4 几何契约（原型数值，实现必须对得上）
| 项 | 值 |
|---|---|
| dock 静置 | `position: fixed; left: 8px; bottom: 16px; z-index: 90; pointer-events: none;`（删掉原 `bottom: 66px` 及其注释） |
| 桌宠视觉盒（`.pet-stage-wrap`） | 看板娘 `135×180`（= 300×400 画布 × scale 0.45）；打字猫 `200×210`；`pointer-events: auto`，`transition: width/height var(--dur) var(--ease)` |
| 画布 | `#live2d-container` 保持 300×400 属性 + `position:absolute; left:0; bottom:0; transform: scale(0.45); transform-origin: left bottom`（保留 `:global` 写法，`mount()` 重建 canvas 会丢 scoped 属性）；`.kuro-stage` `position:absolute; inset:0`，canvas `100%×100%`。两者显隐规则沿用 `data-pet` / `data-mode` |
| 面板 `.pet-panel` | `position:absolute; left: calc(100% + 10px); bottom: 0; width: 142px; padding: 8px; border-radius: var(--radius-card); background: var(--card); border: 1px solid var(--border); box-shadow: var(--shadow-lift);` 默认 `opacity:0; translate:-6px 0; pointer-events:none; transition: opacity var(--dur) var(--ease), translate var(--dur) var(--ease);` |
| 展开条件 | `.pet-widget:is(:hover, :focus-within) .pet-panel { opacity:1; translate:0 0; pointer-events:auto; }`（父 `.pet-widget` 仍是 `pointer-events:none`，所以只覆盖桌宠与面板自身区域，不挡正文） |
| 10px 空隙桥 | `.pet-panel::before { content:''; position:absolute; right:100%; top:0; bottom:0; width:12px; }`（透明；鼠标从桌宠滑到面板不断 hover） |
| 面板垂直对齐 | 底部对齐（`bottom: 0`，与 `.pet-widget` 底边即桌宠底边齐平）；不采用纵向居中变体 |
| 按钮 `.pet-tab, .pet-btn` | `display:flex; align-items:center; gap:8px; width:100%; height:32px; padding:0 10px; border:1px solid transparent; border-radius:999px; background:transparent; color:var(--text-soft); font-size:.82rem; font-weight:500; line-height:1; text-align:left; white-space:nowrap; cursor:pointer;` hover `background: var(--bg-soft); color: var(--text)`；`[aria-pressed='true']`：`background: var(--brand-soft); border-color: var(--brand); color: var(--text); font-weight:600`，其 `.ico { color: var(--link) }` |
| 分隔线 `.pet-sep` | `height:1px; margin:6px 4px; background: var(--border)` |
| 面板标题 `.pet-panel-title` | `margin:2px 8px 6px; font-size:.7rem; font-weight:700; letter-spacing:.08em; color:var(--text-soft)`，文案「桌宠」 |
| 当前模型小字 `.pet-current` | `margin:6px 8px 2px; font-size:.7rem; line-height:1.4; color:var(--text-soft); white-space:nowrap; overflow:hidden; text-overflow:ellipsis` |
| 图标 `.ico` | `width:15px; height:15px; flex:none; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round` |
| 恢复胶囊 `#pet-restore` | 默认 `display:none`；`[data-mode='off']` 时 `display:inline-flex; align-items:center; justify-content:center; gap:6px; height:36px; padding:0 14px; border:1px solid var(--border); border-radius:999px; background:var(--card); color:var(--text-soft); font-size:.82rem; font-weight:500; white-space:nowrap; box-shadow:var(--shadow); pointer-events:auto; cursor:pointer;` hover `border-color: var(--brand); background: var(--bg-soft); color: var(--text)` |
| 窄屏 | `@media (max-width: 640px) { .pet-widget { display: none; } }` 保持不变（恢复胶囊也在 `.pet-widget` 内，窄屏一并隐藏） |
| 减弱动效 | `@media (prefers-reduced-motion: reduce)` 里把原 `.pet-controls` 换成 `.pet-panel, .pet-stage-wrap, .pet-tab, .pet-btn, .pet-restore { transition: none; }` |
| 颜色 | 全部走 `src/styles/tokens.css` 现有令牌（HC-1），不新增令牌、不写裸色值（`svg` 的 `fill:none; stroke:currentColor` 不算色值） |

## 4 · 变更

**无破坏性变更。** 单仓内部组件改造，无路由 / 配置 / 数据契约变化；`localStorage` 五个 key 与 `?kanban=` 行为不变，现有按钮 id 全保留。

**有意的行为变化（需求 + 设计口径，不算破坏性）**：
- 控制区从「桌宠下方两排（`.pet-controls`，`position: fixed; left: 10px; bottom: 8px`）」改为「桌宠右侧竖向面板（`.pet-panel`，`absolute; left: calc(100% + 10px); bottom: 0`）」。
- 桌宠静置位置 `bottom: 66px → 16px`（原来 66px 是给下方按钮让位，现在右侧不需要）。
- `#ms-toggle` 文案「–」→「收起」（收起态下按钮不再承担「+」恢复，由 `#pet-restore` 胶囊承担）；`#ms-skin` / `#kuro-skin` 文案固定（去掉「非 koharu 时把模型名写进按钮」的现状行为），模型/猫名移到 `#pet-current` 小字。
- 收起态不再显示切换器（原来 off 态常显切换器 + `+`）；收起态只显示恢复胶囊。

## 5 · 验收 checklist

**门禁（命令）**
- [ ] `npm test` 通过（无纯数据层改动，不新增/不改 `src/**/*.test.ts`；现有 9 文件 162 条保持全过）。
- [ ] `npm run build` 通过（33 页）。
- [ ] `npm run check` 通过（0 errors）。
- [ ] HC-1 起手式：`git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" -- 'src/components/ModelWidget.astro'` 0 命中（无裸色值）。

**REQ-001 的 10 条验收（逐条）**
- [ ] 1. 桌面任一页（如 `/`、`/blog/hello-world`），鼠标不在桌宠上：面板不可见（`getComputedStyle(document.querySelector('.pet-panel')).opacity === '0'`）、不可点（`pointer-events: none`），左下角除桌宠本体外无按钮组挡正文。
- [ ] 2. 鼠标移入桌宠本体：面板在桌宠**右侧**出现——`#pet-panel` 的 `getBoundingClientRect().left` 等于 `#pet-widget`（`.pet-stage-wrap`）的 `right + 10`（±1px），且在桌宠下方不出现任何按钮；悬停前后 `#live2d-container` / `#kuro-stage` 的 `getBoundingClientRect()` 不变（桌宠不被挤动）。
- [ ] 3. 面板与桌宠不重叠、底边对齐（`#pet-panel` 的 `bottom === #pet-widget` 的 `bottom` ±1px）；1280×720 与 1024×600 视口下：面板左/右/上/下四边都在视口内（`rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight`）；看板娘（135px）与打字猫（200px）两种宽度都过；`width === 142`；142px 面板里的每个按钮都完整可见、无横向裁剪。
- [ ] 4. 悬停展开后点 `打字猫` → `data-pet` 变 `kuro`、`#pet-kuro[aria-pressed='true']`、`#pet-live2d[aria-pressed='false']`；`#ms-refresh`/`#ms-skin` 隐藏，`#kuro-skin`/`#kuro-sound` 显示，`#ms-toggle` 始终显示；切回看板娘反之。
- [ ] 5. 看板娘：点 `刷新` 触发重载（`#ms-refresh.is-loading` 脉冲，约 1.2s 后停，画面恢复）；`换装` 依次切换到下一个模型并持久化（`localStorage['kanban-skin']` 跟着变，`#pet-current` 变成 `看板娘 · {新 id}`）。打字猫：`换猫` 切到下一只猫并持久化（`localStorage['kuro-skin']` 变，`#pet-current` 变成 `打字猫 · {猫名}`，`#kuro-skin` 的 title 带当前猫名）；`音效` 点一下 `aria-pressed` 取反、title 在「开启猫叫音效/关闭猫叫音效」间切换、`localStorage['kuro-sound']` 变 `1`/`0`，图标随之切换。
- [ ] 6. 点 `收起`：`#pet-widget[data-mode='off']`、桌宠与面板消失（`.pet-stage-wrap`、`.pet-panel` 均 `display:none`）、`#pet-restore` 可见（`display:inline-flex`，36px 高胶囊，含爪印图标 +「桌宠」文字，`aria-label="叫回桌宠"`），不 hover 也能直接点；点它后 `data-mode` 回 `2d`、桌宠按记住的种类/皮肤回来、`document.activeElement === #pet-live2d`；`localStorage['kanban-mode']` 在 `off`/`2d` 间正确切换。
- [ ] 7. 鼠标从桌宠移进面板（经过中间 10px 空隙）面板不闪断；鼠标移到页面其它区域（非桌宠/非面板）后，面板显隐属性回到隐藏（`opacity 0`、`pointer-events none`），正文不再被挡。
- [ ] 8. 刷新页面：`localStorage` 的 `pet-kind` / `kanban-skin` / `kuro-skin` / `kuro-sound` / `kanban-mode` 五个值都被沿用——收起态刷新仍收起且恢复胶囊在；打字猫 + 某猫皮肤刷新后仍是那只猫；音效开关保持；`?kanban=off` 仍能强制收起（原行为）。
- [ ] 9. 键盘：桌面视口按 Tab 能依次聚焦到 `#pet-live2d` → `#pet-kuro` → `#ms-refresh`（当前适用操作）→ `#ms-toggle` 等面板按钮；焦点进入时面板展开（`:focus-within`），每个按钮有可见焦点环（`outline: 2px solid var(--link)`，来自全局 `:focus-visible`）与可读名称（按钮文本 + `aria-label`，不是只有图标）；收起态 Tab 能聚焦到 `#pet-restore`，面板内按钮不可达。
- [ ] 10. 375px（≤640px）视口：`#pet-widget`（含桌宠、面板、恢复胶囊）整体 `display:none`，页面不出现桌宠与控制区；与修前一致。

**技术细节**
- [ ] 面板锚点：`getComputedStyle(document.querySelector('.pet-panel')).left` 解析后等于桌宠盒宽 + 10（看板娘 = 145px，打字猫 = 210px，相对 dock 左边）。
- [ ] 层级：桌宠 dock `z-index: 90`，低于搜索遮罩 `100`（`SearchPanel.astro`）——打开搜索时遮罩盖住桌宠与面板；高于内容区。`git grep -n "z-index" -- src/components/ModelWidget.astro src/components/SearchPanel.astro` 复核。
- [ ] 亮/暗两套主题下面板底色 `--card`、边框 `--border`、hover/选中态 `--brand-soft`/`--brand` 观感正常（设计师验收）。
- [ ] `prefers-reduced-motion: reduce` 下无过渡动画（DevTools 模拟后 hover 面板立即出现/消失，`transition` 为 none）。
- [ ] 面板高度不溢出：1280×720、1024×600 下 `#pet-panel` 的 `top >= 0`（面板约 260px 高，`bottom:16` 下需视口高 ≥ ~280px；桌面验收视口均满足）。

**不在本 ISSUE 验收（超 REQ 范围，本期不做）**
- 加载中占位骨架 / 加载失败兜底卡 + 重试（原型 `data-state='loading'|'error'`、`.pet-loading` / `.pet-error` / `#pet-retry`）：**本期不实现**，保留现有 `is-loading` 脉冲；产品已确认不作强制项，如负责人要另提。

## 6 · 回滚方案

- 纯代码改动，单文件单提交：`git revert <该提交>` 即可完全回退（无迁移、无不可逆项、无数据回填）。
- `localStorage` 五个 key 新旧实现完全兼容（键名与值域不变），回滚后老访客状态照常读取。
- 无新增依赖、无配置变更，回滚不影响 `package.json` / 锁文件。

## 7 · 实现方案

### 7.1 技术选型
- 沿用 Astro 原生 `<style>` + 原生 TS `<script>`（同一 `.astro` 文件内就地改），不引入任何依赖或框架。
- 图标内联 SVG（照搬原型的 8 个 `<symbol>` 路径，展开成 `<svg class="ico" viewBox="0 0 24 24">`，加 `aria-hidden="true"`），不用 emoji 作为按钮唯一视觉/名称。
- 颜色/圆角/阴影/时长/缓动全部复用 `tokens.css` 现有令牌（清单见 §3.4），**不新增令牌**。

### 7.2 结构改法与「为什么必须有 `.pet-stage-wrap`」
- 现状 `.pet-widget` 的布局盒是未缩放的画布尺寸（300×400，`transform: scale(0.45)` 不改变布局盒），如果直接把面板写成 `left: calc(100% + 10px)`，面板会落在 8+300+10 处，离桌宠视觉右缘差 175px，与「紧贴桌宠右侧 10px」不符。
- 所以照原型加 `.pet-stage-wrap`：宽高按 `[data-pet]` 显式定为 `135×180` / `200×210`，画布绝对定位在 wrap 内（live2d 保持 300×400 + `scale(0.45)`、`transform-origin: left bottom`，与 wrap 左下角对齐；kuro 画布铺满 200×210）。这样 dock 的布局宽度 = 桌宠视觉宽度，`left: calc(100% + 10px)` 才恰好是视觉右缘 +10px，悬停热区也收敛到桌宠视觉范围（不再包含原来右侧 165px 的透明空白）。
- DOM 顺序：stage-wrap → panel → restore。panel/restore 是 `.pet-widget` 直接子元素，`position: absolute` 不参与布局。

### 7.3 脚本改动点（都在 `ModelWidget.astro` 的 `<script>`）
1. **删除** 两处 label 改写：`mount()` 里 `label.textContent = skin === 'koharu' ? '换装' : skin`；`applyKuroSkin()` 里 `label.textContent = skin.name`（`#ms-skin-label` / `#kuro-skin-label` 固定文案；title 改为带当前值）。
2. **删除** `applyModeState()` 里对 `#ms-toggle` 的 `textContent = mode === '2d' ? '–' : '+'`；**删除** 初始化与 `setSound()` 里对 `#kuro-sound` 的 `btn.textContent = '🔊'/'🔇'`（只保留 `aria-pressed` 与 `title` 更新；图标由 CSS 按 `aria-pressed` 切显隐）。
3. 新增 `updateCurrent()`：按 `widget().dataset.pet` 与当前 model / cat 名写 `#pet-current`（看板娘 `看板娘 · ${currentSkin ?? getSavedSkin()}`；打字猫 `打字猫 · ${kuroCats.find(c=>c.id===kuroSkinId)?.name ?? kuroSkinId}`）。调用点：初始化末尾、`setPetKind()`、`mount()`、`applyKuroSkin()`（引擎就绪后补上猫名）。
4. 新增 `#pet-restore` 点击监听：`setMode('2d'); document.getElementById('pet-live2d')?.focus();`；`#ms-toggle` 的点击回调在 `setMode('off')` 之后 `document.getElementById('pet-restore')?.focus();`（都在现有 `setMode` 语义之上加焦点转移，不改引擎加载/停止逻辑）。
5. `data-only` 仅作样式/语义钩子，显隐规则继续用 `[data-pet='live2d']` / `[data-pet='kuro']` 选择器（与原实现一致）。
6. 引擎相关逻辑（live2d 加载/换装/刷新、kuro 引擎动态 import、音效、指针事件、visibilitychange、`?kanban=`）**一行不动**。

### 7.4 待定项结论（负责人/产品问的那两条）
**① 静置 `bottom: 16px` 是否与站内其它 fixed 元素冲突 → 结论：不冲突，采用 `bottom: 16px`。** 核对全站 `position: fixed` 元素：
| 元素 | 位置 / 层级 | 与桌宠（left 8 / bottom 16 / z 90，最右到面板 360px）是否相交 |
|---|---|---|
| 顶栏 `.site-header.is-overlay`（`layout.css:67`） | 顶部通栏，`z 20` | 不相交（上下两端） |
| 右下悬浮按钮 `.floating-actions`（`FloatingActions.astro:44-47`） | `right: 28px; bottom: 44px; z 80` | 不相交：≥641px 时其左缘 ≥ 641−28−37=576px，桌宠+面板最右在 641px 视口下为 8+200+10+142=360px，横向还差 ≥216px；≤640px 时桌宠整体隐藏（只剩右下按钮） |
| 搜索遮罩 `.overlay`（`SearchPanel.astro`） | `inset: 0; z 100` | 不冲突：100 > 90，打开搜索时遮罩盖住桌宠（与修前一致） |
| 文章壁纸 `.article-wallpaper`（`[...slug].astro`） | `z -1` 全屏底 | 在底层，不交互 |
| 无 | 全站没有其它 fixed 底部元素/提示条（`bottom:` 全量 grep 过） | — |

**② 加载失败兜底（占位卡 + 重试）→ 结论：本期不做。** 属新用户可见行为、不在 REQ-001 验收内（产品已确认不作强制项）；原型的 `data-state='loading'|'error'`、`.pet-loading` / `.pet-error` / `#pet-retry` 与 `data-align` / `data-restore` 变体都不落地，保持现有 `is-loading` 脉冲。若负责人想要，另提（超本 REQ 范围，待负责人确认）。

**③ 记忆**：沿用现有 5 个 `localStorage` key + `?kanban=`（§3.2），不新增、不迁移。

### 7.5 风险
- **面板高度 vs 矮视口**：面板约 260px 高 + `bottom: 16px`，视口高 < ~280px 时面板顶部会出界（桌面验收视口 720/600 都够用）；不做滚动兜底以免和设计稿不一致，若测试用到更矮视口再议。
- **`:focus-within` 展开依赖面板不在 `display:none`**：只用 opacity/pointer-events 控制显隐；收起态才是 `display:none`（此时 `#pet-restore` 接替焦点入口）。
- **`:global` 选择器**：`mount()` 会重建 `#live2d-container`，相关规则必须保持 `:global` 写法（现状如此），`.pet-stage-wrap` 里的绝对定位别写成会被 scoped 隔离的裸选择器。
- **切换宠物时容器尺寸切换**（135×180 ↔ 200×210）带 `--dur` 过渡；live2d canvas 的 `transform-origin: left bottom` 保证过渡期间贴底不跳。
- **悬停区变小**：从原来 300×400 布局盒缩到视觉 135×200 盒，鼠标在桌宠右侧虚空处不再触发（符合需求「鼠标移到桌宠身上」）。

## 8 · 生成物与校验

- 生成物：仅 `src/components/ModelWidget.astro` 的改动；无新增文件、无新增依赖、无新令牌、无新路由。
- 校验命令：`npm test`（保持 162 通过）· `npm run build`（33 页）· `npm run check`（0 errors）· `npm run dev` 逐条走 §5 的页面项（375px / 1024×600 / 1280×720，亮暗两套主题）。
- 测试：本改动不碰 `src/lib/` 纯数据层，不新增 vitest 单测；页面行为与几何按 §5 的 console 量法与真浏览器截图验收（测试工程师用例按 §5 映射）。
- 回滚演练：`git revert` 单提交即可（§6）。
