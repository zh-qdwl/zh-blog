---
id: TEST-ISSUE-001
title: ISSUE-001 修复项目检查发现的缺陷 · 测试计划与报告
status: draft
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机
来源引用:
  - docs/issues/ISSUE-001-check-fixes.md
---

# TEST-ISSUE-001 · ISSUE-001 测试计划

## 范围

ISSUE-001 的 13 条：A1–A7（视觉 / 响应式）、B1–B3（代码健康）、C1–C3（文档与门禁）。
判据 = `docs/issues/ISSUE-001-check-fixes.md`「修复方向与验收点」（架构师 9dfdd58 回写）与设计师 PR #2 口径；本计划各条已按该验收点同步（差异点见文末「口径同步」）。
不纳入：负责人工作区未提交的 Hero 底图调色改动与未跟踪的 `public/favicon.ico`。

## 修前基线（commit 5bd41f0，分支 fix/ISSUE-001-check-fixes，基于 origin/master 4408136）

- 环境：本机（worktree `E:/github/my-blog-wt/ISSUE-001`），Node v24.23.0 / npm 11.13.0
- `npm ci`：成功
- `npm test`：**8 个文件 / 147 通过 / 0 失败**（1.10s）
  - format 6 · home 10 · markdown 12 · contrast 14 · comments 19 · consts 19 · posts-core 28 · tokens 39
- `npm run build`：**通过，33 页**（2.91s）
- 缺陷基线（静态/计算核对，均与 issue 描述一致）：
  - A1：`src/pages/404.astro` 用 `background-clip:text` + `--brand`→`--brand-strong` 渐变；实测对比度亮色主题 **2.14:1 / 2.77:1**（对 `#ffffff`，大字号要求 ≥3:1），暗色 8.74 / 6.76。
  - A2：`src/styles/layout.css:429-433` 在 `@media (max-width:640px)` 把 `.category` 与 `.tag` 一起给了 `padding:5px 12px`。
  - A3：`SearchPanel.astro` 遮罩 `z-index:50`；`FloatingActions.astro:47` 为 80、`ModelWidget.astro:377` 为 90。
  - A4：`src/pages/blog/[...slug].astro` `.article-body` 固定 `padding:28px 32px`。
  - A5：同文件 `.article-wallpaper` 硬编码 `url('/labixiaoxin2.webp')`，且带 `filter:blur(0px); opacity:1`。
  - A6：`FriendLinks.astro` 用 `var(--bg-card, var(--bg))`，`tokens.css` 里无 `--bg-card`（只有 `--card`）。
  - A7：`.icon-btn` 36×36、移动端 `.fa-btn` 36px、`.tag` padding 5px 12px。
  - B1：`src/lib/social.ts` 自带一份 `RAW_SOCIAL_LINKS` 字面量，与 `consts.ts` 的 `SOCIAL` 两处；`Footer.astro:16-18` 仍手写 `SOCIAL.github/email/rss`，未用 `SOCIAL_LINKS`；`consts.test.ts` 无一致性断言。
  - B2：`ModelWidget.astro` 顶部 `const MODELS`（10 项对象）与客户端脚本里另一份 `const MODELS` 数组并存。
  - B3：`astro.config.mjs` 用 `readdirSync`（非递归）+ 文件名拼 `/blog/<slug>/`；`content.config.ts` 是递归 glob `**/*.{md,mdx}`。
  - C1：`README.md` 写 `'none'（当前）`（实际 `consts.ts` 为 `twikoo`）；路由清单缺 `/series`、`/series/[series]`、`/friends`；目录树缺 `src/scripts/`、`src/vendor/`、`docs/`。
  - C2：`my-blog-dev-team/roles/test-engineer.md` 写「`none` 是默认」；`vitest.config.ts` 注释提「产物断言」但无此脚本。
  - C3：`package.json` 无类型检查脚本，未装 `@astrojs/check`，无 `.github/` CI；`npx tsc --noEmit` 现状 7 条错误（`PostLike` 缺 `series?: string` 6 条 + `astro.config.mjs:42` 隐式 any 1 条）。

## 用例

前置说明：本项目**无独立验证环境**，改完直接在本机分支上验；`镜像:` / `环境:` 类为 0 条，`真人:` 类 0 条（全部可由测试工程师本机完成，无需负责人到场）。
「单测/静态」在分支提交后即可跑；「页面」类在 `npm run dev`（http://localhost:4321，亮/暗两套主题 + 375px / 640px / 桌面视口）用真浏览器看并截图留证。
**合入前统一复核**：`npm test`、`npm run build`、`npm run check`（C3 落地后）三件全过；A1–A7 的页面项 375px 与桌面、亮/暗各看一遍截图；`git status` 不出现 `dist/`；PR diff 不含负责人 WIP 4 文件 + `public/favicon.ico`。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| A1 | 404 大号数字对比度达标且被守卫拦住 | 无 | ① `npx vitest run src/styles/tokens.test.ts`：守卫扫 `background-clip: text` 块内的 `var(--x)` 令牌，阈值 `AA_LARGE = 3`，对 `--bg` 两套主题断言；自检应证明 `--brand` / `--brand-strong` 必红、`--link` / `--text` 必绿（旧写法可被拦住）；② 读 `src/pages/404.astro` 渐变为 `linear-gradient(135deg, var(--link), var(--text))`（保留 `background-clip:text`）；③ 用 `contrast.ts` 同一公式沿线逐点算：亮最低 ≥3（目标 5.93）/暗最低 ≥3（8.74）；④ `npm run dev` 访问不存在路由（如 `/not-found-probe`）触发 404，亮/暗主题各看一眼截图 | 守卫能拦 `--brand` 类高亮色、放行 `--link`/`--text`；亮/暗主题 404 数字实测均 ≥3:1（大字号 AA）；无裸色值（HC-1） | 待测 |
| A2 | 移动端纯文字 `.category` 不被加 chip padding | 无 | `npm run dev`，375px / 640px 视口：① 首页 / `/blog` 文章卡片的分类行；② 文章页顶部分类；③ 同屏看 `/tags` 的 `.tag` 与卡片里的 `.tag` | `layout.css:429-433` 已删 `.category,`；纯文字 `.category` 无 chip 内边距、卡片 head 行不被垫高；`.tag, .post-meta a` 保留 chip 外观；桌面无回归 | 待测 |
| A3 | 搜索遮罩盖住悬浮按钮与桌宠 | 无 | ① `grep -rn "z-index" src --include=*.astro --include=*.css`：`.overlay` 值严格大于 80 与 90（目标 100），且无其它固定层 ≥100；② `npm run dev` 滚到页面中部使 `.fa-btn` 出现、桌宠可见 → 打开搜索：看右下按钮/左下桌宠是否被遮罩盖住；控制台 `document.elementFromPoint(innerWidth-40, innerHeight-60)` 应命中 `#search-overlay` 内元素而非 `.fa-btn`；③ 点遮罩空白能关闭；Esc/关闭后按钮与桌宠恢复正常可点 | 遮罩位于最上层（100 > 90 > 80）；打开时按钮/桌宠不可交互、不可点穿；关闭后恢复，无按钮/桌宠显隐逻辑回归 | 待测 |
| A4 | 375px 文章页正文列留白合理 | 无 | `npm run dev` 375px 开文章页（如 `/blog/hello-world`）：① `getComputedStyle(document.querySelector('.article-body')).paddingLeft === '16px'`（≤640 规则 `padding: 20px 16px`）；② 正文文本宽 ≥300px、`document.documentElement.scrollWidth <= innerWidth`；③ 640px 同样生效；≥641px 视口仍 `28px 32px`；④ 代码块/表格/引用块在 375px 不溢出卡片 | 窄屏正文左右 16px、正文宽 ≥300px、无横向滚动；桌面 padding 不变；富内容不溢出 | 待测 |
| A5 | 壁纸路径单一来源、清掉无效声明、有源扫描守卫 | 无 | ① `grep -rn "labixiaoxin2.webp" src`：只命中 `src/consts.ts` 一处（`HERO_IMAGE`）；② 读 `[...slug].astro`：壁纸由 `HERO_IMAGE` 注入内联自定义属性 `--article-wallpaper:url('${HERO_IMAGE}')`，CSS 用 `var(--article-wallpaper)`，**不套 `HERO_FOCUS`/`HERO_TONE`**；`.article-wallpaper` 规则里不再有 `filter:` / `opacity:`；③ `npm test`：`consts.test.ts` 的源扫描守卫（递归扫 `src/**/*.astro`，任何文件正文不得出现 `HERO_IMAGE` 字面值，带自检）绿；反证：临时把字面量写回 `[...slug].astro` 跑 `npx vitest run src/consts.test.ts` 应红（测完还原）；④ `npm run build` 后文章页 HTML 的 `.article-wallpaper` 仍指向 `HERO_IMAGE` 值；`npm run dev` 文章页壁纸亮/暗各看一次；⑤ 反证：临时改 `consts.ts` 的 `HERO_IMAGE` 值，首页 Hero 与文章页壁纸同时换（测完还原） | 壁纸路径唯一来源 `consts.HERO_IMAGE`；无效声明已删；源扫描守卫生效并能拦回退；页面壁纸实际正常；改一处即两处生效 | 待测 |
| A6 | 友链卡用存在的令牌、暗色观感对齐、令牌引用守卫加严 | 无 | ① `grep -rn "bg-card" src` 0 命中；`grep -n "rgb(" src/components/FriendLinks.astro` 0 命中；② `FriendLinks.astro:69` 为 `var(--card)`、`:80` 为 `var(--shadow)`；③ `npx vitest run src/styles/tokens.test.ts`：带 fallback 的引用也要求 token 已定义（`--shiki-*` 白名单保留）；自检构造 `var(--no-such-token, red)` 必判失败；反证：把 `FriendLinks.astro:69` 临时改回旧写法应红（测完还原）；④ `npm run dev` 切暗色看 `/friends`：友链卡底是 `--card`（#111a2b）而非 `--bg`（#0b1220），hover 阴影用 `--shadow`；亮色也看一眼 | 无 `--bg-card` 残留、无裸色；暗色友链卡底/阴影与站内卡片一致；守卫不再放过带 fallback 的未定义令牌 | 待测 |
| A7 | 移动端触控目标 ≥40×40（设计师口径），桌面不变 | 无 | `npm run dev` 375px 控制台量：`[...document.querySelectorAll('.icon-btn, .fa-btn, .tag')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [e.className, Math.round(r.width), Math.round(r.height)]; })` —— 全部 `width ≥ 40 && height ≥ 40`；② 顶栏 375px 不换行/不溢出，相邻命中区不重叠（间距 ≥6px）；③ 桌面（>640px）：`.icon-btn` 仍 36×36、`.fa-btn` 仍 37×37、`.tag` 样式不变；④ `.tag-lg` 本期不动（若实测 <40×40 记下交设计师）；⑤ 看 `layout.css:425-428` 注释写的是实际值、无「约 40px」类约数；视觉排列不压叠截图交设计师确认 | `.icon-btn` 40×40、移动端 `.fa-btn` 40×40、`.tag` `min-height:40px + inline-flex` 居中；全部 ≥40×40；桌面尺寸不变；注释与实现一致 | 待测 |
| B1 | `SOCIAL` 单一数据源 + Footer 走 `SOCIAL_LINKS` + 一致性断言 | 无 | ① `grep -rn "1498690097@qq.com" src` 只命中 `src/consts.ts` 一处；② 读 `src/lib/social.ts`：`buildSocialLinks(social)` 从 `SOCIAL` 派生（顺序 GitHub/Gitee/掘金/CSDN/Email/RSS，email 非空拼 `mailto:`），不再有手抄 URL 字面量；③ 读 `Footer.astro` 消费 `SOCIAL_LINKS`（配 `isExternalHref` 决定 `target="_blank" rel="noopener"`），不直接读 `SOCIAL.*`；④ `npm test`：`consts.test.ts` 新断言（github/email `mailto:`/rss 与 `SOCIAL` 一致；`buildSocialLinks` 喂「新填 gitee、juejin 空」断言 gitee 出现、juejin 滤掉）绿；反证：临时改 `consts.SOCIAL.email` 跑 `src/consts.test.ts`，断言与实际链接跟着变（测完还原）；⑤ `npm run dev` 首页页脚与侧栏头像卡社交链接与修前一致（GitHub / Email / RSS） | `SOCIAL` 唯一来源；ProfileCard、Footer 消费同一份 `SOCIAL_LINKS`；一致性断言能拦住两处漂移；页面渲染无回归 | 待测 |
| B2 | `ModelWidget` 模型清单只留一份 | 无 | ① `grep -n "const MODELS" src/components/ModelWidget.astro` 只有 1 处（在 `<script>` 里），frontmatter 不再有 `MODELS`，其上有「只此一份」注释；② `npm run build` 过；③ `npm run dev` 点「换装」依次轮换 10 个看板娘，换猫 / 音效 / 显隐不回归；④ `npx tsc --noEmit`（C3 后 `npm run check`）不新增 `MODELS` 相关报错 | 只有一份生效清单、改一处即生效；切换器 10 个模型齐全、加载与交互无回归 | 待测 |
| B3 | `astro.config.mjs` 与 content loader 规则一致、lastmod 可单测 | 无 | ① `npx vitest run src/lib/lastmods.test.ts` 全绿，覆盖：顶层 `foo.md`→`/blog/foo/`；子目录 `foo/bar.md`→`/blog/foo/bar/`；`draft:true` 排除；`updatedDate` 胜 `pubDate`；带引号日期；无日期排除；目录不存在返回空 Map（「子目录」「递归」两条须在旧实现上会红）；② `astro.config.mjs` 不再有 `readdirSync` / `readFileSync` 的 frontmatter 正则解析（搬进 `src/lib/lastmods.ts`，递归 + id = 相对路径去扩展名）；③ `npm run build` 过，`dist/sitemap-0.xml` 现有 6 篇文章 URL 与 lastmod 与修前一致；④ 手工临时放 `src/content/blog/tmp-sub/t.md`（合法 frontmatter）→ build 产物出现 `/blog/tmp-sub/` 且带该篇 `<lastmod>`；测完删临时文件；⑤ `npx tsc --noEmit` 不再报 `astro.config.mjs:42` 隐式 any（C3 后以 `npm run check` 为准） | 目录递归 / id 规则与 glob loader 一致；lastmod 有单测覆盖；sitemap 现有 6 篇 lastmod 不变、嵌套文章也收录且 URL 正确；配置不再有类型错误 | 待测 |
| C1 | README 与现状一致 | 无 | 逐条 grep/打开 `README.md`：① `grep -n "none.*当前" README.md` 0 命中，所写当前 provider（`twikoo`，含 envId 表述）与 `src/consts.ts:159` 一致；② 页面路由清单与 `ls src/pages` 一一对应（`/series`、`/series/[series]`、`/friends` 在列），无漏无多；③ 目录树含 `src/scripts/`、`src/vendor/kurocat/`、`docs/`、`my-blog-dev-team/`；④ 列出的命令/文档链接都真实存在；⑤ 若 C3 已落地，README 命令块有 `npm run check` | README 与代码、路由、命令、脚本一致，无旧值、「当前」误标、漏项、死链 | 待测 |
| C2 | 项目层角色补充 / 配置注释与现状对齐 | 无 | ① `grep -rn "none.*是默认" my-blog-dev-team/` 0 命中；`roles/test-engineer.md` 写的 provider 现状 = `src/consts.ts:159`（`twikoo`，四档由 `COMMENTS.provider` 一行切，`none` 为零后端静态卡档）；② `grep -rn "产物断言" vitest.config.ts my-blog-dev-team/` 0 命中，`vitest.config.ts` 注释改为实际（`.astro` 靠 `npm run build` + `npm run dev` 预览验证；C3 后加 `npm run check`）；③ `roles/test-engineer.md`、`roles/product.md` 页面清单与 C1 新清单一致；④ 若 C3 落地：`project.md`、`roles/frontend-engineer.md`、`roles/test-engineer.md`、`CLAUDE.md`、`AGENTS.md` 的校验命令同步加 `npm run check`；⑤ 若动 `CLAUDE.md`/`AGENTS.md`：`diff CLAUDE.md AGENTS.md` 仅差互相指代那几行 | 仅改注释/文档；无旧 `none` 默认、无未兑现的「产物断言」；页面清单与 README 一致；校验命令四处同步 | 待测 |
| C3 | 类型检查门禁 `npm run check` 可跑（本期不建 CI） | 无 | ① `package.json` 有 `"check": "astro check"`，devDependencies 含 `@astrojs/check` 与显式 `typescript`，`package-lock.json` 同步；② `src/env.d.ts` 存在（`astro/client` 引用 + `window.loadlive2d` 声明）；③ `src/lib/posts-core.ts` 的 `PostLike` 含 `series?: string`；④ 干净安装后 `npm ci && npm run check` 退出码 0（0 error，warning 逐条记 PR 评论）；⑤ `npx tsc --noEmit` 无输出退出 0；⑥ `npm test` 不低于基线 147、`npm run build` 仍 33 页通过；⑦ `.github/` 仍不存在（CI 归负责人后续拍板） | `npm run check` 可从干净安装跑通并 0 error；`tsc --noEmit` 0 输出；测试与构建不回归；本期无 `.github/` CI | 待测 |

## 结果

> 编码完成后按轮次追加；每条结果记版本（分支 commit）。

- `npm test`：待编码后重跑（基线 147）
- `npm run build`：待编码后重跑（基线 33 页）
- `npm run check`：待 C3 落地后跑
- 页面检查：待编码后 `npm run dev` 逐条截图留证（A1–A7、B1/B2）

## 未覆盖 / 风险

- `.astro` 页面/组件无渲染层单测，页面类期望靠 `npm run build` + `npm run dev` 真浏览器截图留证（项目惯例）。
- 暗色主题、窄屏断点（375 / 640 / 641px）只能人工目测与量包围盒，断点边缘细节需设计师复核（A7 视觉排列）。
- A5 / A6 / B1 的反证需临时改动后还原，操作时注意 `git status` 最终干净；B3 临时文章目录测完删除。
- C3 的 warning 数量按 `npm run check` 实际输出记录；CI 是否建立由负责人后续决定，不在本 ISSUE 判据内。

## 口径同步（架构师 9dfdd58 / PR #2 评论）

- A1：设计口径采用 `tokens.test.ts` 扫 `background-clip: text` 块内令牌，`AA_LARGE = 3` 对 `--bg` 两套主题断言，自检 `--brand`/`--brand-strong` 红、`--link`/`--text` 绿；404 渐变为 `linear-gradient(135deg, var(--link), var(--text))`（亮最低 5.93 / 暗 8.74）。
- A5：新增 `consts.test.ts` 源扫描守卫（`src/**/*.astro` 不得出现 `HERO_IMAGE` 字面值）——用例「是否有断言壁纸来源」= 有。
- A7：口径 = 40×40，量 `.icon-btn`、移动端 `.fa-btn`、`.tag` 三类；`.tag-lg` 本期不动。
- C3：脚本名 `npm run check`（`astro check`），装 `@astrojs/check` + 显式 `typescript`；本期不建 CI，CI 归负责人后续拍板。
