---
id: ISSUE-006
title: 文章页分享挪到目录上方并去掉版权声明 + 文章底部大片空白 + 联系邮箱更正
status: closed
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 负责人 zhanghao 2026-12-18 16:09 反馈（REQ-002 上线后）
---

# ISSUE-006 · 文章页分享挪到目录上方并去掉版权声明 + 文章底部大片空白 + 联系邮箱更正

REQ-002 上线后负责人提的三条。基线 `origin/master` `ab13700`。

## 现象

### I1 · 分享块位置与版权声明

- 负责人要求：**「分享此页面」放到目录（TOC）上面**；**版权声明目前不需要**（去掉）。
- 现状：`src/components/ArticleEnd.astro` 整块（`.share-row` 分享本文 / 复制链接 + `.copyright` 版权声明）渲染在 `src/pages/blog/[...slug].astro:104`（`.prose` 之后、`<Comments />` 之前）。
- 目录：`src/pages/blog/[...slug].astro:67` `<Toc slot="toc" />`，在 `src/layouts/BaseLayout.astro:88` 的 `slot name="toc"` 里（`layout="toc"` 的右栏）。
- 参考：`src/components/Toc.astro` 是目录组件（`nav.toc`，`aria-label="目录"`，标题「目录」）。

### I2 · 每个文章下面大片空白

- 负责人：「每个文章下面大片空白，都要检查下去掉」。
- 实测（hello-world 页，内置浏览器）：`document.body.scrollHeight` 3557；`.site-footer` top 3259.95 / height 296.9；footer 内容（`.footer-inner`）bottom 3317 → **页脚内容之后 240px 空白**。
- 来源：`src/styles/layout.css:333` `.site-footer { padding: 32px 0 var(--pet-safe); }`，`src/styles/tokens.css:101` `--pet-safe: 240px`（ISSUE-003 为固定桌宠留的页脚安全区；`layout.css:332` 注释）。
- 去掉它会让 ISSUE-003 修过的「桌宠压住页脚链接」回来——需要新的处理方式（例如只在桌宠可见且真的会挡时留位 / 其它方案），由架构师 + 设计师定；同时排查是否还有别的底部空白来源。

### I3 · 联系邮箱是错的

- `src/consts.ts:96` `email: '1498690097@qq.com'` → 负责人给的正确邮箱是 **`1498690093@qq.com`**。
- 消费方都走 `SOCIAL.email`（`Footer` / `ProfileCard` 经 `src/lib/social.ts:39`；`ContactCard.astro:19`、`FriendApply.astro:38`、`comments/ContactLinks.astro:13`），改 consts 一处即可；`consts.test.ts:181` 断言用 `SOCIAL.email` 会跟着对。

## 复现

- I1：打开任一文章页看底部 `.article-end`（分享 + 版权）；目录在右栏 `nav.toc`。
- I2：打开 `/blog/hello-world/` 滚到底看页脚下方 240px 空白（或看 `layout.css:333` / `tokens.css:101`）。
- I3：`grep -rn "1498690097" src` 命中 `src/consts.ts:96`；页脚/关于页「Email」链接是 `mailto:1498690097@qq.com`。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：I1 分享块出现在目录上方（目录栏里，目录之上），版权声明块从文章页移除；I2 文章页（及全站）页脚下方不再有 240px 大片空白，且尽量不让桌宠挡住页脚链接；I3 邮箱改为 `1498690093@qq.com`，页面 mailto 链接跟着变。
- 实际：见上。

## 修复方向与验收点

> 架构师落笔（2026-12-18）。行号以 `ac1bf49`（= master `ab13700` + 本 issue 文档）为准。
> **设计师口径已定稿**（PR #10 评论 7834676851）：I1 = ≥1101 右栏统一 sticky rail（top 76 / max-height `calc(100vh - 100px)` / gap 12；分享卡在上、目录改 rail 内滚动）+ ≤1100 右栏隐藏、分享块回正文流（`.prose` 后、`<Comments />` 前）做无卡横排分享条、同一时间只一份可见可操作且不重复 id；I2 = footer 恢复 `padding: 32px 0`、移除 `--pet-safe`，桌宠用 `IntersectionObserver`（`rootMargin: '0px 0px 240px 0px'`、`threshold: 0`）观察 `.site-footer`，进入缓冲即 `.pet-widget.is-yielding` 整体让位（opacity 0 / translate 0 10px / pointer-events none / inert），离开恢复原态。以下已按设计师口径回写；底线不变。
> 不纳入：不改桌宠种类/尺寸/层级/模式逻辑（仅加让位状态类与 inert）；不新增第三方脚本/请求；不改页脚链接集合；不改 Hero/搜索/评论/RSS/侧栏。

### 总约束（三题都适用）

- 单仓 `my-blog`，分支 `fix/ISSUE-006-share-blank-email`，worktree `E:/github/my-blog-wt/ISSUE-006`；不 push `master`，别动主仓 `E:/github/my-blog`。
- 预计改动面：`src/components/ArticleShare.astro`（新，拆分/重写自 `ArticleEnd.astro`）、**删除** `src/components/ArticleEnd.astro`、`src/components/Toc.astro`（只动 `.toc` 的 sticky/滚动归属样式）、`src/components/ModelWidget.astro`（I2 让位 observer + 让位样式）、`src/lib/article-share.ts` + `article-share.test.ts`、`src/pages/blog/[...slug].astro`、`src/layouts/BaseLayout.astro`、`src/styles/layout.css`、`tokens.css`、`tokens.test.ts`、`tokens-usage.test.ts`、`src/lib/pet-panel.test.ts`（或新守卫，加 I2 源扫描）、`src/consts.ts`（+ 可选 `consts.test.ts`）；README 文档工程师收尾（非阻断）。不改 `astro.config.mjs` / `package.json` / 依赖 / 其它组件。
- 门禁：`npm test`、`npm run build`（34 页）、`npm run check`（0 errors）全过；HC-1：新/改样式只用现有令牌、无裸色值；`tokens-usage.test.ts` 的 transition/border-radius 守卫继续绿。
- 分工：前端工程师编码 + 配套测试；设计师看分享卡/横排条/页脚让位截图确认；测试工程师修前基线 + 测试计划 + 验证；文档工程师同步 README（非阻断）。

---

### I1 · 分享块挪到目录上方；版权声明移除（设计师口径定稿）

**根因（已复核）**
- `ArticleEnd.astro` 同时渲染分享（`.share-row`）与版权声明（`.copyright`），在 `[...slug].astro:104` 于 `.prose` 后、`<Comments />` 前；`Toc` 在右栏 `slot="toc"`（`[...slug].astro:67` → `BaseLayout.astro:88`），`.toc` 自身 sticky top 76（`Toc.astro:50-60`）。

**修复方向**
1. **组件拆分/改名**：删除 `src/components/ArticleEnd.astro`，新增 `src/components/ArticleShare.astro`：
   - Props：`{ post: Post; variant: 'rail' | 'inline' }`。根：
     ```html
     <section class:list={['article-share', `is-${variant}`]} data-share-variant={variant} data-share-state="idle" data-share-url={shareUrl} aria-label="分享本文">
     ```
     **不再给控件写全局 `id`**（`copy-link`/`copy-label`/`share-status`/`share-fallback`/`share-url` 全部取消，防止两份实例 id 冲突）；改用实例内 data 钩子：`data-share-label`、`[data-share-btn]`、`[data-share-status]`、`[data-share-fallback]`、`[data-share-input]`。脚本对 `document.querySelectorAll('.article-share')` 逐实例初始化（每实例独立 state/timer；从各自根读 `data-share-url`）。
   - **整块 `.copyright#copyright` 与 `.cp-*` 文案/样式删除**；组件只 import `Post` 类型与 `buildArticleUrl`/`SHARE_TEXT`/`SHARE_RESET_MS`；不 import `AUTHOR/SITE_TITLE` 与版权常量。
   - 剪贴板逻辑保持 REQ-002 定稿：`navigator.clipboard.writeText(shareUrl)` → success（label `已复制`、✓ 图标切换、`--brand` 实底、status `链接已复制，可以去分享了`、2600ms 回 idle、连点重计时）；缺失/同步抛错/reject → error（button 仍 `复制链接`、status `复制失败，请手动复制下方链接`、fallback 显示、input readonly value=url、`setTimeout(0)` focus+select、focus 再 select、可重试；`.share-fallback[hidden]{display:none}` 保留）；无第三方脚本。
   - 样式变量：状态选择器改 `.article-share[data-share-state='success'|'error'] …`；全部沿用现有令牌（无新令牌/裸色）。
   - **`is-rail`（≥1101 右栏分享卡，按设计师口径）**：
     ```css
     .article-share.is-rail {
       width: 100%; padding: 14px 16px;
       background: var(--card); border: 1px solid var(--border); border-radius: var(--radius-card);
       /* 无 shadow，与 .toc 同款同级 */
     }
     ```
     - 标题 `<p class="share-title">分享本文</p>`：`margin: 0 0 10px; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.06em; color: var(--text-soft)`（同 `.toc-title` 款，无品牌竖杠）。
     - `.share-btn`：`width: 100%`（240 栏 − 32 padding = 208px 宽）、`height: 36px`、`padding: 0 14px`，沿用 `--brand-soft` 底 / `--brand` 边 / `--link` 字 / 0.84rem 600 / gap 6 / 15px 图标；hover `--brand`/`--brand-ink`；success 同前。
     - `.share-status`：`margin: 8px 0 0; font-size: 0.76rem; line-height: 1.5; text-align: left`，默认 `--text-soft`、success `--link`、error `--text` 500。
     - `.share-fallback`：`margin-top: 8px; padding: 8px 10px; background: var(--bg-soft); border: 1px solid var(--border); border-radius: var(--radius-sm)`；label 0.74rem `--text-soft`；input `width:100%; padding:7px 8px; border-radius: var(--radius-sm); background: var(--card); font-family: var(--font-mono); font-size: 0.72rem`（focus/点击全选）。208px 内不溢出。
   - **`is-inline`（≤1100 正文流横排分享条，无卡）**：
     ```css
     .article-share.is-inline {
       margin-top: 28px;
       display: none;               /* 仅 ≤1100 显示；见下方媒体查询 */
       flex-wrap: wrap; align-items: center; gap: 8px 10px;
       /* 无背景/边框/padding 卡 */
     }
     ```
     - 标题 `margin: 0`（0.8rem/700/.06em/`--text-soft`）；`.share-btn { width: auto; height: 36px; padding: 0 14px }`（与旧分享按钮同）；status 0.8rem 可折行；error 时 `.share-fallback { flex-basis: 100%; margin-top: 0; border-radius: var(--radius); background: var(--bg-soft); border: 1px solid var(--border) }`（整行换到下一行，input 同桌面款）；375 宽估算 标题~54+按钮~99+状态~90+gaps ≈263 < 311 不溢出。
     - 断点只用 1100px（不再加其它位置切换）；≤640 仅沿用文章卡 padding。
   - 媒体显隐（同一时间仅一份可见；不靠 JS 切换）：
     ```css
     .article-share.is-inline { display: none; }
     @media (max-width: 1100px) {
       .article-share.is-rail { display: none; }
       .article-share.is-inline { display: flex; }
     }
     ```
     （rail 外层在 ≤1100 也隐藏，见第 2 条；隐藏实例 `display:none` 不进 Tab 顺序/不可点）。
2. **`[...slug].astro` 两处渲染 + `BaseLayout` rail**：
   - `import ArticleShare from '../../components/ArticleShare.astro';`（去掉 `ArticleEnd`）。
   - `slot="toc"`：
     ```astro
     <Fragment slot="toc">
       <ArticleShare post={post} variant="rail" />
       <Toc headings={headings} />
     </Fragment>
     ```
   - 正文流（原 `.article-end` 位置）：`<div class="prose"><Content /></div>` 之后、`<Comments />` 之前渲染 `<ArticleShare post={post} variant="inline" />`；**不恢复版权声明**；`.prose → Comments → related → post-nav` 顺序照旧。
   - `BaseLayout.astro:88`：`{layout === 'toc' && <div class="article-rail"><slot name="toc" /></div>}`。
   - `layout.css`：
     ```css
     /* 文章右栏统一 sticky rail（≥1101）：分享卡固定在上，目录在 rail 内部滚动 */
     .article-rail {
       position: sticky; top: 76px; max-height: calc(100vh - 100px);
       display: flex; flex-direction: column; gap: 12px;
       min-width: 0; align-self: start;
     }
     @media (max-width: 1100px) {
       .article-rail { display: none; }   /* 右栏隐藏；分享块改用正文流的 inline 条 */
     }
     ```
     现有 `@media (max-width:1100px) { .layout-toc { single col } .toc { display:none } }` 保留。
   - `Toc.astro` 样式：`.toc` 去掉 `position: sticky; top: 76px; max-height: calc(100vh - 100px)`（sticky/max-height 交给 `.article-rail`），改为 `position: static; flex: 0 1 auto; min-height: 0; overflow-y: auto;`（保留 padding/背景/边框/圆角/字号）；目录过长时只在 rail 内滚动、分享卡不随目录滚走。**无目录标题**（`headings` 无 h2/h3 → Toc 渲染空）时 rail 仍在（`layout="toc"` 栏存在），只显示分享卡、不留空白。
3. **`article-share.ts`**：删除 `COPYRIGHT_ORIGINAL_NOTE`、`COPYRIGHT_REPOST_NOTE`、`formatCopyrightDate`、`formatCopyrightISO`；保留 `SHARE_TEXT`、`SHARE_RESET_MS`、`buildArticleUrl`。
4. **`article-share.test.ts`**：删版权声明 describe（2 条）；保留 URL（3 条）+ `SHARE_TEXT`（2 条）；**补结构守卫**（fs 读源码 + 自检）：
   - `ArticleEnd.astro` 不存在；`ArticleShare.astro` 存在、含 `is-rail`/`is-inline` 两 variant、**不含** `copyright` / `版权声明` / `COPYRIGHT_` / `formatCopyright`、不含 `id="copy-link"`/`id="share-url"`（防重复 id，改用 data 钩子）；
   - `[...slug].astro` 有 `variant="rail"`（在 `slot="toc"` 的 Fragment 内、`<Toc` 之前）与 `variant="inline"`（在 `<Content` 之后、`<Comments` 之前），无 `ArticleEnd`；
   - `article-share.ts` 无版权导出；
   - `layout.css` 含 `.article-rail` sticky top 76 / `calc(100vh - 100px)` / gap 12 与 `@media (max-width: 1100px)` 隐藏 rail；`Toc.astro` `.toc` 不再含 `position: sticky`；
   - 自检：喂旧片段（含 `<ArticleEnd` 或 rail 内 `<Toc>` 在分享前）必须判违规。

**验收点**
- [ ] **1280×800 / 1280×900 文章页**（`/blog/hello-world/`、`/blog/tmux-guide/`，亮/暗）：`.article-rail` 粘性栏在右栏（`top` 起 76 吸附；滚正文时 `rail.getBoundingClientRect().top === 76`）；rail 内 `<section class="article-share is-rail">` **在 `<nav class="toc">` 上方**、间距 ≈12px（`tocRect.top - shareRect.bottom ≈ 12`）；分享卡宽 ≈240 内（`rect.width === 240` 或 rail 宽）、padding 14×16、`background` `--card`、`border` `--border`、`border-radius: 16px`、无 `box-shadow`；按钮宽 ≈208（≥200）、高 36、胶囊 `999px`；状态字号 0.76rem；失败时 fallback 在卡内不溢出（208px 内）。
- [ ] 目录在 rail 内：有目录的文章 `nav.toc` 在分享卡下方；长目录时 toc 自身内部滚动（`toc` computed `position: static`、`overflow-y: auto`、`min-height:0`），分享卡不滚走；rail 总高 ≤ `100vh - 100px`；目录锚点可点、目标标题跳到头部偏移内、滚动高亮仍工作；**无目录标题的文章**（若/构造无 h2/h3）rail 仍显示分享卡、无空白栏；**另一份 inline 分享在 1280 下 `display:none`**、不可 Tab 到、不可点。
- [ ] **≤1100（768×1024、1024×900、375×812，亮/暗）**：`.article-rail` computed `display:none`（rail 分享卡不可见）；`.article-share.is-inline` 可见（`display:flex`），位于 `.prose` 后、`<Comments />` 前（DOM 位置 + 视觉在正文底评论前）；无卡底（`background` 透明、无 border）、`margin-top:28px`、按钮 `width:auto` 高 36；375 下整条不溢出（`scrollWidth <= innerWidth`），error 时 fallback `flex-basis:100%` 换行显示、只读输入框不撑破；**同一时刻只有一份 `.article-share` 可见**（另一份 display none）；页面无重复 id（`document.querySelectorAll('#copy-link,#share-url,#copy-label,#share-status').length === 0` 或确认用 data 钩子）。
- [ ] **版权声明彻底移除**：6 篇文章页与 `dist/blog/*/index.html` 无 `#copyright` / `.copyright` / 文本「版权声明」/「最初发表在」/「想转载？」/旧版权文案；`git grep -n "版权声明\|COPYRIGHT_REPOST\|COPYRIGHT_ORIGINAL\|formatCopyright\|id=\"copyright\"" -- src` 0 命中（注释/残留也须清）；`ArticleEnd.astro` 文件不存在。
- [ ] **分享交互零回归**（在两种可见实例上都测：1280 rail 卡 / 375 inline 条）：初始 idle（label `复制链接`、status `把链接发给朋友`、fallback `hidden`）；点按钮成功 → 剪贴板实际写入 `https://blog.zhgyx.dpdns.org/blog/<id>/`、`data-share-state="success"`、label `已复制`、`.ico-copy` 隐/`.ico-check` 显、按钮实底 `--brand` + `--brand-ink`、status `链接已复制，可以去分享了`、fallback 仍 hidden、~2600ms 回 idle、连点重计时；mock clipboard 缺失或 reject → error 态、label 仍 `复制链接`、status `复制失败，请手动复制下方链接`、fallback 可见、input readonly value=URL、`document.activeElement === input` 且全选、Ctrl+C 可复制、无 pageerror；恢复后再点成功 → success 且 fallback hidden；键盘 Tab 到 `[data-share-btn]`（可见实例）`:focus-visible` 2px `--link`、`aria-label="复制本文链接"`、Enter/Space 触发；`[data-share-status]` `role=status aria-live=polite`；无第三方请求/脚本。
- [ ] rail sticky + TOC 点选回归：滚动到文章中部与目录较长时，rail 吸顶 76、分享卡仍在 rail 顶部可见、TOC 可滚可点；窄屏无 rail、无横向滚动；文章页顺序 `.prose → [inline share hidden on desktop] → Comments → related → post-nav` 在桌面仍成立（inline display:none 不影响布局），窄屏顺序 `.prose → inline share → Comments → related → post-nav`。

---

### I2 · 去掉 240px 页脚空白 + 桌宠「页脚临近即让位」（设计师口径定稿）

**根因（已复核）**
- `layout.css:330-336` `.site-footer { padding: 32px 0 var(--pet-safe); }`；`tokens.css:101` `--pet-safe: 240px`；`layout.css:338-342` 在 ≤640/(hover:none) 恢复 32。全站 11 页页脚内容下方多出 **208px** 空白（240→32；hello-world 文档高 3557，footer 高 297 = 32+24 内容+240 空白 + 余量）。
- **其它底部空白排查**：`main { padding: 32px 0 64px }`（`layout.css:11`，内容↔页脚统一 64px 留白，正常保留）；`.site-footer` 上/下 32（保留）；`.comments` 的 `min-height:190px` 为 Twikoo 加载占位（既有，不改）；无其它 200px+ 底部源。`--pet-safe` 仅此两处消费。

**修复方向**
1. **去掉 240 空白**：
   - `layout.css` `.site-footer { padding: 32px 0; }`（删 `var(--pet-safe)` 及注释）；删除 `@media (max-width:640px), (hover:none) { .site-footer { padding-bottom: 32px } }` 整块。
   - `tokens.css` 删除 `--pet-safe: 240px` 与注释。
   - `tokens.test.ts` 用例 ①（`:764` 附近）标题/断言去掉 `--pet-safe 240px`，改反向守卫 `expect(lightRoot['--pet-safe'], '--pet-safe 已随 ISSUE-006 移除').toBeUndefined()`（旧 token 存在必红）。
   - `tokens-usage.test.ts` 补源扫描：`layout.css` 不含 `--pet-safe`、`.site-footer` 为 `padding: 32px 0;`（不含 `var(--pet-safe)`）；自检旧片段 `padding: 32px 0 var(--pet-safe);` 判违规。
   - 不改 `main` 的 64px、文章卡 padding 等其它间距。
2. **桌宠让位（`.pet-widget.is-yielding`）** — `src/components/ModelWidget.astro`：
   - **JS**（初始化处，widget 存在时）：用 `IntersectionObserver` 观察 `.site-footer`：
     ```ts
     const footer = document.querySelector('.site-footer');
     if (footer && 'IntersectionObserver' in window) {
       const io = new IntersectionObserver(
         (entries) => {
           const hit = entries.some((e) => e.isIntersecting);
           const w = widget();
           if (!w) return;
           if (hit) {
             if (document.activeElement && w.contains(document.activeElement)) {
               (document.activeElement as HTMLElement).blur();
             }
             w.classList.add('is-yielding');
             w.setAttribute('inert', '');
           } else {
             w.classList.remove('is-yielding');
             w.removeAttribute('inert');
           }
         },
         { rootMargin: '0px 0px 240px 0px', threshold: 0 },
       );
       io.observe(footer);
     }
     ```
     - 仅视觉/交互让位：不写 `localStorage`、不改 `data-mode`/`data-pet`/尺寸；页脚离开视口底 +240px 缓冲即恢复原态（含 off 态恢复胶囊、看板娘/打字猫/面板原状态）。
     - 让位前焦点若在 widget 内先 `blur()`；`inert` 使桌宠/面板/恢复胶囊同时不可聚焦不可点；`pointer-events` 由 CSS 同时兜底。短页（404 等 footer 首屏即在视口内）初始 observer 回调即让位。
   - **CSS**：
     ```css
     .pet-widget {
       /* 既有位置/sticky 不动；补过渡（首处声明或既有规则里） */
       transition: opacity var(--dur) var(--ease), translate var(--dur) var(--ease);
     }
     .pet-widget.is-yielding {
       opacity: 0;
       translate: 0 10px;
       pointer-events: none;
     }
     .pet-widget.is-yielding > * { pointer-events: none !important; }
     ```
     - `@media (prefers-reduced-motion: reduce)` 的 `transition: none` 列表加入 `.pet-widget`（瞬时显隐）。
     - `is-yielding` 只在 `IntersectionObserver` 时由脚本切换；桌宠被隐藏环境（≤640 / `(hover:none)`）CSS 本来 `display:none`，observer 加类不可见不影响。
   - **守卫**（`src/lib/pet-panel.test.ts` 或新 `*.test.ts` 源扫描 + 自检）：`ModelWidget.astro` 含 `IntersectionObserver`、`rootMargin` 含 `0px 0px 240px 0px`、`threshold: 0`、`is-yielding`、`inert`、`blur()` 焦点退出；CSS 含 `.pet-widget.is-yielding` 规则（`opacity: 0`、`translate: 0 10px`、`pointer-events: none`）与 `.pet-widget.is-yielding > *`；reduced-motion 规则含 `.pet-widget`；自检：旧片段（无 observer / 无 is-yielding 规则 / 无 inert）必判违规。

**验收点**
- [ ] **空白消除**：1280×900 全站 11 页（6 篇文章 + `/`、`/blog/`、`/friends/`、`/activity/`、`/about/`）：`.site-footer` computed `paddingBottom === '32px'`、`paddingTop === '32px'`；`.footer-inner` 底到文档底无 240px 空白（footer 底 ≈ 内容底 + 32；`document.documentElement.scrollHeight` 较修前基线减少约 **208px**：hello-world 约 3557→3349 级）；375×812 仍 32px 无空白；`main` 64px 等其它间距不变；文章页评论区/上下篇/相关内容位置正常。
- [ ] **页脚让位（1280×900，鼠标，文章 `/blog/hello-world/`、`/`、`/friends/`）**：滚到页底时 `#pet-widget.classList.contains('is-yielding') === true`、computed `opacity === '0'`、`translate: 0px 10px`、`pointer-events: none`（含子节点阶段）、`hasAttribute('inert') === true`；页脚 7 个链接（归档/分类/标签/网站动态/GitHub/Email/RSS）`elementFromPoint(center)` 命中链接自身（非 `#pet-widget`/canvas/panel），实际点击可跳转；页脚可见完整、无空白条。
- [ ] **让位边界与恢复**：向上滚到 `.site-footer` 距视口底 >240px（`footerRect.top > innerHeight + 240`）时 `is-yielding` 移除、`inert` 移除、`opacity` 回 1、`translate` 回原位、`pointer-events` 恢复；桌宠 hover 面板/切换/收起恢复胶囊等既有操作正常；已收起（off）状态下靠近页脚让位、滚回后仍显示恢复胶囊（不改状态）；`localStorage` 5 个 key 与 `data-mode`/`data-pet` 在让位/恢复前后不变。
- [ ] **焦点与键盘**：焦点在桌宠面板内时滚到页脚缓冲 → 焦点先 blur 退出，`.pet-widget` 加 `inert` 后 Tab 不会聚焦桌宠/面板/恢复胶囊；滚离后恢复可 Tab。
- [ ] **短页与动效**：`/404` 等短页初始（footer 在首屏/缓冲内）即 `is-yielding`（opacity 0，不挡内容）；滚离可恢复；`prefers-reduced-motion: reduce` 下无过渡（瞬时切换）。
- [ ] **不回归**：`(max-width:640px)` 与 `(hover:none)` 桌宠仍 `display:none`、页面无额外空白；页脚触控 40×40 规则仍生效；`tokens.css` 无 `--pet-safe`、`grep -rn "--pet-safe" src` 0 命中；`tokens.test.ts` / `tokens-usage.test.ts` 更新后绿 + 自检（旧写法必红）；原有桌宠面板状态机（hover 120/160、键盘 0、面板几何）不受 `is-yielding` 影响。

---

### I3 · 联系邮箱更正 `1498690093@qq.com`

**现状**：`src/consts.ts:96` `email: '1498690097@qq.com'`；`src/` 仅此一处；消费方全走 `SOCIAL`（`src/lib/social.ts` 派生 `mailto:`；`Footer`、`ProfileCard`、`ContactCard.astro:19`、`FriendApply.astro:38`、`comments/ContactLinks.astro:13`）。

**修复方向**
- `src/consts.ts:96` 改为 `email: '1498690093@qq.com',`（一行；消费者不改）。
- `src/consts.test.ts` 可补断言：`expect(SOCIAL.email).toBe('1498690093@qq.com')`，并保持既有 `SOCIAL_LINKS` 派生断言（若已有 `mailto:` 断言随之更新，不得硬编码旧值）。
- README/历史 docs 里的旧邮箱（如 `docs/superpowers/plans/…` 历史归档）不在本 ISSUE 修改范围；验收看 `src/` 与构建产物。

**验收点**
- [ ] `git grep -n "1498690097" -- src dist` 0 命中；`git grep -n "1498690093@qq.com" -- src` 仅 `src/consts.ts`（+ 测试文件，若有）。
- [ ] `npm run build` 后 `dist/**/*.html`：无 `1498690097`；`/`、`/about/`、`/friends/`、`/guestbook/`、`/activity/` 等页的页脚 Email、侧栏头像卡 Email、ContactCard、FriendApply（带 `subject=友链申请` 等原 query 保留）、ContactLinks（带 subject/body 原 query 保留）所有 `a[href^="mailto:"]` 均指向 `mailto:1498690093@qq.com`；`social.ts` 派生单一来源未被破坏。
- [ ] `npm test`：consts/social 相关断言绿（既有 229 基线中受影响条目按新值更新，不残留旧邮箱字面量）。

---

### 合入前统一验收（测试工程师按此复核）
- [ ] 门禁：`npm test`（基线 17 文件 229 通过；`article-share.test.ts` 去 2 条版权用例 + 新结构/rail/observer 守卫，最终条数以实测为准，全绿）、`npm run build` 34 页、`npm run check` 0 errors；HC-1 改动样式无裸色值；`tokens-usage.test.ts` 绿。
- [ ] 改动面：`ArticleShare.astro`（新）、`ArticleEnd.astro`（删）、`Toc.astro`、`ModelWidget.astro`、`article-share.ts/.test.ts`、`[...slug].astro`、`BaseLayout.astro`、`layout.css`、`tokens.css`、`tokens.test.ts`、`tokens-usage.test.ts`、`pet-panel.test.ts`（或新守卫）、`consts.ts`（+ 可选 `consts.test.ts`；`docs/`）；`astro.config.mjs`/`package.json`/锁文件无 diff。
- [ ] I1、I2、I3 勾选项逐条截图（1280×900、768×1024/1024×900、375×812，亮/暗；含页底页脚让位、rail 粘连/目录内滚、inline 条、复制成功/失败、`/404` 短页）；设计师确认分享卡/横排条与页脚观感。
- [ ] 回归：REQ-002 分享三态/键盘/无第三方、站点数据/`/activity/`、ISSUE-001 目录、ISSUE-002 Hero/tint、ISSUE-003 桌宠面板与 `hover:none`/0.8×、ISSUE-004/005 等；原有用例不改处全过；零 pageerror。
- [ ] 文档工程师（非阻断）：README「文章底部分享与版权声明」改「分享卡在文章页右栏目录上方（≤1100 回到正文后横排条）；版权声明已移除；页底 240px 安全区已去掉，改为桌宠在页脚临近时让位（IntersectionObserver）」，同步 `ArticleEnd`→`ArticleShare` 目录说明。

### 口径确认（设计师 PR #10 评论 7834676851 已定稿）
- I1：≥1101 右栏统一 sticky rail（top 76 / max-height calc(100vh−100px) / gap 12），分享卡（240 满宽、padding 14×16、`--card`/`--border`/`--radius-card` 无阴影，标题「分享本文」.8rem/700/.06em，按钮满宽 208×36 胶囊，状态 .76rem，失败兜底卡内 8×10 `--radius-sm`）在上、目录在 rail 内 flex 滚动；≤1100 右栏隐藏、正文后评论前无卡横排分享条（margin-top 28、按钮 auto×36、error 兜底整行）；同一时间仅一份可见可操作、不重复 id；无目录标题时桌面 rail 仍显示分享卡。版权声明整块移除。**标题保留「分享本文」**（负责人「分享此页面」为描述位置；若负责人明确要改两字只改文案）。
- I2：footer `padding: 32px 0` + 删 `--pet-safe` 与媒体覆盖；`IntersectionObserver` 观察 footer（`rootMargin: '0px 0px 240px 0px'`、`threshold: 0`）→ `.pet-widget.is-yielding`（opacity 0 + translate 0 10px + pointer-events/inert + 焦点处理），离开恢复原态（不改 mode/localStorage；reduced-motion 瞬切）。
- I3：`consts.ts` 一处改 `1498690093@qq.com`。
