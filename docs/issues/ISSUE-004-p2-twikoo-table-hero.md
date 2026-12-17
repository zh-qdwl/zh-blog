---
id: ISSUE-004
title: 修复 P2：Twikoo 评论区样式、移动端文章表格挤压、Hero 文案构图
status: verified
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 设计师整站设计评估（PR #4 评论 7768031100）
---

# ISSUE-004 · 修复 P2：Twikoo 评论区样式、移动端文章表格挤压、Hero 文案构图

设计师清单第三条（P2 批）。基线 `origin/master` `a5553d1`。

## 现象

### T1 · Twikoo 评论区补丁感（整站评估 P2）

- 输入框 12px 圆角，但前置标签仍是 element-ui 默认灰底、`border-radius: 4px 0 0 4px`，与圆角不搭。
- 「预览」是 3px 小方块圆角，与「发送」的 `999px` 胶囊同排（`src/styles/comments.css:224-228` `.tk-send` 999px）。
- 评论页脚（时间 / UA / 归属地）`#999` 对白底仅 **2.85:1**（暗色 6.57 过）——`comments.css:256-260` 的 `.tk-time, .tk-extras` 注释也点到这里（Twikoo 自身有 `color: #999999` 的规则靠 `!important` 盖）。

### T2 · 手机端文章表格挤成 2–4 字/行（整站评估 P2）

- `/blog/pocket-tools/` 的 3 列表格每列约 90px，「OCR 图片转文字」被折成「OCR 图/片转文/字」。
- `src/styles/base.css:348-352` 的 `.prose table { width: 100%; border-collapse: collapse }` 在窄屏直接吃满容器；`base.css:353-364` 的 th/td padding 8×12 也没让路。
- 建议：markdown 表格包横向滚动容器，或窄屏转卡片（由设计师定口径）。

### T3 · Hero 文案正好压在人物脸上（整站评估 P2）

- 1280 与 375 下首页文案都居中压在蜡笔小新与爸爸脸上，靠白描边保住可读，但画面主次打架。
- `src/components/Hero.astro:103` `.hero-body` 在 hero 里居中定位；设计师建议把 `hero-body` 下移到画面下三分之一，或换图选中心有负空间的图（换图属内容决定，另说）。

## 复现

- T1：线上 `https://blog.zhgyx.dpdns.org/` 打开有评论的文章（或 `/guestbook/` 留言页）看 Twikoo 表单与评论卡片样式；看 `src/styles/comments.css`。
- T2：375px 打开 `/blog/pocket-tools/` 看表格列宽与折行。
- T3：1280 / 375 打开首页看 Hero 文案与人物位置。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：T1 评论区表单控件圆角 / 按钮 / 页脚文字与本站令牌统一（页脚文字对白底 ≥4.5:1）；T2 窄屏表格不再挤成 2–4 字/行且有明确口径（横向滚动或转卡片）；T3 Hero 文案不压人物面部、主次分明；各自补回归断言（能拦旧写法变红）。
- 实际：见上。

## 修复方向与验收点

> 架构师落笔（2026-12-17）。行号以基线 `742789c`（= master `a5553d1` + 本 issue 文档）为准。
> **设计师口径已定稿**（PR #7 评论 7792668753）：T1 / T2 / T3 全部采纳本页默认方案，数值不换。补充口径：T2 容器加 `overscroll-behavior-x: contain; max-width: 100%;`（仅 `≤640` 用 `min-width: 520px`，不转卡片）；T1 对比度参考 `--text-soft` 对 `--bg-soft` 亮 5.12 / 暗 6.49、`--text` 对 `--bg-soft` 亮 14.85 / 暗 13.81；T3 线上注入同值实测 1280×800 `.hero-body` 596–688（顶 74.4%、距箭头 48px）、375×812 513–617（顶 71.8%、距箭头 34px）、1280×900 顶约 75.8%。验收底线不变（T1 圆角一致 + 按钮统一胶囊 + 页脚文字 ≥4.5:1；T2 窄屏表格不再挤成 2–4 字/行且页面不横向溢出；T3 文案不压人物面部、不压向下箭头、对比度合同不退步）。换 Hero 图属内容决定，不在本 ISSUE。
> 不纳入本 ISSUE：T3 换底图 / `HERO_FOCUS` 调整（内容决定另议）；T1 不动 Twikoo 版本号（`TWIKOO_VERSION=1.7.19`）、不改后端；其它 P3 项。

### 总约束（三题都适用）

- 单仓 `my-blog`，分支 `fix/ISSUE-004-p2-twikoo-table-hero`，worktree `E:/github/my-blog-wt/ISSUE-004`；不 push `master`，别动主仓 `E:/github/my-blog`。
- 预计改动面：`src/styles/comments.css`（T1）、`src/styles/base.css` + `astro.config.mjs` + 新增 `src/lib/table-wrap.ts`（T2，rehype 插件）、`src/components/Hero.astro`（T3）；配套测试：新增 `src/styles/comments-css.test.ts`（T1 守卫）、新增 `src/lib/table-wrap.test.ts`（T2）；不改 `src/consts.ts`、不动 `tokens.css` 既有值（T1/T2/T3 都不需要新令牌）、不加依赖。
- 门禁：`npm test`、`npm run build`（33 页）、`npm run check`（0 errors）全过；HC-1：新规则只用现有令牌 / `color-mix(var(...))`，组件与 CSS 不写裸色值；新测试带自检（旧写法样本必须红）。
- 分工：前端工程师编码 + 配套测试；设计师看 T1 亮/暗截图、T2 375px 表格、T3 1280/375 首页文案构图；测试工程师按本页排测试计划与验证。

---

### T1 · Twikoo 评论区补丁感（表单圆角不搭 / 预览按钮另一种形状 / 页脚对比度）

**根因（已复核）**
- `src/styles/comments.css:199-205` 给 `.twikoo .el-input__inner` 统一 `border-radius: var(--radius) !important`（12px），但 Twikoo 嵌的 element-ui 前置标签 `.el-input-group__prepend`（昵称/邮箱/网址）仍是默认灰底 `#F5F7FA` + `border-radius: 4px 0 0 4px`，与 12px 圆角对不上。
- 「预览」按钮 `.tk-preview` 是 element-ui 默认小方块（圆角 ~3–4px、灰底），与同排 `.tk-send`（`comments.css:224-232`，999px 胶囊）两种形状。
- 页脚 `.tk-footer`（Powered by Twikoo）Twikoo 自带 `color: #999999`，对白底 2.85:1（<4.5）；`comments.css:256-262` 只覆盖了 `.tk-time, .tk-extras`，没有 `.tk-footer`。
- 注意 `comments.css` 顶部 posture（`:164-186` 注释）：Twikoo 段**每条声明都必须带 `!important`**、每条选择器钉在 `.twikoo` 之下——新规则必须遵守。

**修复方向（都加在 `comments.css` 的 `/* ===== Twikoo =====` 段，全部 `!important`、锚定 `.twikoo`）**
1. **前置标签与输入框圆角匹配**：
   ```css
   .twikoo .el-input-group__prepend {
     background: var(--bg-soft) !important;
     border-color: var(--border) !important;
     color: var(--text-soft) !important;
     border-radius: var(--radius) 0 0 var(--radius) !important;
   }
   .twikoo .el-input-group__prepend + .el-input__inner {
     border-radius: 0 var(--radius) var(--radius) 0 !important;
   }
   ```
   - 左端 12px、右端 12px 拼成整颗圆角输入组；标签底 `--bg-soft`、边 `--border`、字 `--text-soft`（`--text-soft` 对 `--bg-soft` 在 tokens.test 的 pairs 里，亮暗都 ≥4.5）。相邻兄弟选择器权重 (0,3,0) 高于 `:199-205` 的 (0,2,0)，能盖过通用圆角。
2. **预览按钮统一胶囊 + 令牌**：
   ```css
   .twikoo .tk-preview {
     background: var(--bg-soft) !important;
     border-color: var(--border) !important;
     color: var(--text) !important;
     border-radius: 999px !important;
   }
   .twikoo .tk-preview:hover {
     border-color: var(--brand) !important;
   }
   ```
   - `--text` 对 `--bg-soft` 在 tokens.test pairs 内（≥4.5）；`.tk-send` 的 999px / `--brand` 底 / `--brand-ink` 字不动（`comments.css:224-239`）。
3. **页脚文字走 --text-soft**：
   ```css
   .twikoo .tk-footer {
     color: var(--text-soft) !important;
   }
   ```
   - `--text-soft` 对 `--bg`/`--card` 亮 5.45:1 / 暗 6.64:1（tokens.test 已守）；页脚里的链接仍由已有的 `.twikoo a { color: var(--link) !important }` 覆盖为 `--link`（亮 5.93 / 暗 8.13）。`.tk-time, .tk-extras` 已有规则（`:258-261`）不动。
4. 不改 Twikoo 版本号、不改表单结构/间距/字号（只补圆角、按钮外观、页脚颜色）；新规则处照现有风格写注释（说明类名来自 1.7.19 产物、为何 `!important`）。

**守卫 / 回归断言（新增 `src/styles/comments-css.test.ts`，带自检）**
- **posture 守卫**：读 `src/styles/comments.css`，取 `/* ===== Twikoo` 到文件尾、去注释；解析每个 `选择器 { 声明; }` 块，断言每条声明都含 `!important`、每条选择器都以 `.twikoo` 开头。**自检**：把不带 `!important` 的旧式声明样本 `.twikoo .x { color: var(--text); }` 喂给同一解析函数必须判违规；把选择器 `.elsewhere .x { ... !important }` 也必须判违规。
- **新规则存在性断言**：Twikoo 段（去注释后）含 `.twikoo .el-input-group__prepend` 且其块有 `border-radius: var(--radius) 0 0 var(--radius)`、`.twikoo .el-input-group__prepend + .el-input__inner` 的右圆角、`.twikoo .tk-preview` 含 `border-radius: 999px` 与 `var(--bg-soft)`、`.twikoo .tk-footer` 含 `color: var(--text-soft)`。
- **无裸色值**：Twikoo 段去注释后不得出现 `#hex` / `rgb(`；不得出现旧 `#999999`（自检：构造含 `#999999` 的样本必须被判违规）。

**验收点**
- [ ] `npm test`：`comments-css.test.ts` 全绿 + 自检在；临时删掉任一新规则的 `!important` 跑该测试必须红（测完还原）。
- [ ] 本机 `npm run dev` 打开有评论的文章页 / `/guestbook/`（Twikoo 正常加载）：`.el-input-group__prepend` computed `border-radius` = `12px 0px 0px 12px`、背景 = `--bg-soft`（亮 `rgb(246,248,251)` / 暗 `rgb(19,28,46)`）、文字 = `--text-soft`；相邻 `.el-input__inner` `border-radius` = `0px 12px 12px 0px`（两端拼成整圆角）；375px 宽表单不溢出。
- [ ] `.tk-preview` computed `border-radius` = `999px`、背景 `--bg-soft`、文字 `--text`、边框 `--border`（hover 变 `--brand`）；与同排 `.tk-send` 形状一致；`.tk-send.is-disabled` 仍走旧规则。
- [ ] `.tk-footer` computed 颜色亮 `rgb(91,107,127)`（#5b6b7f）/ 暗 `rgb(147,161,181)`（#93a1b5）；对页面底/卡片底对比度亮 ≥4.5（5.45）、暗 ≥4.5（6.64）；页脚里的链接是 `--link`。亮/暗截图交设计师确认。
- [ ] `git grep -n "#999\|#F5F7FA\|#DCDFE6" -- src/styles/comments.css` 只应出现在注释里（去注释后 0 命中）。

---

### T2 · 手机端文章表格挤成 2–4 字/行

**根因（已复核）**：`src/styles/base.css:348-364` 的 `.prose table { width:100%; border-collapse: collapse }` 在 375px 下宽度 = 正文容器 ~311px，3 列表格每列 ~95px、减 `th/td padding: 8px 12px` 后内容只剩 ~70px → 中文 2–4 字/行（如 `/blog/pocket-tools/` 的 `OCR 图片转文字`）。表格本身无横向滚动承载。

**修复方向（默认：构建期给表格外包横向滚动容器；设计师若定「窄屏转卡片」见备注）**
1. **新增 rehype 插件 `src/lib/table-wrap.ts`**（Astro 配置由 Vite 加载，`astro.config.mjs` 已经 import 过 `./src/lib/lastmods`，同法）：
   - 导出纯函数 `wrapTables(tree: HastNode): void`（就地遍历 hast 树）与插件入口 `export function rehypeTableWrap() { return (tree) => wrapTables(tree); }`。
   - 遇到 `element` 节点 `tagName === 'table'`：替换为
     ```html
     <div class="table-scroll" tabindex="0" role="region" aria-label="表格（可横向滚动）"><table>…</table></div>
     ```
     （hast：`{ type:'element', tagName:'div', properties:{ className:['table-scroll'], tabIndex:0, role:'region', ariaLabel:'表格（可横向滚动）' }, children:[tableNode] }`；已经是 `.table-scroll` 子节点时不重复包）。
   - `astro.config.mjs` 的 `markdown` 加 `rehypePlugins: [rehypeTableWrap]`（放在 `shikiConfig` 旁，不改其它）。
   - 不改任何文章 markdown 内容（表格语法照旧，`stripMarkdown` / 搜索索引 / RSS 不受影响）。
2. **样式（`src/styles/base.css`）**：
   ```css
   .prose .table-scroll {
     overflow-x: auto;
     margin: 1.2em 0;          /* 原 .prose table 的外边距挪到容器上 */
     max-width: 100%;
     overscroll-behavior-x: contain;  /* 设计师口径：横滑不触发页面返回 */
     -webkit-overflow-scrolling: touch;
   }
   .prose .table-scroll > table {
     margin: 0;                /* 容器已带外边距，避免双倍 */
   }
   @media (max-width: 640px) {
     .prose .table-scroll > table {
       min-width: 520px;       /* 窄屏兜底总宽 */
       table-layout: fixed;    /* 等分列宽：3 列 ≈173px / 2 列 ≈260px（对齐设计师口径）；
                                  防 auto 布局把短列压到 51px（tmux-guide 表3「会话」→ 会/话 1 字/行） */
     }
   }
   ```
   - `.prose table` 原 `width:100%; border-collapse; font-size:.92rem` 保留（嵌套在容器内仍生效）；桌面 ≥641px **不加** `table-layout: fixed`，仍 auto、宽 100% 容器、布局与修前一致；窄屏由容器内部横向滚动，页面本身不横向溢出。`table-scroll` 可键盘聚焦（`tabindex=0`），焦点环走全局 `:focus-visible`（`base.css:64-66`），无需新增样式。
   - 若单元格里出现超长不可断 token 溢出（fixed 布局下），可给 `.prose .table-scroll th, td` 加 `overflow-wrap: anywhere`（按需；当前 4 篇文章无此情况）。
   - 若设计师口径选「窄屏表格转卡片」：需另行给每个 `td` 注入 `data-label`（插件从整张表的表头列推导）并按 `<640px` 改 `display:block` 样式——方案与验收另补，本页默认按横向滚动落地。

**守卫 / 回归断言（新增 `src/lib/table-wrap.test.ts`，带自检）**
- 纯函数：构造最小 hast（`root → paragraph(table)`）跑 `wrapTables`，断言 `table` 被包进一个 `div.table-scroll`，属性含 `tabIndex: 0`、`role: 'region'`、`ariaLabel` 非空；表格原有 `thead/tbody/tr/th/td` 内容原样保留、不被改动；已包过的树再跑一次不重复嵌套（幂等）；非 table 节点原样。
- 源扫描 `astro.config.mjs` 含 `rehypePlugins` 且引用 `rehypeTableWrap`；`base.css` 含 `.prose .table-scroll` 与 `@media (max-width: 640px)` 下的 `min-width: 520px` **和 `table-layout: fixed`**。
- 自检：把未包 table 的原始树喂给「断言已包」的检查函数必须判失败（证明断言有效）。

**验收点**
- [ ] `npm run build` 通过（33 页）；产物里含表格的文章（`/blog/pocket-tools/`、`/blog/tmux-guide/`、`/blog/gvm-go-version-manager/`、`/blog/hello-world/` 中凡有 `<table>` 的）HTML 中 `<table>` 均被 `<div class="table-scroll" ...>` 包住（`grep -c 'class="table-scroll"' dist/blog/pocket-tools/index.html` ≥ 1），`tabindex="0"`、`role="region"`、`aria-label` 在。
- [ ] 375×812 打开 `/blog/pocket-tools/`：`.table-scroll` `scrollWidth > clientWidth`（可横向滚动，`scrollLeft` 可改变）；表格 computed `min-width: 520px`、`table-layout: fixed`、三列等宽 ≈173px（±2）；`document.documentElement.scrollWidth <= innerWidth`（页面无横向溢出）；`scrollingElement` 仍可纵向滚动；亮/暗主题表头底色 `--bg-soft`/边框 `--border` 正常。
- [ ] 375×812 表格不再挤成 2–4 字/行（**判据修订 2026-12-17，替代上一条裁定**）：逐个 `td` 按其文本实际渲染行数（Range 行聚类）判——
  - **整段单行** → 通过（不要求行宽下限）；
  - **折行** → **除最后一行外**每行非空白字符数 ≥ 6，且不允许整格每行 ≤ 4 字（尤其 1 字/行）；**最后一行允许自然变短**（如长句尾行「可复制」「OCR」「板」，属正常折行，不再判失败）。
  - 前提：`≤640px` 用 `table-layout: fixed` 等分列宽（3 列 ≈173px / 2 列 ≈260px，与设计师口径「3 列各 ≈173、2 列各 ≈260」一致），修掉 auto 布局把 `tmux-guide` 表 3 首列压到 51px 的 1 字/行。
  - 实测对照：`pocket-tools` 3 列 ≈173px，「OCR 图片转文字」单行、长句行宽 ≥6 字、尾行可短 → 通过；`tmux-guide` 表 3 首列 ≈260px，`会话/窗口/窗格/其他` **单行** → 通过；`gvm`、`hello-world` 2 列 ≈260px 全部单行 → 通过。
  - 说明：此前「首列 td ≥150px」为均分估算代理值已撤回；「折行后每行 ≥6 汉字」因误伤正常尾行（pocket-tools 6 个 td）且未实测 tmux-guide 表 3，亦一并修订为上述「非末行 ≥6 字符、末行可短」。
- [ ] 键盘可达：Tab 能聚焦到 `.table-scroll`（`document.activeElement` 命中），全局 `:focus-visible` 焦点环可见；左右方向键可滚动（浏览器默认行为）。
- [ ] 桌面 1280×900 同一批文章页：表格视觉与修前一致（宽 100%、边框/内边距/表头底色不变，外层无多出双倍 margin；`.table-scroll` 无滚动条）；`hello-world` 等所有含表格文章 build 正常。
- [ ] `npm test`：`table-wrap.test.ts` 绿 + 自检在；删掉 `astro.config.mjs` 的 `rehypePlugins` 后对应源扫描断言红（测完还原）。

---

### T3 · Hero 文案压在人物脸上

**根因（已复核）**：`src/components/Hero.astro:44-55` `.hero { display:flex; align-items:center; justify-content:center }`，`:103-110` `.hero-body` 垂直居中 → 1280 与 375 下文案正压人物面部（靠白描边保可读但主次冲突）。底部箭头 `.hero-down` 在 `bottom: 26px`（`:191-200`），底部遮罩带 72px 实心（`:75-82`）。

**修复方向（默认：按设计师建议把文案下移到画面下三分之一，保留 `HERO_FOCUS`/光晕/遮罩合同；换图不做）**
- `src/components/Hero.astro` 样式（只动 `:style`，模板/脚本/tokens 不动）：
  - `.hero`：`align-items: center` → `align-items: flex-end;`（水平仍 `justify-content:center`）。
  - `.hero-body`：加 `margin-bottom: clamp(84px, 14vh, 140px);`（把整块文案压到下三分之一、同时给底部 `.hero-down` 让位：箭头占 bottom 26 + `padding 6 + svg 26` = 顶边在视口底上 ~64px；文案底边距底 ≥84px → 与箭头至少留 20px 缝）。
  - `@media (max-width: 640px)` 内再给 `.hero-body { margin-bottom: clamp(72px, 12vh, 110px); }`（窄屏 hero 高 88svh、两行文案 min-height 3.6em 不被箭头压；数值按设计师 PR #7 口径微调）。
  - 不改 `min-height`/字号/字距/`text-shadow`/`.hero-type-wrap::before` 底托规则；`fade-up` 动效不动；`.hero-scrim` 不改。
- 风险与核对：文案下移后进入底部 scrim 带（亮色主题白 0.68 / 暗色主题底部也是白 0.68 渐隐带），对比只增不减——`tokens.test.ts` 的 Hero 对比度合同断言（`--hero-ink` 对 `--hero-halo`、`--hero-scrim` 两套、底托）本来就不依赖位置，全部保持原样不改；亮/暗两套截图由设计师确认主次与可读。
- 设计师线上注入同值实测参照（不是更严的判据）：1280×800 `.hero-body` 596–688（顶 74.4%、距箭头 48px）；375×812 513–617（顶 71.8%、距箭头 34px）；1280×900 底边 774、箭头顶 836（缝 62px）、顶约 75.8%——均满足下方 ≥55% / ≥8px。
- 若设计师口径给别的做法（例如 `padding-bottom` 具体数值 / `translate` 下移 / 不同视口的偏移）：按口径换数值，底线不变（不压脸、不压箭头、对比度合同不改）。
- **不做**：换 Hero 底图、改 `HERO_FOCUS`/`HERO_TONE`/`HERO_IMAGE`、加中央整块遮罩。

**验收点**
- [ ] 1280×800 与 1280×900 首页：`.hero-body`（含文字）`getBoundingClientRect()` 整体位于 hero 竖向 55% 以下（`body.top >= hero.top + hero.height * 0.55`）；`.hero-body` 底边 ≤ `.hero-down` 顶边 − 8px（不压向下箭头）；文案不再盖住人物面部（设计师看截图确认；亮/暗各一张）。
- [ ] 375×812 首页：`.hero-body` 同样在下半区、底边与 `.hero-down` 顶边留缝 ≥8px；两行文案预留高度（`.hero-type min-height: 3.6em`）不变、打字切换不顶动布局；无横向溢出。
- [ ] 打字机循环、光标、`prefers-reduced-motion` 静态首句、`::before` 底托（仅暗色 × 浅底图显示）均正常；`tokens.test.ts` 原有 Hero 用例一条不改、全过；`HERO_FOCUS` 仍 `50% 45%`、`HERO_TONE` 仍 `'light'`、`HERO_IMAGE` 不变（`git diff a5553d1 -- src/consts.ts` 为空）。
- [ ] Hero 内部 DOM 结构不变（仍是 `img → hero-tint → hero-scrim → hero-body`），LCP 预加载/`fetchpriority="high"` 未动。

---

### 合入前统一验收（测试工程师按此复核）
- [ ] 门禁：`npm test`（原 170 + 新增 `comments-css.test.ts`、`table-wrap.test.ts`，全过）、`npm run build`（33 页）、`npm run check`（0 errors）；HC-1：改动文件 grep 无裸色值（`comments.css` Twikoo 段去注释后无 `#hex`/`rgb(`）。
- [ ] 改动面：`src/styles/comments.css`、`src/styles/base.css`、`astro.config.mjs`、`src/lib/table-wrap.ts`（新）、`src/components/Hero.astro`、`src/styles/comments-css.test.ts`（新）、`src/lib/table-wrap.test.ts`（新）（+ `docs/`）；`src/consts.ts`/`tokens.css` 未改。
- [ ] T1 / T2 / T3 勾选项逐条截图过（T1 亮暗 + 375、T2 375 + 1280、T3 1280×800 / 1280×900 / 375×812 亮暗）；设计师确认视觉。
- [ ] 设计师口径若在实现中调整，回写本页并同步测试计划。
