---
id: ISSUE-002
title: 修复 P1：搜索结果样式失效 + 暗色首页首屏过亮
status: closed
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 设计师整站设计评估（PR #4 评论 7768031100）
  - 2026-12-16 设计师 REQ-001 上线后回看（PR #4 评论 7767483346）
---

# ISSUE-002 · 搜索结果样式失效 + 暗色首页首屏过亮

设计师整站评估里两条 P1（按建议顺序先修这两条）。基线 `origin/master` `5ff6064`。

## 现象

### S1 · 搜索结果样式整块失效（P1）

- `src/components/SearchPanel.astro:169-186` 用 `createElement` 生成结果项，节点上没有 Astro 的作用域属性 `data-astro-cid-*`，而线上 CSS 是作用域选择器（如 `.results[data-astro-cid-lsfpl5zw] a[data-astro-cid-lsfpl5zw]` 等）。
- 线上实测：搜 `tmux` 时结果里的 `a` / `.t` / `.d` 全部是 `display:inline; 16px; font-weight:400; 蓝色` —— 标题与摘要连成一段，没有 padding / 省略 / 悬停态，键盘上下选中也没有 `aria-selected` 高亮（看不出选中哪条）。

### S2 · 暗色首页首屏仍是一整屏亮图（P1）

- `src/consts.ts` 的 `HERO_TONE='light'` 只按底图明暗决定 hero 文字色；暗色主题下首屏仍是 100svh 粉白蜡笔小新全家福，和深色正文页面断层。
- 负责人工作区已有未提交的 tint 尝试：`Hero.astro`（`.hero-tint` / `.hero-type-wrap`）、`tokens.css`（`--hero-image-blend` / `--hero-image-tint`）、`consts.ts`（`HERO_FOCUS` 38% 45%）、`tokens.test.ts`（+1 条底托对比度用例）。设计师建议推进进正式方案。
  - 参考（只读，别把负责人 WIP 直接提交进本分支）：`git -C E:/github/my-blog diff`（主仓工作区，未提交）。

## 复现

- S1：线上 https://blog.zhgyx.dpdns.org/ 打开搜索面板搜 `tmux`，看结果项样式；或看 `SearchPanel.astro:169-186`。
- S2：暗色主题打开首页（1280×800）。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：S1 搜索结果项恢复卡片样式（标题 / 摘要排版、悬停、键盘 `aria-selected` 高亮），并补一条能拦住这类写法（动态节点没吃到作用域样式）的断言；S2 暗色主题首屏不再整屏亮图、与暗色页面协调，亮色主题与对比度合同不退步。
- 实际：见上。

## 修复方向与验收点

> 架构师落笔（2026-12-16）。行号以基线 `4f946e7`（= master `5ff6064` + 本 issue 文档）为准。
> 不纳入本 ISSUE：负责人主仓工作区里未提交的 WIP 只读参考，**别 cherry-pick、别把主仓改动带进本分支**（本分支按下面写法规格重新实现）。WIP 里三件与 S2 无关的东西本 ISSUE **不做**：`HERO_FOCUS` 改 `38% 45%`（`consts.ts`）、窄屏 `.hero` 高度 88svh → 80svh、`.hero-type` `translate: 0 0.6em` 下移——后两项属设计师整站评估的 P2「Hero 文案构图」，另案处理。
> **S2 / S1 视觉口径已由设计师在 PR #5 评论定稿**（评论 7762072208，2026-12-16）。下文数值均为设计师定稿口径：tint `rgba(11, 18, 32, 0.60)` × `multiply`；底托 68% / blur 4px / 桌面 `-0.22em -0.55em` / ≤640 `-0.18em -0.7em`，且**底托与 tint 只在 `data-theme='dark'` × `data-hero-tone='light'` 下显示**（亮色主题像素零变化）；暗色 fallback `#1b2433 → #121a28` 核准；暗色下 72px 浅色 scrim 带**接受、不改**。验收阈值不变：压暗后纯白相对亮度 ≤ 0.35、底托合成对比度 ≥ 4.5:1、暗色 fallback 色标相对亮度 < 0.1。

### 总约束（两题都适用）

- 唯一源码改动面：
  - S1：`src/components/SearchPanel.astro` + 新增 `src/styles/scoped-styles.test.ts`
  - S2：`src/components/Hero.astro` + `src/styles/tokens.css` + `src/styles/tokens.test.ts`
  - 其余一律不动：`src/consts.ts`、其它 `src/styles/*.css`、其它组件、路由、`package.json`/锁文件、依赖。
- 门禁：`npm test`、`npm run build`（33 页）、`npm run check`（0 errors）全过。
- 新颜色只进 `tokens.css` 令牌（HC-1，组件里不写裸色值）；新增源扫描守卫照 `tokens.test.ts` 的风格带**自检**断言（防空头支票）。
- 分工：前端工程师编码 + 配套测试；设计师给 S2 视觉口径并看亮/暗截图确认；测试工程师修前基线 + 测试计划 + 整轮验证。单仓 `my-blog`，`涉及: [my-blog]`，非破坏性变更。

---

### S1 · 搜索结果样式整块失效

**根因（已复核）**
- `src/components/SearchPanel.astro:169-186` 用 `createElement` 造 `li` / `a` / `span.t` / `span.d`，这些节点没有 Astro 的 `data-astro-cid-*` 作用域属性；而 `SearchPanel.astro:92-115` 的 `.results a`、`.results li[aria-selected='true'] a`、`.results .t`、`.results .d` 会被编译成带 `[data-astro-cid-…]` 的选择器，全部匹配不到 → 标题/摘要连成蓝字、无 padding/省略/hover/选中态高亮（`aria-selected` 的高亮也一起失效）。

**修复方向**
1. 在 `SearchPanel.astro` 的 `<style>` 里，**把落到动态节点上的选择器包进 `:global(...)`**，仍以静态（带作用域）的 `.results` 为锚点，不把 `.results` 本身 global 化（避免样式泄漏到别的组件）：

   ```css
   .results :global(a) {
     display: block;
     padding: 10px 12px;
     border-radius: 10px;
     color: var(--text);
   }
   .results :global(a:hover),
   .results :global(li[aria-selected='true'] a) {
     background: var(--brand-soft);
     text-decoration: none;
   }
   .results :global(.t) {
     display: block;
     font-weight: 600;
     font-size: 0.96rem;
   }
   .results :global(.d) {
     display: block;
     color: var(--text-soft);
     font-size: 0.84rem;
     white-space: nowrap;
     overflow: hidden;
     text-overflow: ellipsis;
   }
   ```

   - **整段选择器写进 `:global()`**：`.results :global(li[aria-selected='true'] a)` 对；`.results :global(li) a` 错（末尾 `a` 仍会被加作用域属性而失配）。
   - 颜色/尺寸数值照抄现规则，不改设计；`.results:empty`、`.empty`、`.sr-only` 等静态节点规则不动。
2. JS（`:137-280`）一行不改：保留现有 `createElement` 结构、`role=option/listbox`、`aria-selected`、键盘上下/Enter/Esc/Tab 焦点陷阱、评分与懒加载。不采用「把样式搬到全局 CSS 文件」或「手写 data-astro-cid」方案（前者破坏组件样式就地约定，后者依赖构建期 hash 不可维护）。
3. **回归守卫**：新增 `src/styles/scoped-styles.test.ts`（纯静态源扫描，vitest 自动收 `src/**/*.test.ts`），专门拦「动态节点没吃到作用域样式」这一类写法：
   - 扫 `src/**/*.astro`（排除 `src/vendor/`），按 `<style>`（跳过 `is:inline`）与 `<script>` 切块，模板区 = 首个 `<style` / `<script` 之前的标记。
   - **动态-only 类名**：从 `<script>` 收集 `className = '…'`（按空白拆）、`classList.add|remove|toggle('…')`、innerHTML 模板里的 `class="…"`；减去模板区里出现过的类名（`class="…"` 与 `class:list` 里的字符串字面量）。每个动态-only 类名在 `<style>` 里的每次出现（形如 `.t`）若不在 `:global(...)` 括号内，判失败（按括号配对剥离 `:global(...)` 段后再匹配）。
   - **动态-only 标签**：`<script>` 里 `createElement('tag')` 的 tag，减去模板区出现过的 `<tag`。剔除 `:global(...)` 段后的选择器里若出现该标签作为标签选择器（如 `.results a`、`li[...] a`），判失败。
   - **自检**：旧写法片段 `.results a{}`、`.results .t{}` 必须被判违规；新写法 `:global(...)` 必须通过；扫描到的文件数 > 0 且包含 `SearchPanel.astro`。
   - 已核对不误伤：`ModelWidget.astro`（`canvas` 在模板里静态存在，`.is-visible` 已在 `:global()` 内）、`ContactCard.astro` / `FriendInfoCode.astro` / `comments/Comments*.astro`（动态 textarea / script / link 标签没有对应 scoped 样式规则）。
   - 设计师补充建议（加在同文件，不替代通用守卫）：再直接断言 `SearchPanel.astro` 的 `<style>` 里 5 条结果规则（`.results :global(a)`、`.results :global(a:hover)`、`.results :global(li[aria-selected='true'] a)`、`.results :global(.t)`、`.results :global(.d)`）整段都在 `:global(...)` 内。

**验收点**
- [ ] **反证**：把 `SearchPanel.astro` 的 4 条规则临时改回非 `:global` 写法，`npx vitest run src/styles/scoped-styles.test.ts` 必须红；按上面改完必须绿；自检断言在。
- [ ] `npm run dev` 打开搜索、搜 `tmux`（或任意命中词）：
  - `#search-results a` computed：`display: block`、`padding: 10px 12px`、`border-radius: 10px`、`color` = `--text`；
  - `.t`：`display: block`、`font-weight: 600`、`font-size: 0.96rem`；
  - `.d`：`display: block`、`color` = `--text-soft`、`font-size: 0.84rem`、`white-space: nowrap; overflow: hidden; text-overflow: ellipsis`；
  - 标题与摘要分行、长摘要省略号生效。
- [ ] 悬停结果项：背景变 `--brand-soft`；键盘 `ArrowDown` / `ArrowUp` 移动后，`li[aria-selected='true']` 那条有 `--brand-soft` 底、其余 `false` 无底色（键盘选中哪条一眼看得出）；`Enter` 跳转、`Tab` 焦点环、`Esc` / 点遮罩关闭、`#search-empty` 空态、清空输入 `.results:empty` 隐藏均正常。
- [ ] 亮/暗两套主题结果项观感正常（走 `--text` / `--text-soft` / `--brand-soft` 令牌；设计师已核对比度：未选中亮 15.80/5.45、暗 14.12/6.64，选中底合成后 `--text` 13.92/10.87、`--text-soft` 4.80/5.11，均 ≥4.5:1）；375px 窄屏结果列表样式同样生效。
- [ ] `git diff 5ff6064 -- src/components/SearchPanel.astro` 只有 `<style>` 内选择器的变化，`<script>` 0 行改动。

---

### S2 · 暗色主题首页 Hero 仍是一整屏亮图

**契约边界（先定清楚，别混）**
- `data-hero-tone`（写在 `<html>`，来自 `HERO_TONE`）= 「底图本身是明是暗 → 选哪套 hero 文字配色」；`data-theme` = 「访客选的深浅主题」。**两件事不混。**
- S2 加的是 **`data-theme='dark'` × `data-hero-tone='light'`** 组合下的底图压暗层 + 暗色兜底 + 文案底托；不改 `HERO_TONE`（仍 `'light'`）、不改 `--hero-ink` / `--hero-halo` / `--hero-scrim` 的既有值（保住 `tokens.test.ts` 原有两套对比度合同）、不改 `HERO_IMAGE` / `HERO_FOCUS`。

**修复方向**
1. `src/styles/tokens.css` —— 只往 `:root[data-theme='dark']` 块里加（该块在文件里位于 `:root[data-hero-tone='light']` 之后，同权重级联可覆盖；`tokens.test.ts` 的「暗色块」正则也已按这个块解析）：
   ```css
   /* 深色主题下把浅色底图的 Hero 压暗一档（只作用于表现层，不改 --hero-ink/--hero-scrim：
      它们由 data-hero-tone 决定，属底图明暗那套对比度合同）。
      tint 颜色 = 暗色 --bg #0b1220 原值 rgb(11,18,32)，alpha 0.60（设计师口径，可接受区间 0.56–0.64）。 */
   --hero-image-blend: multiply;
   --hero-image-tint: rgba(11, 18, 32, 0.60);
   /* 暗色主题的首帧兜底：底图未加载/被阻断时不再闪浅粉（设计师核准） */
   --hero-fallback: linear-gradient(160deg, #1b2433, #121a28);
   ```
   - 数值为设计师定稿：`multiply` + `rgba(11, 18, 32, 0.60)`（实测纯白 × tint → `rgb(109, 113, 121)` / `#6d7179`，相对亮度 **0.164** ≤ 0.35；对暗色 `--bg` 3.82:1）；`--hero-fallback` 色标 `#1b2433`（相对亮度 ≈ 0.017）/ `#121a28`（≈ 0.010）都 < 0.1。亮色原 fallback `#f6e9ee → #e9eff8` 不改。
   - 亮色主题不声明这两枚 tint 令牌（引用只在暗色生效的规则里，`tokens.test.ts` 的「引用不存在的令牌」扫描因暗色块有声明而通过）。
2. `src/components/Hero.astro`：
   - **模板**：在 `<img class="hero-img">`（`:11-20`）之后、`<div class="hero-scrim">`（`:21`）之前插 `<div class="hero-tint" aria-hidden="true"></div>`——DOM 顺序即层序：压在图上、在 scrim 与文案之下。
   - **压暗层样式**（scoped + `:global` 前缀）：
     ```css
     .hero-tint { display: none; position: absolute; inset: 0; pointer-events: none; }
     :global(:root[data-theme='dark'][data-hero-tone='light']) .hero-tint {
       display: block;
       background: var(--hero-image-tint);
       mix-blend-mode: var(--hero-image-blend);
     }
     ```
     同时限定 `data-theme='dark'` 与 `data-hero-tone='light'`：暗色主题只压浅底图，将来 `HERO_TONE` 换成 `'dark'` 时不会把本来就暗的图二次压黑；亮色主题默认 `display:none`（不渲染、不参与混合，零可见变化）。**不给 `<img>` 加 `filter`**（会碰 LCP 图的解码渲染路径）。不改 `hero-img` 的 `fetchpriority` / 预加载 link。
   - **文案底托（S2 配套必需，且只在暗色 × 浅底图显示）**：暗色 tint 把底图压暗后，`HERO_TONE='light'` 的深墨字 `--hero-ink`（#14181d）内填色在暗底上不够读（最坏纯黑底 1.18:1），靠半透明 `--hero-halo` 底托把字下托成亮底；负责人口径是「亮色保持不变」，所以底托与 tint 同范围收紧（基础规则 `display:none`，亮色主题不出现这层胶囊）：
     ```css
     .hero-type-wrap { position: relative; display: inline-block; max-width: 100%; }
     .hero-type-wrap::before {
       content: '';
       display: none;              /* 只在 data-theme='dark' × data-hero-tone='light' 下显示 */
       position: absolute;
       inset: -0.22em -0.55em;
       border-radius: 999px;
       background: color-mix(in srgb, var(--hero-halo) 68%, transparent);
       backdrop-filter: blur(4px);
       -webkit-backdrop-filter: blur(4px);
     }
     :global(:root[data-theme='dark'][data-hero-tone='light']) .hero-type-wrap::before { display: block; }
     .hero-type-wrap > .hero-type { position: relative; display: block; }
     ```
     - 模板改为 `<p class="hero-type-wrap"><span class="hero-type">…</span></p>`（`<p>` 内不能嵌 `<p>`，`.hero-type` 改 `span` + `display:block`；`.hero-type-text` / `.hero-caret` / 打字机脚本用的选择器不变）；原 `.hero-type` 的 margin/字号/描边/光标样式保留。
     - 底托 `68%` 与 `tokens.test.ts` 新用例里的 0.68 **必须同值同步**（测试里注释注明来源是 Hero.astro 的 color-mix）。
     - 窄屏（≤640px）底托 `inset: -0.18em -0.7em`（两行文案兜住）；`border-radius: 999px`、`blur(4px)` 不变。
     - 底托只服务暗色 × 浅底图组合；深色底图（将来若换暗图）不显示底托，仍走原白字 + 深 scrim 合同。
     - **不做** `translate: 0 0.6em` 下移。
3. `src/styles/tokens.test.ts`（加在「整屏 Hero 的遮罩合同」describe 里，复用 `parseBlock` / `composite` / `contrastRatio`）：
   - **① tint 令牌与压暗幅度**：从 `tokens.css` 取 `:root[data-theme='dark']` 块，断言 `--hero-image-tint`、`--hero-image-blend` 存在；blend = `multiply`（压暗类）；tint 的 RGB 等于暗色 `--bg`（#0b1220 → rgb(11,18,32)，防两处漂移）；按 `multiply` 带 alpha 的合成公式逐通道算 `C = Cb*(1-a) + a*(Cb*Cs/255)`，对最坏亮图纯白 `#ffffff` 合成后得 `rgb(109, 113, 121)`、相对亮度 **0.164 ≤ 0.35**（原图 1.0；对暗色 `--bg` 3.82:1）。**自检**：a=0（无 tint）时亮度 = 1.0 必须判不达标——证明断言不是空头支票。
   - **② 底托的对比度合同（只在暗色 × 浅底图组合断言）**：底托只在 `data-theme='dark'` × `data-hero-tone='light'` 显示 → 只对浅底图那套深墨 `--hero-ink`（#14181d）断言「`--hero-halo` 68% 叠在底图上」≥ 4.5:1，底图取两种极端：纯黑（tint 后仍黑）→ 底托合成 `rgb(173,173,173)` = **7.94:1**；纯白经 tint → `#6d7179` → 底托合成 `rgb(208,210,212)` = **11.76:1**。**自检**：去掉底托（α=0）时最坏纯黑底只有 **1.18:1**，必须判不达标；68% 常量与 `Hero.astro` 的 `color-mix` 一致。
   - **③ 暗色 fallback**：`:root[data-theme='dark']` 块声明 `--hero-fallback`，其 `#rrggbb` 色标逐个相对亮度 `< 0.1`（`#1b2433` ≈ 0.017 / `#121a28` ≈ 0.010）；暗色块在文件中的位置在 `:root[data-hero-tone='light']` 块之后（确认级联覆盖成立）；亮色原 fallback 仍为原值。
   - **④ tint 与底托都只在暗色主题 × 浅底图生效**（源扫描 `Hero.astro`）：模板有 `hero-tint` 节点、在 `img` 之后 `scrim` 之前、带 `aria-hidden` 与 `pointer-events:none`；`.hero-img` 无 `filter:`；`<style>` 里 `.hero-tint` 基础规则含 `display: none`，同时含 `data-theme='dark'` 与 `data-hero-tone='light'` 的规则才把它设为 `display: block` 并引用 `var(--hero-image-tint)` / `var(--hero-image-blend)`；**底托 `.hero-type-wrap::before` 基础规则 `display:none`，也只有同一条 `dark × light-tone` 限定规则才显示**。**自检**：只写 `data-theme='dark'` 漏掉 `data-hero-tone='light'`、或底托在亮色也显示的写法必须判违规。

**验收点**
- [ ] 门禁：`npm test`（原 162 + 新用例全过）、`npm run build` 33 页、`npm run check` 0 errors；HC-1：`git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" -- 'src/components/Hero.astro'` 0 命中（新颜色只在 `tokens.css` 令牌里）；`tokens.test.ts` 原有的 Hero 两套对比度用例与「引用不存在的令牌」用例仍绿（原有用例不改）。
- [ ] 亮色主题（`data-theme=light`）首页 1280×800：`getComputedStyle(document.querySelector('.hero-tint')).display === 'none'`、`getComputedStyle(document.querySelector('.hero-type-wrap'), '::before').display === 'none'`（无压暗、无底托），首屏与修前像素级观感一致（无可见变化）。
- [ ] 暗色主题（`data-theme=dark`）首页 1280×800：`.hero-tint` `display:block`、`background` = `rgba(11, 18, 32, 0.6)`、`mix-blend-mode: multiply`；首屏是压暗后的蓝灰调（纯白最坏图相对亮度 0.164 / 实测截图灰度均值由修前 225.9 明显下降，约 125–140），与下方深色导航/卡片不割裂（设计师看截图确认）；底托 `::before` 在暗色 × 浅底图下为 `display:block`。
- [ ] 暗色首帧兜底：DevTools 阻断 `labixiaoxin2.webp`（或断网）刷新——暗色首页首屏兜底背景是深色渐变（`getComputedStyle(document.querySelector('.hero')).backgroundImage` 读到 `#1b2433 → #121a28` 系），亮色主题兜底仍是原浅色渐变。
- [ ] 文案可读：亮/暗两套、1280×800 与 375×812 下打字文案 + 光标正常循环（`prefers-reduced-motion` 静态停首句）；暗色下底托 `getBoundingClientRect()` 随文字宽度收缩（不是整条横幅）、换句时跟着变、文案压在最暗处仍清楚；亮色下无底托，文案仍靠原描边合同清晰可读。
- [ ] 375px 底托不溢出（`document.documentElement.scrollWidth <= innerWidth`），两行文案被兜住。
- [ ] 不做项核对：`git diff 5ff6064 -- src/consts.ts` 为空（`HERO_FOCUS` 仍 `50% 45%`、`HERO_TONE` 仍 `'light'`）；`Hero.astro` diff 无 `80svh`、无 `translate: 0 0.6em`；`fetchpriority="high"` / 预加载 link 未动。
- [ ] 改动面：源码 diff 只有 `src/components/SearchPanel.astro`、`src/styles/scoped-styles.test.ts`（新）、`src/components/Hero.astro`、`src/styles/tokens.css`、`src/styles/tokens.test.ts`（另加 docs 里本 issue / 测试文档）。

**S2 设计师口径结论（已定稿，不再待确认）**
- 暗色下 72px 浅色 `--hero-scrim` 带：设计师**接受、不改**（前提：tint 压在 scrim 之下——按上面 DOM 顺序 `img → hero-tint → hero-scrim → 文案/箭头` 即满足；若把 tint 放到 scrim 上面，nav 带对比立刻失效，验收时按层序核对）。
- tint 数值：`rgba(11, 18, 32, 0.60)`（可接受区间 0.56–0.64）× `multiply`；低于区间会把纯白压暗幅度拉向 0.35 阈值，高于区间画面发闷。
- 底托：68% `--hero-halo` / blur 4px / radius 999px / inset `-0.22em -0.55em`（≤640 `-0.18em -0.7em`）；**只在暗色 × 浅底图显示**，亮色主题不出现。
- 底托的 `backdrop-filter: blur(4px)` 面积小（贴文字），低端机成本可接受。
- 若以后想让暗色顶栏变成深色带，或把底托也加进亮色（Hero 构图 P2），要同时翻 `--hero-ink` / `--hero-scrim` 或另立合同——属另案，不在本 ISSUE。
