---
id: ISSUE-006
title: 文章页分享挪到目录上方并去掉版权声明 + 文章底部大片空白 + 联系邮箱更正
status: open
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
> **设计师口径**（分享块放到目录栏上方后的落位/样式、≤1100 目录隐藏时分享块去哪、I2 去掉空白后与桌宠的关系/页脚让位做法）在 PR #10 评论定；本页先给**可落地默认方案**。设计师口径不同时换方案/数值，**验收底线不变**：I1 分享块在桌面目录上方（`nav.toc` 之上）且复制成功/失败/键盘/a11y 零回归、版权声明从文章页移除；I2 240px 大片空白消失且页脚链接/版权不被桌宠挡住；I3 邮箱为 `1498690093@qq.com` 且所有 mailto 跟着变。
> 不纳入本 ISSUE：不改 `Toc.astro` 的目录视觉/滚动高亮逻辑（除必要布局包裹外不动组件本体）；不加分享 SDK/第三方请求；不改页脚链接集合（仍 4 个）；不改 Hero/桌宠其它行为。

### 总约束（三题都适用）

- 单仓 `my-blog`，分支 `fix/ISSUE-006-share-blank-email`，worktree `E:/github/my-blog-wt/ISSUE-006`；不 push `master`，别动主仓 `E:/github/my-blog`。
- 预计改动面：`src/components/ArticleShare.astro`（新，由 `ArticleEnd.astro` 精简改名）、**删除** `src/components/ArticleEnd.astro`、`src/lib/article-share.ts`、`src/lib/article-share.test.ts`、`src/pages/blog/[...slug].astro`、`src/layouts/BaseLayout.astro`、`src/styles/layout.css`、`src/styles/tokens.css`、`src/styles/tokens.test.ts`、`src/styles/tokens-usage.test.ts`（补守卫）、`src/consts.ts`、（可选）`src/consts.test.ts`；README 由文档工程师收尾（非阻断）。不改 `astro.config.mjs` / `package.json` / 依赖 / 其它组件。
- 门禁：`npm test`、`npm run build`（34 页）、`npm run check`（0 errors）全过；HC-1：新/改样式只用现有令牌、无裸色值；`tokens-usage.test.ts` 的 transition/border-radius 守卫继续绿。
- 分工：前端工程师编码 + 配套测试；设计师定分享块在目录栏的落位/样式与页脚避让口径并看截图；测试工程师修前基线 + 测试计划 + 验证；文档工程师同步 README（分享说明/版权声明的移除，非阻断）。

---

### I1 · 分享块挪到目录（TOC）上方；版权声明移除

**根因（已复核）**
- `ArticleEnd.astro` 同时渲染 `.share-row`（分享）与 `.copyright`（版权声明），在 `[...slug].astro` 中于 `.prose` 之后、`<Comments />` 之前（`:104`）。
- 目录是右栏 `<Toc slot="toc" headings={headings} />`（`[...slug].astro:67`），由 `BaseLayout.astro:88` 的 `slot name="toc"` 渲染在 `.page-grid.layout-toc` 第 2 列（`layout.css:30-32` `minmax(0,1fr) 240px`）；`.toc` 自身 `position: sticky; top: 76px`（`Toc.astro:50-60`）。
- 负责人：分享「放到目录上面」；版权声明目前不需要。

**修复方向（默认方案；分享样式落位由设计师 PR #10 口径可调）**
1. **组件拆分/改名**：`src/components/ArticleEnd.astro` → 新 `src/components/ArticleShare.astro`（只保留分享块）：
   - 根元素：`<section class="article-share" id="article-share" data-share-state="idle" data-share-url={shareUrl} aria-label="分享本文">`；内部保留 `.share-row > .share-main`（`.share-label` 分享本文 / `#copy-link` / `#copy-label` / `#share-status[role=status][aria-live=polite]`）与 `.share-fallback#share-fallback[hidden]`（`label` + `#share-url` readonly value=shareUrl）。
   - **删除整个 `.copyright#copyright` 块及全部 `.cp-*` 样式**；组件只 import `Post` 类型 + `buildArticleUrl`；不再 import `AUTHOR/SITE_TITLE` 与版权常量。
   - 状态选择器从 `.article-end[data-share-state='success']` 改为 `.article-share[data-share-state='success']`（error 同理）；脚本 `const root = document.getElementById('article-share')`，其余剪贴板逻辑（success 2.6s 复位/连点重计时、失败 fallback 显示+只读输入框 focus/select、无异常、`navigator.clipboard` 缺失/reject 兜底）**一行不改**。
   - 样式：分享块原有 `.share-*`/`.ico`/fallback 样式保留；去掉 `.article-end { margin-top:34px }` 与 `.copyright/.cp-*`；根 `.article-share` 在右栏 240px 宽内自适应（`.share-main` 已 `flex-wrap: wrap; gap:8px 10px`，240px 下 label+按钮可排一行或换行，`#share-fallback input { width:100% }` 不溢出）；不加背景/卡片除非设计师口径要求。沿用全部令牌（`--brand-soft/--brand/--brand-ink/--link/--text-soft/--border/--bg-soft/--card/--radius*/--dur-fast/--ease`）。
2. **挂载位置（`src/pages/blog/[...slug].astro`）**：
   - 删除 `import ArticleEnd` 与正文中的 `<ArticleEnd post={post} />`；`import ArticleShare from '../../components/ArticleShare.astro'`。
   - 把 `:67` 的 `<Toc slot="toc" headings={headings} />` 换成：
     ```astro
     <Fragment slot="toc">
       <ArticleShare post={post} />
       <Toc headings={headings} />
     </Fragment>
     ```
     （`ArticleShare` 在前 = 目录上方；`Toc` 去掉 `slot` 属性成为同一插槽内第二个子元素。）
3. **`BaseLayout.astro` 包裹 toc 插槽**：`:88` `{layout === 'toc' && <slot name="toc" />}` → 
   ```astro
   {layout === 'toc' && <div class="toc-side"><slot name="toc" /></div>}
   ```
   否则双根节点会变成网格第二行第三项。`layout.css` 加：
   ```css
   /* 文章右栏：分享块 + 目录；align-self: stretch 让 .toc-side 占满整行高度，
      内部 .toc 的 sticky top:76px 才能继续在整行范围内吸附（保持 ISSUE-001 前的目录粘性） */
   .toc-side { display: flex; flex-direction: column; gap: 16px; min-width: 0; align-self: stretch; }
   ```
   - `.toc` 的 sticky/max-height/overflow 样式与滚动高亮脚本不改（Toc.astro 本身零改动）；分享块在流顶部随页面滚走、目录到达 top:76 后照旧吸附。
   - `@media (max-width: 1100px)`（现有 `.layout-toc` 单列 + `.toc { display:none }` 保留）内加 `.toc-side { width: 100%; max-width: var(--maxw-prose); margin-inline: auto; }`：此时目录隐藏，分享块作为 `.toc-side` 唯一内容落在 `.page-main` 之后（单列第二行、文章/评论/上下篇之后），宽 ≤720 居中；若设计师口径改为隐藏或置正文上方，按其口径改并保持可用。
4. **`src/lib/article-share.ts`**：删除版权专用导出 `COPYRIGHT_ORIGINAL_NOTE` / `COPYRIGHT_REPOST_NOTE` / `formatCopyrightDate` / `formatCopyrightISO`；保留 `SHARE_TEXT` / `SHARE_RESET_MS` / `buildArticleUrl`；文件头注释改为分享专用。
5. **`src/lib/article-share.test.ts`**：删「版权声明日期与转载约定」describe（2 条）；保留 URL（3 条）+ SHARE_TEXT（2 条）。**补结构守卫**（同文件或新 `src/lib/article-share.test.ts` 内 fs 读取，带自检）：
   - `src/components/ArticleEnd.astro` 已不存在、`ArticleShare.astro` 存在且源码不含 `copyright` / `版权声明` / `COPYRIGHT_` / `formatCopyright`；
   - `[...slug].astro` 不 import `ArticleEnd`、import `ArticleShare`，且 `slot="toc"` 的 Fragment 内 `<'ArticleShare'` 出现在 `<'Toc'` 之前；正文中无 `<ArticleEnd`；
   - `article-share.ts` 不再导出 `COPYRIGHT_`/`formatCopyright`；
   - 自检：喂一段含 `<ArticleEnd` 或误序 `<Toc>` 在前的示例字符串必须判违规。

**验收点**
- [ ] **桌面（1280×900，亮/暗）文章页**（如 `/blog/hello-world/`）：右栏 `.toc-side` 内先 `.article-share` 后 `nav.toc`——`shareRect.top < tocRect.top` 且 `shareRect.bottom <= tocRect.top`（上方，不重叠；gap≈16）；share 在右栏（`rect.left >= page-main.right` 或右栏 x 区间）；`.article-share` 宽 ≤240 不横向溢出；`nav.toc` 仍可见、可点章节锚点、滚动后 `toc.getBoundingClientRect().top ≈ 76`（sticky 仍生效，滚动高亮逻辑正常）；分享块随页滚动不异常。
- [ ] 正文底部：`.prose` 后直接 `<Comments />`（DOM 顺序 `.prose` → `#comments`/Comments → `.related`（如有）→ `.post-nav`）；**无 `.article-end` / `#article-end` / `.copyright` / `#copyright` / 文本「版权声明」**（`document.querySelector('.copyright, #copyright, .article-end') === null`，页面可见文本不含「版权声明」「最初发表在」）。
- [ ] 分享功能在新位置零回归：`#copy-link` 点击 → 剪贴板写入 `https://blog.zhgyx.dpdns.org/blog/<id>/`、`data-share-state="success"`、label `已复制`、✓ 图标切换、status `链接已复制，可以去分享了`、2600ms 回 idle；mock 缺失/reject → error 态、status `复制失败，请手动复制下方链接`、`#share-fallback` 可见、`#share-url` readonly value=URL 且聚焦全选、可 Ctrl+C、无 pageerror、可重试成功；Tab 可达 `#copy-link`、`:focus-visible` 焦点环、`aria-label="复制本文链接"`、`#share-status[role=status][aria-live=polite]`；无第三方请求。
- [ ] 响应式：≥1101 见上；≤1100（768×1024、375×812，亮/暗）`nav.toc` 仍隐藏，`.article-share` 可见可复制（在文章末尾单列区域，宽 ≤720 居中）、无横向溢出；手机 `.share-fallback input` 不撑破面板；≤640 时 `.article-share` 内按钮仍 ≥40px 触控（沿用既有，未缩小）。
- [ ] `ArticleEnd.astro` 文件不存在；`article-share.ts` 无版权导出；`article-share.test.ts` 更新后通过 + 结构守卫绿 + 自检在（反证：临时把 `<Toc>` 放到 `<ArticleShare>` 前或恢复 `<ArticleEnd` 引用，守卫必红，测完还原）。

---

### I2 · 文章下面大片空白 → 去掉 240px 页脚安全区 + 替代防遮挡

**根因（已复核）**
- `layout.css:330-336` `.site-footer { padding: 32px 0 var(--pet-safe); }`，`tokens.css:101` `--pet-safe: 240px`（ISSUE-003 为固定桌宠在页尾留的安全区）；`layout.css:338-342` 在 `(max-width:640px), (hover:none)` 把它恢复 32。
- 结果：所有页面页脚内容下方固定多出 **208px**（240→32）空白；文章页尤明显（`hello-world` 实测 body scrollHeight 3557、footer bottom 空白 240）。
- **其它底部空白排查结论**（全 `padding-bottom/margin-bottom` 过一遍）：`main { padding: 32px 0 64px }`（`layout.css:11`）是内容↔页脚间统一的 64px 留白（全站一致、正常设计值，**保留**）；`.site-footer` 上/下 32px（保留）；`--pet-safe` 只被 `layout.css:333` 与 338-342 使用；无其它 200px+ 的底部留白来源（文章页 `.comments` 的 `min-height:190px` 是 Twikoo 加载占位，非本 ISSUE）。**结论：根因唯一 = `--pet-safe` 240px。**

**修复方向（默认：去掉 240 + 页脚内容横向让位；设计师口径可换"页脚可见时隐藏桌宠"等，底线不变）**
1. **去掉底部安全区**：
   - `src/styles/layout.css` `.site-footer`：`padding: 32px 0;`（删 `var(--pet-safe)` 与该注释）；删除 `@media (max-width: 640px), (hover: none) { .site-footer { padding-bottom: 32px; } }` 整块（已无必要）。
   - `src/styles/tokens.css`：删除 `--pet-safe: 240px` 及其注释（`:101` 附近）。
   - `src/styles/tokens.test.ts`：`describe('浮起表面（桌宠面板）令牌合同 · ISSUE-003')` 的用例 ①（`:764` 附近）标题去掉 `；--pet-safe 240px`，并删 `expect(lightRoot['--pet-safe']...).toBe('240px')`；改成反向守卫：`expect(lightRoot['--pet-safe'], '--pet-safe 已随 ISSUE-006 移出 tokens.css').toBeUndefined()`（自检：旧 token 存在必红）。
   - `src/styles/tokens-usage.test.ts`（或同既有源扫描风格）：补断言 `layout.css` 不含 `--pet-safe`、`.site-footer` 规则为 `padding: 32px 0;`（不含 `var(--pet-safe)`）；自检：旧片段 `padding: 32px 0 var(--pet-safe);` 必须判违规。
2. **页脚防桌宠遮挡（默认 CSS 横向让位，零空白）**：`.site-footer .footer-inner` 在桌宠可见的桌面/平板环境左侧留出桌宠宽度（`footer-inner` 本身带 `.page` 类的 `padding:0 20px`，选择器 `.site-footer .footer-inner` 权重 0,2,0 覆盖）：
   ```css
   /* I2：页脚底部不再留 240px 空白；改为给页脚内容左侧让位，避开固定桌宠（z90，left8，宽 160@641–960 / 200@≥961） */
   @media (min-width: 641px) and (hover: hover) {
     .site-footer .footer-inner { padding-left: 184px; }   /* 8 + 160(0.8×) + 16 */
   }
   @media (min-width: 961px) and (hover: hover) {
     .site-footer .footer-inner { padding-left: 224px; }   /* 8 + 200 + 16 */
   }
   ```
   - `≤640px` 或 `(hover:none)` 桌宠隐藏 → 规则不命中，页脚保持原 16px/20px 左右 padding。
   - 让位只加在 `.footer-inner`（`box-sizing: border-box`），页脚高度不增大、不产生底部空白；`footer-links/.footer-social` 仍 gap 16、换行不溢出；`padding-left` 让版权文字、链接、社交链接全部在桌宠矩形右侧（x ≥ 桌宠右缘 + 16）。
   - 若设计师口径改为「页脚进入视口时临时隐藏桌宠」（IntersectionObserver 给 `.pet-widget` 加隐藏态）或其它方案：按口径替换第 2 步，**验收底线不变**（滚到页底页脚链接/版权不被桌宠盖且可点、无 240px 空白、无新布局抖动）。
3. **滚动中段**：固定桌宠短暂掠过正文属 ISSUE-003 已接受口径，本 ISSUE 不扩大调整；页底页脚*内容*由横向让位保证不可被桌宠覆盖（桌宠在左侧空白区）。
4. 不改 `ModelWidget.astro`、不改桌宠尺寸/层级；不改 `main` 的 64px 等其它间距。

**验收点**
- [ ] `/blog/hello-world/` 1280×900：`getComputedStyle(document.querySelector('.site-footer')).paddingBottom === '32px'`、`paddingTop === '32px'`；`.site-footer` 内容区（`.footer-inner`）底边到页面底（footer 底）只有 32px 空白；`document.documentElement.scrollHeight` 相比修前减少约 **208px**（修前基线 3557 级）；页面底部无 240px 空段（`.footer-inner` bottom + 32 ≈ footer/section end，`footerRect.bottom === document.documentElement.scrollHeight` 或仅差 body 默认 0）。
- [ ] 1280×900 滚到页底：`.footer-inner` `paddingLeft === '224px'`；版权文字/`.footer-links a`/`.footer-social a` 的 `rect.left` 均 > `#pet-widget` rect.right（≥ +8px）——逐链接 `elementFromPoint(center)` 命中链接本身而非 `#live2d-container`/`#pet-widget`，点击「归档/分类/标签/网站动态/GitHub/RSS」正常；`footer-links` 4 链接与社交 3 链接仍一行/正常换行、无横向滚动（`scrollWidth <= innerWidth`）。
- [ ] 768×1024 桌面鼠标（`hover:hover`、非触屏）：滚到页底 `.footer-inner` `paddingLeft === '184px'`，页脚链接不被桌宠（0.8×，右缘 168）盖、可点；`768×1024` 触屏（`hover:none`）桌宠隐藏，`.footer-inner` 左 padding 仍 20px、无让位空白。
- [ ] 375×812：`.site-footer` padding-bottom 32、`.footer-inner` 左 padding 16px（`.page`），无横向溢出；底部无 240 空白（修前 ≤640 本来就是 32，应保持不变）。
- [ ] 全站各页（`/`、`/blog/`、`/activity/`、`/friends/`、`/about/`、`/404`）：`.site-footer` `padding-bottom: 32px`、无 `--pet-safe`；首页 Hero/侧栏/页脚位置正常；`tokens.css` 无 `--pet-safe`；`grep -rn "--pet-safe" src` 0 命中（含测试/注释）。
- [ ] `tokens.test.ts` / `tokens-usage.test.ts` 更新后的反向守卫与源扫描绿 + 自检（旧 `padding: 32px 0 var(--pet-safe)` 样本必红）；`npm test` 全过。
- [ ] 回归：页脚 4 链接（归档/分类/标签/网站动态）+ 社交 3 链接 + 版权行顺序/文案不变；页脚 40×40 触控（≤640）仍生效。

---

### I3 · 联系邮箱更正 `1498690093@qq.com`

**现状**：`src/consts.ts:96` `email: '1498690097@qq.com'`；全 `src/` 仅此一处（`grep -rn "1498690097" src` 只命中它）；消费方都经 `SOCIAL` 单一来源：`src/lib/social.ts`（派生 `mailto:`）、`Footer.astro`（经 `SOCIAL_LINKS`）、`ProfileCard.astro`、`ContactCard.astro:19`、`FriendApply.astro:38`、`comments/ContactLinks.astro:13`。

**修复方向**
- `src/consts.ts:96` 改 `email: '1498690093@qq.com',`（只改这一行；其它不动）。
- 不硬改其它文件（消费方全由 `SOCIAL.email`/`SOCIAL_LINKS` 派生；若 grep 发现别处硬编码旧邮箱一并按单一来源改为引用，但当前仅 consts 一处）。
- `src/consts.test.ts` 可补一条：`expect(SOCIAL.email).toBe('1498690093@qq.com')`（或格式+不等于旧值；同时可做 `SOCIAL_LINKS` 的 `mailto:1498690093@qq.com` 派生断言，证明传播链）；注意不要破坏既有「SOCIAL_LINKS 无空链接」等断言。

**验收点**
- [ ] `grep -rn "1498690097" src dist` **0 命中**；`grep -rn "1498690093@qq.com" src` 仅命中 `src/consts.ts`（+ 若加了测试则测试文件）；`src/lib/social.ts` 仍从 `SOCIAL.email` 派生 `mailto:1498690093@qq.com`。
- [ ] `npm run build` 后 `dist/**/*.html`：页脚/侧栏头像卡/`ContactCard`/友链申请/评论联系链接里的邮箱链接均为 `mailto:1498690093@qq.com`（旧地址 0 命中）；任意页页脚 `footer-social` Email 链接 `href="mailto:1498690093@qq.com"`；关于页/`FriendApply` 文案一致。
- [ ] `npm test`：`consts.test.ts` 既有 + 新增断言绿；`social.ts` 派生仍单一来源（无第二处邮箱字面量）。

---

### 合入前统一验收（测试工程师按此复核）
- [ ] 门禁：`npm test`（基线 17 文件 229 通过；`article-share.test.ts` 删 2 条版权用例 → 5 条 + 新增结构/页脚守卫（按实际条数），全过）、`npm run build` 34 页、`npm run check` 0 errors；HC-1 改动样式无裸色值；`tokens-usage.test.ts` 守卫绿。
- [ ] 改动面：`ArticleShare.astro`（新）、`ArticleEnd.astro`（删）、`article-share.ts/.test.ts`、`[...slug].astro`、`BaseLayout.astro`、`layout.css`、`tokens.css`、`tokens.test.ts`、`tokens-usage.test.ts`、`consts.ts`（+ 可选 `consts.test.ts`；`docs/`）；无其它源码/依赖改动。
- [ ] I1、I2、I3 勾选项逐条截图过（文章页 1280/768/375 亮暗、页脚底部、分享在目录上方、复制成功/失败、mailto）；设计师确认分享落位 + 页脚观感。
- [ ] 回归：REQ-002 分享成功/失败/键盘/aria-live/无第三方；ISSUE-001 目录粘性/滚动高亮、ISSUE-002 Hero/tint、ISSUE-003 桌宠面板/0.8×/hover:none 隐藏、ISSUE-004 Twikoo/表格/Hero 构图、ISSUE-005 uptime/skip-link 等均不受影响（原有用例不改处全过）。
- [ ] 文档工程师（非阻断）：README「文章底部分享与版权声明」一节更新为「分享块在文章页右栏目录上方；版权声明已移除；下方不再留 240px 页脚安全区，改页脚左让位避开桌宠」，以及目录结构/测试说明如有引用 `ArticleEnd`/`copyright` 一并更新。

### 给设计师的口径点（PR #10 评论定）
1. **I1 分享块样式/落位**：右栏 240px 内 `.article-share` 要不要卡片底/边框/内边距（默认沿用原分享行裸样式，无卡片）；`分享本文` 文案是否改「分享此页面」；`≤1100` 时 `.toc` 隐藏，分享块默认留在文章末尾单列（≤720 居中）还是隐藏/置正文上方？
2. **I2 页脚与桌宠**：默认 `.site-footer padding-bottom: 32px` 去掉 240px + `.footer-inner` 桌面左让位（641–960:184px / ≥961:224px）。是否接受该横向让位（版权/链接整体右移避让）？或选「页脚进入视口时临时隐藏桌宠」等其它口径（给出交互/样式即可，底线：无 240 空白、页脚链接可点不被挡）。
3. 以上任何口径调整请写进 PR #10 评论，我回写本页；未拍前前端按默认方案编码。
