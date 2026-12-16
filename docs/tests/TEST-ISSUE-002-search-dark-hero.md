---
id: TEST-ISSUE-002
title: ISSUE-002 搜索结果样式失效 + 暗色首页首屏过亮 · 测试计划与报告
status: passed
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
各仓 commit: my-blog@281f96a（分支 fix/ISSUE-002-search-dark-hero）
来源引用:
  - docs/issues/ISSUE-002-search-dark-hero.md（含架构师 318546e「修复方向与验收点」）
---

# TEST-ISSUE-002 · ISSUE-002 测试计划

## 范围

ISSUE-002 的两条 P1：**S1** 搜索结果样式整块失效（`SearchPanel.astro` 动态节点拿不到作用域样式）；**S2** 暗色首页首屏整屏亮图。
判据 = `docs/issues/ISSUE-002-search-dark-hero.md`「修复方向与验收点」（架构师 318546e）+ 设计师在 PR #5 的暗色 Hero 视觉口径；不自行加码。
不纳入：负责人主仓 WIP 的 `HERO_FOCUS`（保持 `50% 45%`）、窄屏 `.hero` 高度 `88svh`、`.hero-type` `translate: 0 0.6em` 下移（架构师列为不做项）；其他非 S1/S2 的设计评估项。

## 修前基线（分支 fix/ISSUE-002-search-dark-hero @ 4f946e7，基于 master 5ff6064）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-002`，Node v24.23.0 / npm 11.13.0；`npm ci` 成功。
- 门禁：`npm test` **9 文件 / 162 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- **S1 线上复现**（生产 https://blog.zhgyx.dpdns.org/，搜 `tmux`，1 条结果；证据 `~/.config/alma/scratch/issue002-baseline/`）：
  - 结果项 `a` / `.t` / `.d` computed 全部 `display: inline; font-size: 16px; font-weight: 400; padding: 0px; color: rgb(3,105,161)`，背景透明（动态节点无 `data-astro-cid-*`，作用域样式全不命中）。
  - `li[aria-selected='true'] a` 背景 `rgba(0,0,0,0)`（选中态无高亮）；截图 `S1-search-results-dark-before.png`。
- **S2 线上复现**（暗色主题 1280×800 首页）：
  - `data-theme='dark'`、`data-hero-tone='light'`、无 `.hero-tint`、`--hero-image-tint` / `--hero-image-blend` 为空、img `filter: none`；首屏 800px 高为整屏 `/labixiaoxin2.webp` 亮图。
  - 截图首屏前 700px 灰度均值：**暗色 225.9**（亮色 226.0，几乎一样白）；截图 `S2-hero-dark-1280x800-before.png` / `S2-hero-light-1280x800-before.png`。

## 用例

前置说明：本项目无独立镜像/容器部署；页面项在本机分支 worktree 用 `npm run dev` 真 Chrome 实测并截图（亮/暗、1280×800 首屏、1280×900、375×812）；线上复核项前置为合入 master 后 Cloudflare Pages 自动部署完成。
**向 DevOps 的环境需求：0 条**；**向负责人预告的真人陪测项：0 条**（亮暗视觉观感看 PR 截图，由设计师确认）。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| S1-1 | 搜索结果项恢复卡片排版（S1） | 无 | `npm run dev` 1280×900 打开 `/` → 点 `#search-open` → 输入 `tmux`（命中 ≥1）：量 `#search-results a`、`.t`、`.d` 的 computed `display/padding/font-size/font-weight/color/border-radius/white-space/overflow/text-overflow`；确认标题与摘要分行、长摘要省略号生效；亮/暗与 375px 各看一眼 | `a`：`display:block`、`padding:10px 12px`、`border-radius:10px`、`color` = `--text`；`.t`：block、600、`0.96rem`；`.d`：block、`--text-soft`、`0.84rem`、`nowrap` + `hidden` + `ellipsis`；不再标题/摘要连成一段蓝字；亮/暗与窄屏样式均生效 | ✅ 通过（第 1 轮） |
| S1-2 | 悬停与键盘选中高亮 + 搜索交互（S1） | 无 | 搜一个 ≥2 条结果的词（如 `教程` / `部署`）：① 悬停某条 `a` 看背景；② `ArrowDown` / `ArrowUp` 移动，记录 `li[aria-selected='true']` 与对应 `a` 的 `background-color`、其余 `false` 无底色；③ `Enter` 跳转、`Tab` 焦点环、`Esc` / 点遮罩关闭、`#search-empty` 空态、清空输入 `.results:empty` 隐藏；亮/暗各截图 | hover 与选中项 `a` 背景为 `--brand-soft`（非透明）；↑/↓ 移动后仅当前选中项有底色、`aria-selected` 同步；Enter/Tab/Esc/空态/隐藏全部正常无回归 | ✅ 通过（第 1 轮） |
| S1-3 | 作用域样式回归守卫 `scoped-styles.test.ts`（S1） | 无 | ① `npm test` 看新增 `src/styles/scoped-styles.test.ts`：按架构师方案扫 `src/**/*.astro`（排除 vendor），动态-only 类名/标签在 `<style>` 中出现时必须在 `:global(...)` 内；含自检（旧写法 `.results a{}` / `.results .t{}` 判违规、新写法 `:global(...)` 通过、扫描文件数 >0 含 SearchPanel.astro）；② **反证**：临时把 4 条规则改回非 `:global` 写法跑 `npx vitest run src/styles/scoped-styles.test.ts` 必须红，改回绿（测完还原）；③ `git diff 5ff6064 -- src/components/SearchPanel.astro` 只有 `<style>` 选择器变化，`<script>` 0 行改动 | 守卫存在且对旧写法敏感、自检有效、不误伤既有组件；`SearchPanel.astro` 改法为以 `.results` 为锚点的 `:global(...)` 规则；JS 一行未改 | ✅ 通过（第 1 轮） |
| S2-1 | 暗色首页首屏压暗（S2） | 无 | 暗色 1280×800 打开 `/`：查 `.hero-tint` 存在、computed `display/background/mix-blend-mode/inset/pointer-events`；量首屏前 700px 截图灰度均值并与修前 225.9 对比；查 `data-theme`/`data-hero-tone` 未混；截图交设计师确认（按设计师 PR 口径核对数值） | 暗色下 `.hero-tint` `display:block`，background = `--hero-image-tint`、mix-blend-mode = `--hero-image-blend`；首屏明显压暗为蓝灰调（亮度远低于 225.9，按口径阈值），与暗色导航/卡片协调；未改 `HERO_TONE` / `HERO_IMAGE` / `HERO_FOCUS` / `--hero-ink` / `--hero-halo` / `--hero-scrim` 既有值 | ✅ 通过（第 1 轮） |
| S2-2 | 亮色主题无变化 + 对比度合同不退步（S2） | 无 | 亮色 1280×800 首页：`getComputedStyle(.hero-tint).display === 'none'`、首屏与修前截图对比无压暗/无可见变化（亮度 ≈226）；`npm test` 全过（原 Hero 两套对比度用例、`--hero-ink`/scrim 合同、引用不存在令牌扫描仍绿，原有用例未改） | 亮色 `.hero-tint` display none、观感与修前一致；原 162 用例 + 新增用例全过；`tokens.test.ts` 原有 Hero 用例原文未改 | ✅ 通过（第 1 轮） |
| S2-3 | `tokens.test.ts` 四类新断言与自检（S2） | 无 | 读/跑新增用例：① 暗色块有 `--hero-image-tint` / `--hero-image-blend`，blend 属压暗类（multiply/darken/color-burn），对纯白合成后相对亮度 ≤ 0.35（默认约 0.266），自检 α=0 时 1.0 必须不达标；② `--hero-ink` 对「`--hero-halo` 68% 叠底图」≥ 4.5:1，底图含亮/暗套最坏 + 暗色 tint 后极端（亮/暗照约 12.87 / 7.94），自检去掉底托最坏仅 1.18 必须不达标；③ 暗色块声明 `--hero-fallback`，色标逐个相对亮度 < 0.1，且暗色块位于 `data-hero-tone='light'` 块之后；④ Hero.astro 源扫描：有 `hero-tint` 节点、基础规则 `display:none`、暗色规则同时含 `data-theme='dark'` 与 `.hero-tint` 且设 `display:block` 并引用两个 tint 令牌（底托 68% 与 Hero.astro color-mix 值同源同步） | 四类断言均存在且绿、均带自检/防空头支票；读到的数值与 Hero.astro/tokens.css 实际值一致 | ✅ 通过（第 1 轮） |
| S2-4 | 暗色首帧兜底与亮色兜底（S2） | 无 | 用浏览器拦截/中止 `labixiaoxin2.webp` 请求后刷新：暗色首页 `getComputedStyle(document.querySelector('.hero')).backgroundImage` 读深色渐变（`#1b2433 → #121a28` 系，或设计师口径的深色色标）；亮色主题同样拦截仍为原浅色渐变；截图 | 暗色首屏图片不可用时显示深色渐变，不闪浅粉；亮色兜底不变 | ✅ 通过（第 1 轮） |
| S2-5 | 文案底托与打字机、375px 窄屏（S2） | 无 | 亮/暗 × 1280×800 与 375×812：量 `.hero-type-wrap::before` 底托（68% `--hero-halo`、blur 4px）与 `.hero-type` 位置；观察打字文案 + 光标循环、换句时底托宽度跟着文字变（不是整条横幅）；`prefers-reduced-motion: reduce` 静态停首句；375px 两行文案被兜住且 `scrollWidth <= innerWidth`；截图 | 底托随文字宽度收缩、换句跟着变；亮/暗两套文案可读（对比度合同见 S2-3）；打字/光标正常循环、reduced-motion 静态停首句；375px 无横向滚动、两行被兜住 | ✅ 通过（第 1 轮） |
| S2-6 | 不做项、HC-1 与改动面（S1 + S2） | 无 | ① `git diff 5ff6064 -- src/consts.ts` 为空（`HERO_FOCUS` 仍 `50% 45%`、`HERO_TONE` 仍 `'light'`）；② `Hero.astro` diff 无 `80svh`、无 `translate: 0 0.6em`，`fetchpriority="high"` / 预加载 link 未动；③ 按 HC-1 起手式扫改动文件无裸色值（Hero.astro 十六进制 / rgb( 0 命中，新颜色只在 tokens 令牌）；④ 改动面：源码 diff 只有 `SearchPanel.astro`、`scoped-styles.test.ts`（新）、`Hero.astro`、`tokens.css`、`tokens.test.ts`（外加 docs）；负责人主仓 WIP 未混入 | 上述不做项均未做、`consts.ts` 无改动；裸色值 0；改动面与架构师清单一致、无夹带 | ✅ 通过（第 1 轮） |
| S2-7 | 暗色首页层级/交互冒烟（S2 回归） | 无 | 暗色 1280×900 首页：打开搜索（遮罩 z-index 100 盖住 Hero 与桌宠）→ Esc 关闭；桌宠悬停右侧面板正常（z 90）；点 Hero 向下箭头能滚到 `#content`；375×812 亮/暗首页无横向滚动、Hero 不溢出 | 搜索遮罩/桌宠层级与交互无回归；向下箭头可用；窄屏亮/暗布局正常无横向滚动 | ✅ 通过（第 1 轮） |
| G1 | 三件门禁（S1 + S2） | 无 | 分支上跑 `npm test`、`npm run build`、`npm run check` | `npm test` 全过（原 162 + 新增守卫/断言，无失败）；`npm run build` 33 页通过；`npm run check` 0 errors（warning 逐条记） | ✅ 通过（第 1 轮） |
| G2 | 合入后线上复核（S1 + S2） | 环境:合入 master 后生产自动部署 | 合入并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：搜 `tmux` 结果样式与键盘选中高亮（S1-1/S1-2）、暗色首屏 `.hero-tint` 与亮度（S2-1）、亮色无压暗（S2-2）、暗色首页冒烟（S2-7），截图留证 | 线上与本地一致：搜索结果样式恢复、暗色首屏压暗；零 console error | 待合入后复核 |

## 结果 · 第 1 轮（分支 fix/ISSUE-002-search-dark-hero @ 281f96a，本机）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-002`（Node v24.23.0 / npm 11.13.0）；无登录项（身份：无）；视口 1280×900 / 1280×800 / 375×812，亮/暗两套。
- `npm ci`：成功
- `npm test`：**10 个文件 / 170 通过 / 0 失败**（原 162 + `scoped-styles.test.ts` 4 条 + `tokens.test.ts` 新增 4 条；原有用例未改）
- `npm run build`：**通过，33 页**
- `npm run check`：**退出 0，0 errors / 0 warnings / 8 hints**
- 改动面：`git diff --name-only 5ff6064..281f96a` = `SearchPanel.astro`、`scoped-styles.test.ts`（新）、`Hero.astro`、`tokens.css`、`tokens.test.ts` + docs 2 份（issue / 本测试文档）；`consts.ts` 无 diff；HC-1：`Hero.astro` 无裸色值；`Hero.astro` diff 无 `80svh` / `translate: 0 0.6em`，`fetchpriority="high"` 未动
- 证据：`~/.config/alma/scratch/issue002-evidence/`（截图 9 张 + `results.json`）

逐条结果：
- **S1-1 ✅** 搜 `tmux`（亮/暗 1280、亮 375 三组）：`#search-results a` `display:block; padding:10px 12px; border-radius:10px; color` = `--text`；`.t` block / 600 / 15.36px（0.96rem）；`.d` block / 13.44px（0.84rem）/ `--text-soft` / `nowrap` + `hidden` + `ellipsis`（长摘要 `clipped:true`）；标题与摘要分行（`a` 高 69px）；375px 同样生效。截图 `S1-results-{light,dark}-1280.png`、`S1-results-light-375.png`。
- **S1-2 ✅** 搜 `教程`（3 条）：hover 首条背景 `rgba(56,189,248,0.16)` = `--brand-soft`；`ArrowDown` 选中索引 0→1→2、`ArrowUp` 2→1，选中项 `a` 背景 `--brand-soft`、其余 `rgba(0,0,0,0)`，`aria-selected` 同步；`Tab` 聚焦到结果 `a`（焦点环 `solid 2px rgb(3,105,161)`）；`Enter` 跳转到结果文章（`/blog/tmux-guide/`）；无结果时 `#search-empty` 显示「没有匹配的文章。」且 `.results` display none；清空输入空态隐藏、`.results:empty` 隐藏；`Esc` 与点遮罩空白均可关闭遮罩。
- **S1-3 ✅** `src/styles/scoped-styles.test.ts` 4 条通过（通用扫描 + 3 条自检：旧写法 `.results a{}` / `.results .t{}` 判违规、`:global(...)` 通过、嵌套括号、SearchPanel 动态特征可见）。**反证实测**：把 `SearchPanel.astro` 4 条规则改回非 `:global` 写法 → `npx vitest run src/styles/scoped-styles.test.ts` **红**（命中 `.results a`、`.results .t`、`.results .d` 等作用域选择器失配），还原后 **绿 4/4**；`git diff 5ff6064..281f96a -- src/components/SearchPanel.astro` 仅 `<style>` 内选择器变化（+8/−5），`<script>` 0 行改动。
- **S2-1 ✅** 暗色 1280×800：`.hero-tint` `display:block`、`background: rgba(11, 18, 32, 0.6)`、`mix-blend-mode: multiply`、`pointer-events:none`；DOM 顺序 `hero-img → hero-tint → hero-scrim → hero-body → hero-down`；`data-hero-tone` 仍 `light`；img 无 filter；首屏前 700px 灰度均值 **132.9**（修前 225.9，落在验收参考 125–140）；截图 `S2-hero-dark-1280x800.png`。
- **S2-2 ✅** 亮色 1280×800：`.hero-tint` `display:none`、`::before`（底托）`display:none`；灰度均值 **225.3**（修前 226.0，无可见变化）；`npm test` 全过（原 Hero 两套对比度用例原文未改）。
- **S2-3 ✅** `tokens.test.ts` 新增 4 条均绿（共 46 通过）：① tint `multiply × rgba(11,18,32,0.60)`，纯白压暗后亮度 ≤0.35（自检 α=0 判不达标）；② 暗色×浅底图底托 68% 对比度 ≥4.5:1（自检去掉底托 1.18 不达标）；③ `--hero-fallback #1b2433→#121a28` 色标亮度 <0.1 且暗色块在浅底图块之后；④ 源扫描 tint 与底托只在 `data-theme='dark' × data-hero-tone='light'` 生效、基础 `display:none`。
- **S2-4 ✅** 拦截 `labixiaoxin2.webp`：暗色 `.hero` 兜底 `linear-gradient(160deg, rgb(27,36,51), rgb(18,26,40))`（#1b2433→#121a28），截图 `S2-fallback-dark.png`（灰度 69.7）；亮色兜底仍 `rgb(246,233,238)→rgb(233,239,248)` 原浅色渐变。
- **S2-5 ✅** 暗色底托 `::before` `display:block`、`background color(srgb 1 1 1 / 0.68)`、radius 999px、`backdrop-filter: blur(4px)`、inset `-3.52px -8.8px`（≈ `-0.22em -0.55em`）；打字文案从「把想清楚的事写」继续增长到整句（`changed:true`），`.hero-type-wrap` 宽从 235 → 771 随文字变宽（不是整条横幅）；`prefers-reduced-motion` 下 1.8s 内文案不变（`Welcome to Howard Blog...` 静态首句）；375px 暗/亮 `scrollWidth 375 == innerWidth 375`、暗色底托 inset `-2.88px -11.2px`（≈ `-0.18em -0.7em`）显示、亮色不显示；截图 `S2-hero-{dark,light}-375x812.png`。
- **S2-6 ✅** `consts.ts` 无 diff（`HERO_FOCUS`/`HERO_TONE` 未动）；无 `80svh` / `translate: 0 0.6em`；`fetchpriority="high"` 保留；Hero.astro 无裸色值；改动面与架构师清单一致、未夹带负责人 WIP。
- **S2-7 ✅** 暗色首页：桌宠 z 90、搜索遮罩 z 100；点 `.hero-down` 滚动到 `content`（scrollY 856）；搜索遮罩打开时页面顶部命中遮罩内、Esc 可关；桌宠悬停面板 opacity 1、gap 10px 正常。
- **G1 ✅** 三件门禁全过（见上）。
- **G2**：待合入 master 自动部署后线上复核。

**通过率：11 / 11（S1-1～S1-3、S2-1～S2-7、G1 全部通过；G2 为合入后线上复核项，待执行）。**

## 未覆盖 / 风险

- S2 视觉数值（压暗层 blend / alpha / 颜色、底托 68% 与 inset、暗色 fallback 色标）以设计师 PR #5 口径为准；架构师默认数值源自负责人 WIP 思路，设计师若换数值只换数值、不改验收底线。
- 首屏亮度用截图前 700px 灰度均值作相对指标（修前暗色 225.9），按口径阈值判定；最终观感由设计师看亮/暗截图确认。
- `--hero-scrim` 在暗色下仍沿用浅底图那套白色边带（架构师列为风险/本期默认不动），如设计师后续要求另提，不在本计划判据内。
- 反证类项（S1-3 旧写法跑红）需临时改动后还原，操作时注意 `git status` 最终干净。
- 线上复核在合入自动部署后执行，执行前先确认线上已是新构建。
- 备注：设计师在验收点里的「补充建议」（在 `scoped-styles.test.ts` 再逐条直接断言 SearchPanel 的 5 条结果规则整段在 `:global()` 内）未见单独断言；通用守卫已覆盖这 5 条规则（反证实测命中 `.results a/.t/.d` 等）。若要求单独断言，可请前端补一条，不阻塞本轮主验收。
- 备注：S1-2 的 `Enter` 跳转实测为 Tab 聚焦到结果 `a` 后回车跳转到对应文章；选中态高亮与 ↑/↓ 移动已逐项核对；未额外验证「不 Tab 直接在输入框回车」路径（脚本键盘处理既有行为）。
- 备注：S2 打字机只观察了文案增长与换句前后底托宽度变化（235 → 771），未做整段循环全自动断言；`prefers-reduced-motion` 已验静态停首句。
