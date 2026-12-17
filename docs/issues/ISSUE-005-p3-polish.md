---
id: ISSUE-005
title: 修复 P3 收口：.uptime 胶囊 / 友链触控目标 / 手机搜索 Esc / 768 头像卡 / 动效与圆角令牌 / skip link
status: open
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 设计师整站设计评估（PR #4 评论 7768031100）P3 段
---

# ISSUE-005 · 修复 P3 收口

设计师整站评估 P3 段（最后一批）。基线 `origin/master` `8596319`。

## 现象

- **P3-1 `.uptime` 撑满 868px 空胶囊**：`src/components/UptimeBar.astro:21-35` `.uptime` `display:flex; justify-content:center` 无宽度约束，桌面下是一条几乎撑满的空胶囊。建议 `fit-content` 或分格数据卡。
- **P3-2 `/friends/` 触控目标偏小**：`src/components/FriendInfoCode.astro:132-160` 一带 `.fmt-tab` 实测 54×26、`.fmt-copy` 52×31；页脚链接高 24（手机上偏小）。
- **P3-3 手机搜索面板仍显示 `Esc` 键**：`src/components/SearchPanel.astro:22` `<kbd>Esc</kbd>` 在窄屏 / 触屏没有隐藏入口。
- **P3-4 768 头像卡拉成 728px 偏空**：`src/components/widgets/ProfileCard.astro` 在 768 断点下卡宽 728px 显得空。
- **P3-5 组件里写死的时长与圆角**：组件里仍有 `0.15s` / `0.2s` 写值（未走 `--dur/--ease`）；圆角 8 / 10 / 12 / 14 / 16 写值未成令牌。建议补 `--dur-fast`、`--radius-*` 令牌。
- **P3-6 全站无 skip link**：键盘用户进页面须跳过导航才能到正文。

## 不做

- `.pet-current` 的 `aria-live`（ISSUE-003 已做）；REQ-001 的「加载中 / 失败兜底」原型项（已决定不做）；换 Hero 图（内容决定）。

## 复现

- P3-1：1280 首页 → 看侧栏 `.uptime` 胶囊宽度（~868px）。
- P3-2：`/friends/` 手机视口 → 量 `.fmt-tab` / `.fmt-copy` / 页脚链接。
- P3-3：375 打开搜索面板 → 看 `Esc`。
- P3-4：768 视口 → 看头像卡。
- P3-5：`git grep -nE "0\.15s|0\.2s|border-radius:\s*(8|10|12|14|16)px" -- 'src/**/*.astro' 'src/**/*.css'`
- P3-6：Tab 从地址栏进入页面 → 应出现「跳到正文」。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：P3-1 胶囊按内容收紧或分格；P3-2 触控目标达到最小尺寸（设计师定数）；P3-3 窄屏 / 触屏不显示 Esc；P3-4 768 头像卡不再拉空；P3-5 时长 / 圆角走令牌且守卫能拦旧写法；P3-6 有 skip link 且键盘可达、聚焦可见。
- 实际：见上。

## 修复方向与验收点

> 架构师落笔（2026-12-17）。行号以 `5a3aabe`（= master `8596319` + 本 issue 文档）为准。
> **设计师口径**（触控目标最小尺寸、`.uptime` 形态 fit-content vs 分格卡、768 头像卡做法、手机搜索 Esc 隐藏方式）在 PR #8 评论定；本页先给**可落地默认值**。设计师口径不同时换数值/方案，**验收底线不变**：P3-1 胶囊按内容收紧不再撑满空条；P3-2 移动端触控目标达最小尺寸（默认 40×40，沿用 ISSUE-001 A7 口径）；P3-3 窄屏/触屏不显示 Esc；P3-4 768 头像卡不再拉成 728px 空宽；P3-5 时长/圆角走令牌且守卫能拦旧写法；P3-6 skip link 键盘可达、聚焦可见。
> 不纳入本 ISSUE：`.pet-current` 的 `aria-live`（ISSUE-003 已做）；REQ-001 的加载中/失败兜底；换 Hero 图；圆角 2/4/5/6/7px 与 `999px`/`50%` 不在本批令牌化（`8/10/12/14/16` 才是本次口径；`12`/`16` 已有 `--radius` / `--radius-card`）。

### 总约束（六题都适用）

- 单仓 `my-blog`，分支 `fix/ISSUE-005-p3-polish`，worktree `E:/github/my-blog-wt/ISSUE-005`；不 push `master`，别动主仓 `E:/github/my-blog`。
- 预计改动面：`src/components/UptimeBar.astro`（P3-1）、`src/components/FriendInfoCode.astro` + `src/styles/layout.css`（P3-2 页脚链接）、`src/components/SearchPanel.astro`（P3-3）、`src/styles/layout.css`（P3-4 头像卡，与 P3-2 同文件）、`src/styles/tokens.css` + 各组件/样式里 0.15s/0.2s/8/10/14px 的替换文件（P3-5，见下）、`src/layouts/BaseLayout.astro` + `src/styles/base.css` 或 `layout.css`（P3-6）；新测试 `src/styles/tokens-usage.test.ts`。不改 `src/consts.ts`、`astro.config.mjs`、不动依赖/路由。
- 门禁：`npm test`、`npm run build`（33 页）、`npm run check`（0 errors）全过；HC-1：新样式只用现有/新增令牌，不写裸色值；新守卫带自检（旧写法样本必须红）。
- 分工：前端工程师编码 + 配套测试；设计师看 `.uptime` / 头像卡 / 友链触控 / 搜索面板 / skip link 截图定观感；测试工程师按 `docs/tests/` 计划验证。

---

### P3-1 · `.uptime` 撑满 868px 空胶囊

**现状**：`src/components/UptimeBar.astro:21-31` `.uptime` 是 `<p>` 块级 flex，无宽度约束 → 在首页 `.page-main` 列（~868px）里整条撑满，胶囊大半是空的。

**修复方向（默认：`fit-content` 居中胶囊；设计师若选「分格数据卡」按其口径另做）**
- `UptimeBar.astro` `<style>` 的 `.uptime`：
  ```css
  .uptime {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;          /* 窄屏内容放不下时换行，不溢出 */
    gap: 6px;
    width: fit-content;
    max-width: 100%;
    margin: 0 auto 24px;      /* 胶囊按内容宽居中，上下留白与修前一致 */
    padding: 10px 16px;
    border-radius: 999px;
    color: var(--text-soft);
    font-size: 0.88rem;
  }
  ```
- 不动 DOM/脚本/`tabular-nums`/数字更新逻辑/`.dot`；不改 `--pet-safe` 等别处样式。
- 若设计师选「分格数据卡」：按设计师给出的 DOM 与样式口径替换本条，验收仍看「不再有整条空胶囊、内容宽贴合、375 不溢出、数字每秒更新正常」。

**验收点**
- [ ] 1280×900 首页亮/暗：`.uptime` `getBoundingClientRect().width` 按内容收紧（≤ 340px；修前 ~868px），不再有整条空白胶囊；左右居中（`left` 与右侧剩余空间差 ≤2px，或按设计师口径）；上下间距不变（下边距 24px）。
- [ ] 375×812 首页：`.uptime` 宽 ≤ 容器宽（343px）、无横向溢出（`scrollWidth <= innerWidth`）、数字仍每秒更新（秒位变化）；`flex-wrap` 生效不裁切。
- [ ] `.dot` / 文字颜色 `--text-soft` / 数字 `--link` / `tabular-nums` 与修前一致；亮/暗观感由设计师确认。

---

### P3-2 · `/friends/` 触控目标偏小 + 页脚链接偏矮

**现状**：`FriendInfoCode.astro:131-174` `.fmt-tab` 实测 54×26、`.fmt-copy` 52×31（≤640 时 padding/font 还被压小）；`layout.css:356-359` 页脚 `.footer-links a, .footer-social a` 是纯 inline 文字，高度 ~24px。沿用 ISSUE-001 A7 的项目口径：**≤640px 可点目标命中区最小 40×40 CSS px**（设计师若给更高口径如 44，取大值）。

**修复方向**
- `FriendInfoCode.astro` `@media (max-width: 640px)` 内（现有 200-208 行块）：
  ```css
  .fmt-tabs { gap: 8px; }                 /* 相邻命中区不挤在一起 */
  .fmt-tab,
  .fmt-copy {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    min-width: 40px;
  }
  ```
  `.fmt-tab` 保持现有 `padding: 5px 9px; font-size: 0.76rem`（或设计师口径），`.fmt-copy` 的 `margin-left: auto` 保留；桌面 >640 不改。
- `layout.css` `@media (max-width: 640px)` 内加：
  ```css
  .footer-links a,
  .footer-social a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    min-width: 40px;
  }
  ```
  页脚容器 `.footer-links/.footer-social` 的 `gap: 16px` 保留（水平命中区不重叠）；竖排 footer 高度自然增加可接受。
- 不改其余 tab / 复制逻辑 / 文案。

**验收点**
- [ ] 375×812 `/friends/`：`.fmt-tab`、`.fmt-copy` 全部 `rect.width ≥ 40 && rect.height ≥ 40`；三个格式 tab 可依次点切换、`复制` 可点（复制逻辑不回归）；按钮文字不换行/不溢出容器；亮/暗观感正常（设计师确认）。
- [ ] 375×812 任意页页脚：`.footer-links a, .footer-social a` 每个 `rect.height ≥ 40 && rect.width ≥ 40`；链接仍可点、不重叠（相邻中心距 ≥40）；页脚文字对齐/换行不破版。
- [ ] 桌面 1280×900：`.fmt-tab/.fmt-copy` 尺寸与修前一致（54×26 / 52×31 级，鼠标无回归）；页脚链接外观与修前一致（≤640 才加高）。

---

### P3-3 · 手机搜索面板仍显示 `Esc`

**现状**：`SearchPanel.astro:22` `<kbd>Esc</kbd>` 在窄屏/触屏没有键盘可关，占位还容易误导。

**修复方向（默认：窄屏 + 无 hover 触屏隐藏 kbd，保留 Esc 键盘关闭能力）**
- `SearchPanel.astro` `<style>` 末尾加：
  ```css
  @media (max-width: 640px), (hover: none) and (pointer: coarse) {
    kbd { display: none; }
  }
  ```
  （`kbd` 是 scoped 的，只命中搜索面板这颗 `Esc`，不影响他处；`Esc` 的 `document.keydown` 关闭逻辑不动；桌面键盘用户仍看到提示。）
- 设计师若定「换成关闭按钮」：按新口径另加按钮（可点关闭，焦点管理按现有 `close()`），本次默认先隐藏。

**验收点**
- [ ] 375×812（亮/暗）打开搜索面板：`kbd` computed `display === 'none'`（不可见、不占位），输入框宽度不被挤压；桌面 1280×900 仍显示 `Esc` 键样式；768 触屏（`hover:none`）同样隐藏。
- [ ] 桌面按 `Esc` 仍关闭面板；手机点遮罩仍关闭；搜索/键盘上下/Enter/Tab 焦点陷阱无回归（沿用 ISSUE-002 已验收项）。

---

### P3-4 · 768 头像卡拉成 728px 偏空

**现状**：`layout.css:372-394` `@media (max-width: 960px)` 把 `.sidebar` 设成 `display: contents`，`.sidebar > .widget-profile` 成为单列网格的整宽项（768 下 728px），内容只是居中头像+名字，显得空。

**修复方向（默认：限宽 420px 居中；设计师口径若「改横排」按其 DOM/样式另做）**
- `layout.css` 的 `@media (max-width: 960px)` 块内，`.sidebar > .widget-profile` 加：
  ```css
  .sidebar > .widget-profile {
    order: -1;
    width: 100%;
    max-width: 420px;
    margin-inline: auto;
  }
  ```
- 其它侧栏卡片仍整宽（不改 `display: contents`/`order` 逻辑）；≤640 手机卡片宽 343 < 420 自然不变；≥961 桌面侧栏 260px 不变。

**验收点**
- [ ] 768×1024 任意侧栏页（`/`、`/blog/`）：`.widget-profile` `rect.width ≤ 420px` 且水平居中（左右边距相等 ±2px）；不再拉成 ~728px 空卡；头像/名字/社交图标排版正常（设计师看截图）。
- [ ] 375×812：`.widget-profile` 宽度与修前一致（约 343px），无横向溢出。
- [ ] 1280×900：侧栏 `.widget-profile` 仍 ~260px 列宽，与修前一致；其它 sidebar widget 宽度/顺序不变。

---

### P3-5 · 写死时长/圆角 → `--dur-fast` / `--radius-*` 令牌 + 守卫

**现状（已 grep）**
- 时长：`0.15s` 出现在 `ContactCard.astro:143,164`、`FriendInfoCode.astro:146-147,167`、`pages/blog/[...slug].astro:197,238,277`、`pages/categories/index.astro:37`、`pages/series/index.astro:43`、`styles/base.css:202`、`styles/layout.css:321`；`0.2s` 出现在 `FloatingActions.astro:68`、`FriendApply.astro:101`、`Toc.astro:133`、`styles/base.css:18`（均写死 `ease`，未走 `--dur/--ease`）。
- 圆角：`border-radius` 写死 `8px` / `10px` / `12px` / `14px` 共 21 处、分布在 14 个文件（`ContactCard`、`FriendApply`、`FriendInfoCode`、`FriendLinks`、`SearchPanel`、`Toc`、`widgets/*`、`archive.astro`、`base.css`、`layout.css`）；`12` / `16` 已有令牌 `--radius` / `--radius-card`，`8/10/14` 无令牌。

**修复方向**
1. `src/styles/tokens.css` `:root` 的 `--radius` / `--dur` 附近新增（只加亮色 `:root` 即可，两套主题共用几何/时长）：
   ```css
   --dur-fast: 150ms;     /* 短交互反馈（hover / 边框色等），替代写死的 0.15s */
   --radius-sm: 8px;      /* 圆角阶梯：sm 8 / 默认 --radius 12 / md 10 / lg 14 / card 16 */
   --radius-md: 10px;
   --radius-lg: 14px;
   ```
   （`--dur: 220ms`、`--radius: 12px`、`--radius-card: 16px`、`--ease` 原值保留。）
2. 替换规则（`src/**/*.css` 与 `src/**/*.astro`，排除 `src/vendor/`、`tokens.css` 定义处）：
   - `0.15s ease` → `var(--dur-fast) var(--ease)`（多属性 transition 每个属性各自写 `var(--dur-fast) var(--ease)`）。
   - `0.2s ease` → `var(--dur) var(--ease)`（220ms；与 200ms 差 20ms，可接受；若设计师口径要求严格 200ms 再加 `--dur-base` 或按其数值）。
   - 圆角：`8px` → `var(--radius-sm)`；`10px` → `var(--radius-md)`；`12px` → `var(--radius)`；`14px` → `var(--radius-lg)`；复合值如 `border-radius: 0 8px 8px 0` → `0 var(--radius-sm) var(--radius-sm) 0`。
   - 不在本批：`2/4/5/6/7px`、`999px`、`50%`；`0.12s`/`0.32s`（`base.css:202` 的 `transform 0.12s ease` 与 `Toc.astro:133` 的 `transform 0.32s cubic-bezier(...)` 不强制，但同一条 transition 里被替换的 `0.15s`/`0.2s` 按上面改；`cubic-bezier(0.22, 1, 0.36, 1)` 与 `--ease` 同值时顺手换 `var(--ease)` 也可）。
   - 不改动画 `animation-delay` 的 `ms` 写值（motion.css 的 80/160/…ms 与 archive 的 40ms 属序列编排，不在时长令牌范围）。
3. **守卫（新 `src/styles/tokens-usage.test.ts`，带自检）**：
   - 读 `tokens.css` `:root` 块，断言 `--dur-fast`（值 150ms）、`--radius-sm: 8px`、`--radius-md: 10px`、`--radius-lg: 14px` 存在；
   - 扫 `src/**/*.css` + `src/**/*.astro`（排除 `src/vendor/`、`src/styles/tokens.css`），**去注释后**：
     - 不得出现 `\b0\.15s\b` / `\b0\.2s\b`（时长必须走令牌）；
     - 不得出现 `border-radius\s*:\s*[^;]*\b(8|10|12|14)px`（圆角必须走令牌；`999px`/`50%` 等不限）；
   - 自检：旧片段 `.x { transition: color 0.15s ease; border-radius: 10px; }` 喂给检测函数必须判违规；新写法 `var(--dur-fast) var(--ease)` / `var(--radius-md)` 必须通过；断言扫描到的文件数 > 0。
   - 同时确认 `var(--radius-sm/md/lg)` 与 `var(--dur-fast)` 在仓库里至少各有 1 处引用（防死令牌）。

**验收点**
- [ ] `npm test`：`tokens-usage.test.ts` 绿 + 自检在；临时把任一文件改回 `0.15s` 或 `border-radius: 8px` 跑该测试必须红（测完还原）；`tokens.test.ts` 原有「引用不存在的令牌」等用例仍绿。
- [ ] `git grep -nE "0\.15s|0\.2s" -- 'src/**/*.css' 'src/**/*.astro' ':!src/styles/tokens.css' ':!src/vendor/**'` 0 命中；`git grep -nE "border-radius:\s*[^;]*\b(8|10|12|14)px" -- 'src/**/*.css' 'src/**/*.astro' ':!src/styles/tokens.css' ':!src/vendor/**'` 0 命中。
- [ ] 新令牌在 `tokens.css` 有定义、在源码里有引用；换令牌后组件 hover/过渡/圆角视觉与修前一致（差值仅 0.2s→220ms 的 20ms 级；亮/暗截图无回归；设计师确认）。
- [ ] 原有功能/交互（卡片 hover、按钮、搜索、桌宠面板、评论样式、页脚等）无回归；`npm run build` 33 页、`npm run check` 0 errors。

---

### P3-6 · 全站无 skip link

**现状**：`src/layouts/BaseLayout.astro:76-78` `<body>` 后直接是 `<Header>`，键盘用户每页要先 Tab 过顶栏品牌 + 导航 + 搜索等才能到正文。正文目标已存在：`<div class="page" id="content">`（`BaseLayout.astro:83`，Hero 向下箭头也锚它）。

**修复方向（默认：在 `<body>` 第一个子元素加跳过链接，样式进 `base.css`）**
1. `BaseLayout.astro`：`<body>` 内第一行插
   ```html
   <a class="skip-link" href="#content">跳到正文</a>
   ```
   （在 `<Header>` 之前；不改 `#content` id / `<main>` 结构 / 现有的锚点 `scroll-padding-top: 76px`。）
2. `src/styles/base.css`（或 layout.css 工具区）加：
   ```css
   /* 键盘 skip link：默认移出视口，Tab 聚焦时出现在左上角（走全局 :focus-visible 焦点环） */
   .skip-link {
     position: fixed;
     left: 8px;
     top: 8px;
     z-index: 200;             /* 高于页头 20 / 搜索 100，聚焦时不被遮 */
     padding: 10px 16px;
     border-radius: var(--radius-sm);   /* 用 P3-5 新令牌 */
     background: var(--card);
     color: var(--text);
     border: 1px solid var(--brand);
     box-shadow: var(--shadow-lift);
     font-size: 0.9rem;
     font-weight: 600;
     text-decoration: none;
     transform: translateY(-200%);
     transition: transform var(--dur-fast) var(--ease);
   }
   .skip-link:focus-visible {
     transform: translateY(0);
   }
   @media (prefers-reduced-motion: reduce) {
     .skip-link { transition: none; }
   }
   ```
   - 未聚焦时 `translateY(-200%)` 移出视口（不占布局、不可见、不拦点击）；Tab 聚焦时滑入左上角并带全局 `:focus-visible` 2px `--link` 轮廓；`--text` 对 `--card` ≥4.5（亮 15.8 / 暗 14.12）。
   - 不把 `#content` 改成 `tabindex=-1`（保持原生锚点行为；激活后浏览器把顺序焦点起点移到目标处）。
   - 滚动动画沿用 `html { scroll-behavior: smooth }`；reduced-motion 下已有 motion 规则处理或不影响功能。

**验收点**
- [ ] 键盘：从地址栏按第一次 `Tab`，焦点落在 `.skip-link`，`getBoundingClientRect()` 在视口内（`top ≥ 0 && left ≥ 0 && bottom ≤ innerHeight && right ≤ innerWidth`），可见焦点环（2px `--link`）；未聚焦时 rect 在视口外（`bottom <= 0`）且不占布局、不引发 CLS。
- [ ] 按 `Enter` 激活：`location.hash === '#content'`，页面滚到正文（`#content` 顶部进入视口，含 76px scroll-padding 偏移）；再按 `Tab` 焦点落在 `#content` 内的第一个可聚焦元素（文章链接/侧栏链接等），不再回到顶栏导航。
- [ ] 首页（带 Hero，`layout` 有/无 hero 两种）、文章页、`/friends/`、`/404`：`.skip-link` 均存在且是 `<body>` 首个子元素、指向 `#content`、目标元素存在；375×812 同样可聚焦、不溢出。
- [ ] 视觉：`--card` 底、`--brand` 边、`--text` 字、`--shadow-lift`，亮/暗主题对比正常（设计师确认）；未聚焦时不遮挡页面内容/不出现横条；`z-index: 200` 高于顶栏 20。
- [ ] 源码守卫（可并入 `tokens-usage.test.ts` 源扫描或 `tokens.test.ts`）：`BaseLayout.astro` 中 `skip-link` 锚点出现在 `<Header` 之前且 `href="#content"`，`base.css` 有 `.skip-link` 与 `:focus-visible` 规则；旧写法样本（无 skip-link）判违规。

---

### 合入前统一验收（测试工程师按此复核）
- [ ] 门禁：`npm test`（原 190 + 新 `tokens-usage.test.ts` 等，全过）、`npm run build`（33 页）、`npm run check`（0 errors）；HC-1：改动文件无裸色值（新样式全走令牌）。
- [ ] 改动面：P3-1～P3-6 列出的组件/样式文件 + 新测试（+ `docs/`）；`consts.ts`、`astro.config.mjs` 未改；依赖未动。
- [ ] P3-1～P3-6 勾选项逐条截图过（1280×900 / 768×1024 / 375×812，亮/暗）；设计师确认 `.uptime`、头像卡、友链触控、搜索面板、skip link 观感。
- [ ] 回归：既有 Hero/桌宠/搜索/评论/表格（ISSUE-002/003/004）行为不变；`npm test` 原有用例不改。
- [ ] 设计师口径若在实现中调整，回写本页并同步测试计划。
