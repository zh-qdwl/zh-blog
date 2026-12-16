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
判据 = `docs/issues/ISSUE-001-check-fixes.md`「修复方向与验收点」（架构师回写后逐条对齐）与本计划「期望」栏；设计师在 PR #2 定的视觉口径（A1 / A5 / A7）用于核对具体数值。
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
  - C3：`package.json` 无类型检查脚本，未装 `@astrojs/check`，无 `.github/` CI。

## 用例

前置说明：本项目**无独立验证环境**，改完直接在本机分支上验；`镜像:` / `环境:` 类为 0 条，`真人:` 类 0 条（全部可由测试工程师本机完成，无需负责人到场）。
「第 2 步」类单测/静态断言在分支提交后即可跑；「第 3 步」页面类在 `npm run dev`（http://localhost:4321，附亮/暗两套主题 + 375px / 640px / 桌面视口）用真浏览器看并截图留证。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| A1 | 404 大号数字对比度达标且被守卫拦住 | 无 | ① `npm test` 看 `tokens.test.ts` 新增/扩写的守卫：对 `background-clip:text` + 渐变（或任何「不透明字形用 `--brand` 类高亮色」）的写法应能报红；② `npm run dev` 访问不存在路由（如 `/not-found-probe`）触发 404，亮/暗主题各看一次；③ 用 `contrast.ts` 同一套公式核算 404 实际前/背景色，亮色 ≥3:1（大字号 AA） | ① 守卫能拦住修前写法（可用旧写法反证）；② 亮/暗主题数字清晰可读；③ 实测两套主题均 ≥3:1，且无裸色值（HC-1） | 待测 |
| A2 | 移动端纯文字 `.category` 不被加 chip padding | 无 | `npm run dev`，375px/640px 视口：① 首页/`/blog` 文章卡片的分类行；② 文章页顶部分类；③ 同屏看 `/tags` 的 `.tag` 与卡片里的 `.tag` | `.category` 纯文字无左右 12px 叠加内边距、卡片 head 行不再被垫高；`.tag` 的 chip 外观保持不变；桌面视口无回归 | 待测 |
| A3 | 搜索遮罩盖住悬浮按钮与桌宠 | 无 | `npm run dev`，滚动到页面下方使 `.fa-btn` 出现、桌宠可见 → 点开搜索遮罩 → ① 看遮罩与按钮/桌宠谁在上；② 在按钮/桌宠原位置点击，看是否命中遮罩（或搜索面板）；③ 按 Esc / 关闭遮罩后按钮与桌宠恢复正常可点 | 搜索遮罩打开时位于最上层（或按钮/桌宠被遮且不可交互）；关闭后恢复，无点击穿透 | 待测 |
| A4 | 375px 文章页正文列留白合理 | 无 | `npm run dev` 开任一文章页（如 `/blog/hello-world`），375px 视口量 `.article-body` 宽度与左右内边距、页面是否横向滚动 | 窄屏正文列左右内边距收紧到项目认可值（约 16px 级，按架构师/设计师口径），正文可读宽度明显增大，无横向溢出；≥641px 的 `28px 32px` 等桌面规则不变 | 待测 |
| A5 | 壁纸路径单一来源、清掉无效声明 | 无 | ① 读 `src/pages/blog/[...slug].astro` 不再出现硬编码 `/labixiaoxin2.webp`，且无 `filter:blur(0px)` / `opacity:1` 这类无效声明；② 看 `npm test` 是否有断言壁纸来源与 `HERO_IMAGE`/令牌一致；③ `npm run build` + 浏览器看文章页壁纸仍正常显示 | 路径来自单一来源（与 `HERO_IMAGE` 对齐或走令牌）；改一处就生效；无效声明已删；页面壁纸不丢（HC-1 仍守） | 待测 |
| A6 | 友链卡用存在的令牌、暗色观感对齐 | 无 | ① `npm test`（`tokens.test.ts` 的 `var(--x)` 引用扫描应不再有 `--bg-card` 缺失）；② `npm run dev` 开 `/friends`，亮/暗两套主题看友链卡底色与阴影；③ 代码里无硬编码阴影值 | `FriendLinks.astro` 使用 `--card` 等已存在令牌，无 `--bg-card` 引用、无裸色/裸阴影；暗色主题下友链卡底与站内卡片观感一致 | 待测 |
| A7 | 移动端触控目标达到项目认可尺寸 | 无 | 待设计师在 PR #2 给口径（目标最小尺寸）后：`npm run dev` 375px 视口用浏览器量 `.icon-btn`、移动端 `.fa-btn`、`.tag` 的实际包围盒（宽高），点按时确认不互相挤压/不挡正文 | 三者可视尺寸/命中区域达到口径（如 ≥40px 或 44px），布局不溢出；桌面尺寸不被无故放大 | 待测 |
| B1 | `SOCIAL` 单一数据源 + Footer 走 `SOCIAL_LINKS` + 一致性断言 | 无 | ① 读 `src/lib/social.ts`：`SOCIAL_LINKS` 从 `consts.SOCIAL` 派生或只留一处；② 读 `Footer.astro` 不再手写 `SOCIAL.github/email/rss`；③ `npm test` 看 `consts.test.ts` 有一致性断言；④ 反证：临时把 `consts.SOCIAL.github` 改一个可识别值，看 `SOCIAL_LINKS`/页面产出是否跟着变（改完还原） | `consts.SOCIAL` 是唯一来源；`ProfileCard`、`Footer`（及 Hero 若引用）消费同一份 `SOCIAL_LINKS`；测试能在两处不一致时报红 | 待测 |
| B2 | `ModelWidget` 模型清单只留一份 | 无 | ① 读 `ModelWidget.astro`：只有一份生效的模型清单，另一份已删或从同一来源派生；② `npm test` 有断言（若有补充）；③ `npm run dev` 打开桌宠切换器，列表 10 个模型齐全、切换后 Live2D 皮肤正常加载 | 只有单一清单、增删一处即生效；切换器与加载行为无回归 | 待测 |
| B3 | `astro.config.mjs` 与 content loader 规则一致、可单测 | 无 | ① 读 `astro.config.mjs`：递归遍历 `src/content/blog`（含子目录、`.md/.mdx`），slug/id 规则与 `content.config.ts`/`post.id` 一致，lastmod 提取抽成可测纯函数；② `npm test` 跑该函数单测（含嵌套文章、draft 跳过、updatedDate 优先）；③ `npm run build` 后核 `dist/sitemap-0.xml` 中文章 URL 与 lastmod：普通文章取 `updatedDate??pubDate`，嵌套目录文章也收录且 URL 与页面实际路由一致 | 目录规则/ id 规则与 loader 一致；lastmod 有单测覆盖；sitemap 中文章 lastmod 正确，无漏、无错配 URL | 待测 |
| C1 | README 与现状一致 | 无 | 逐条 grep/打开：`README.md` ① 评论 provider 当前值与 `consts.ts` 的 `COMMENTS.provider` 一致（现为 `twikoo`）；② 路由清单含 `/series`、`/series/[series]`、`/friends`（与 `src/pages/` 全量路由对照）；③ 目录树含 `src/scripts/`、`src/vendor/`、`docs/`；④ 列出的命令/文档链接都真实存在 | README 描述与实际代码/路由/命令一致，无残留旧值、无死链 | 待测 |
| C2 | 项目层角色补充 / 配置注释与现状对齐 | 无 | ① 读 `my-blog-dev-team/roles/test-engineer.md`（及其他被点的项目层文件）：不再说 `none` 是默认，与 `COMMENTS.provider` 现状一致；② 读 `vitest.config.ts` 注释：与实际门禁一致（不再提不存在的「产物断言」脚本，或该脚本真的存在并被 README/脚本引用）；③ `git grep -n "none"` 复核无同类残留 | 两处文字均与当前实际一致，不含未兑现的承诺 | 待测 |
| C3 | 类型检查门禁可跑 | 无 | ① `package.json` 有类型检查脚本（按架构师/负责人定的脚本名与工具，如 `@astrojs/check` + `astro check`）且依赖已入 `package.json`/锁文件；② `npm ci && npm run <check>` 全过；③ 若负责人同意加 CI（`.github/`），核 CI 配置存在且步骤与本机脚本一致 | 类型检查脚本可在本机干净安装后跑通并全过；CI 是否纳入按负责人拍板，未拍的只记「脚本已可跑」 | 待测 |

## 结果

> 编码完成后按轮次追加；每条结果记版本（分支 commit）。

- `npm test`：待编码后重跑
- `npm run build`：待编码后重跑
- 页面检查：待编码后 `npm run dev` 逐条截图留证（A1–A7、B1/B2）
- 类型检查（C3）：待实现后跑

## 未覆盖 / 风险

- `.astro` 页面/组件无渲染层单测，页面类期望靠 `npm run build` + `npm run dev` 真浏览器截图留证（项目惯例）。
- 暗色主题与窄屏断点只能人工目测/量包围盒，不排除断点边缘（641px、640px）细节需设计师复核。
- C3 的脚本名、是否加 CI，以及 A1 守卫的具体写法、A7 的目标尺寸，待架构师/设计师口径落定后在本文件同步。
