---
id: TEST-ISSUE-006
title: ISSUE-006 分享挪到目录上方去版权声明 / 文章底部大片空白 / 联系邮箱更正 · 测试计划
status: draft
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
各仓 commit: my-blog@待研发提交（分支 fix/ISSUE-006-share-blank-email；基线 master ab13700 / 挂号 ac1bf49）
来源引用:
  - docs/issues/ISSUE-006-share-blank-email.md
  - 负责人 zhanghao 2026-12-18 反馈（PR #10 评论 7834560595）
---

# TEST-ISSUE-006 · ISSUE-006 测试计划

## 范围

负责人 REQ-002 上线后三条反馈的验收（ISSUE-006 I1 / I2 / I3）+ ISSUE 文档「修复方向与验收点」（架构师回填后以该节与设计师 PR #10 口径为准，本计划先按负责人原话与修前实测立稿，口径落定后同步）：

- **I1**：文章页「分享此页面/本文」移到目录（TOC）**上方**（目录栏内、目录条目之上）；**版权声明移除**（文章页不再有版权声明块）；分享复制链接交互不回归。
- **I2**：每个文章页（及全站）页脚下方 **240px 大片空白**消除，同时不把 ISSUE-003 的「桌宠压住页脚链接」问题带回来（具体方案：只在桌宠可见且真遮挡时留位 / 其它，待架构师 + 设计师定）。
- **I3**：联系邮箱由 `1498690097@qq.com` 改为 **`1498690093@qq.com`**，全站 mailto 消费方跟着变。

不测（超范围）：REQ-002 其它已通过能力（站点一览、`/activity/`、分享三态逻辑本身）除受影响处外不重测；不重写版式；不改评论系统/搜索/RSS。

## 修前基线（master ab13700 · 当前线上，worktree ac1bf49 基于 ab13700）

- 门禁基线（worktree `E:/github/my-blog-wt/ISSUE-006` @ `ac1bf49`，`npm ci` 成功）：`npm test` **17 文件 / 229 通过 / 0 失败** · `npm run build` **34 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- 线上测点（真 Chrome，只读；`~/.config/alma/scratch/issue006-baseline/baseline.json` + 3 张截图）：
  - **I1 现状** `/blog/hello-world/` 1280×900：`.article-end`（含「分享本文 / 复制链接 / 版权声明」全文）rect = `[93, 2585, 654, 187]`，位于 `.prose`（`[93, 315, 654, 2236]`）**之后**、`#comments` 之前；右栏 `nav.toc`（aria-label 目录）rect = `[980, 93, 240, 177]`，在文章正文右侧、与 `.article-end` 不同栏且 `.article-end` 不在目录上方。`#copyright` 存在。
  - **I2 现状**（1280×900）：`.site-footer` computed `padding-bottom: 240px`（`layout.css:333` `padding: 32px 0 var(--pet-safe)`，`tokens.css:101` `--pet-safe: 240px`）；`.footer-inner` 底部到文档底 **240px 空白**。11 个页面全部 240px：`/blog/hello-world/`（docH 3557）/ `tmux-guide`（14398）/ `pocket-tools`（7329）/ `gvm-go-version-manager`（11742）/ `how-to-write-posts`（4393）/ `deploy-on-cloudflare`（3155）/ `/`（2690）/ `/blog/`（1830）/ `/friends/`（1830）/ `/activity/`（1129）/ `/about/`（1877）；footer 高 297。375×812（≤640 已有规则 `padding-bottom: 32px`）：hello-world / tmux-guide / 首页均 32px、无空白、无横向滚动。
  - **I3 现状**：`src/consts.ts:96` `email: '1498690097@qq.com'`（`src/` 仅此 1 处命中）；线上 `mailto:1498690097@qq.com` 出现于页脚（全站）、`/about/`（页脚 + ContactCard + FriendApply 带 subject）、`/friends/`（页脚 + 友链申请 subject）、`/guestbook/`（页脚 + ContactLinks 带 subject）；页面 HTML 无 `1498690093`。
  - 证据截图：`I1-article-toc-top-1280.png`、`I1-article-end-bottom-1280.png`、`I2-article-bottom-gap-1280.png`。
- **口径待回填**：截至本稿，`docs/issues/ISSUE-006-share-blank-email.md`「修复方向与验收点」尚空、设计师落位/样式口径未发；测试工程师待架构师 / 设计师回填后同步本计划（尤其 T1 落位细节、T5/T6 的 I2 方案判据）。

## 用例

前置说明：本项目无独立验证环境；本机项在分支 worktree 用 `npm run dev` + 真 Chrome（Playwright）实测并截图留证；「线上复核」项前置为合入 master 后 Cloudflare Pages 自动部署完成（`环境:合入 master 后生产自动部署`）。
**向 DevOps 的环境需求：0 条**（本机验证 + 合入后自动部署，无需备环境/账号）。
**向负责人预告的真人项：0 条**（无登录/扫码/人工判断项；分享块在目录栏的位置与样式、底部留白视觉观感以设计师口径与截图确认）。
视口：桌面 1280×900，窄屏 375×812；亮/暗两套主题。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| T1 | I1 分享块移到目录上方（桌面） | 无 | 1280×900 打开 `/blog/hello-world/`、`/blog/tmux-guide/`（`.toc` 目录栏在右栏）：量 `nav.toc` 与分享块（`.article-end` 或新组件）rect；查分享块是否在**目录栏内、目录标题/条目之上**（同栏、`end.top <= toc.top` 且不重叠/不遮挡目录条目）；查分享块不再出现在 `.prose` 之后（文章正文底无原 `.article-end`）；滚到目录可见位置截图 | 分享块在目录栏内、目录上方可见（不叠字、不挤掉目录条目，目录仍完整可展开/可跳转）；正文末尾不再重复出现分享块；具体落位/样式符合设计师 PR #10 口径 | |
| T2 | I1 版权声明移除（DOM / 构建 / 源码） | 无 | 6 篇文章页（`/blog/hello-world/`、`tmux-guide`、`pocket-tools`、`gvm-go-version-manager`、`how-to-write-posts`、`deploy-on-cloudflare`）查 `#copyright` / `.copyright` / 「版权声明」/ 旧文案（写于…最初发表在… / 想转载？ / 欢迎非商业）是否存在；查 `dist/blog/*/index.html` 无 `版权声明`/`id="copyright"`；源码 `git grep -n "版权声明\|COPYRIGHT_REPOST_NOTE\|COPYRIGHT_ORIGINAL_NOTE\|formatCopyrightDate\|id=\"copyright\"" -- src` 核对 | 所有文章页与构建产物无版权声明块、无旧文案；版权相关模板/样式/常量已按架构师口径清理（若 `article-share.ts` 保留分享常量则不残留未用版权导出）；无空白占位 | |
| T3 | I1 分享「复制链接」交互不回归 | 无 | 1280 文章页（localhost 安全上下文，授予剪贴板）：查分享块初始态（idle 文案）；点「复制链接」→ 剪贴板实际写入 `https://blog.zhgyx.dpdns.org/blog/<id>/`、success 态（已复制 / 链接已复制，可以去分享了 / icon 切换 / 配色）约 2600ms 回 idle；连点重计时；mock clipboard 缺失与 `writeText` reject → error 态、只读输入框可见、聚焦全选、Ctrl+C 可手动复制、重试成功；Tab 到按钮焦点环可见、Enter/Space 触发；`role=status aria-live=polite`；网络无新增第三方分享域 | 三态文案/视觉/计时/键盘/失败兜底全部与 REQ-002 定稿一致，无回归；零 pageerror | |
| T4 | I1/I2 目录与文章页结构回归 | 无 | 1280 文章页：点目录两条锚点，查 `location.hash`、目标标题滚动到视口内、标题不可被 sticky 头部完全遮挡；查 TOC 标题「目录」、aria-label、条目数/顺序与标题一致；查文章页顺序 `.prose` → `Comments` → related（有则）→ post-nav 仍正常；375×812 文章页打开（目录按现有规则隐藏/展示），查无横向滚动、分享块/目录无溢出 | 目录可点可跳、条目完整；评论区、相关、上下篇位置与行为不回归；375 无溢出、无横向滚动 | |
| T5 | I2 页脚下方 240px 空白消除（全站 1280 + 375） | 无 | 1280×900 对 6 篇文章 + `/`、`/blog/`、`/friends/`、`/activity/`、`/about/` 共 11 页量：`.footer-inner` 底部到文档底 gap、`.site-footer` computed `padding-bottom`、footer rect、`scrollHeight` 与修前基线对比；滚到页底截图；375×812 同样 3 页核对仍为 32px 且无横向滚动；亮/暗各一次 | 11 页均不再出现 240px 大片空白（gap 落到架构师/设计师新口径，默认不超过原 32px 常规底距或方案允许值；文章页 `scrollHeight` 较基线减少约 208px 量级）；页脚文字完整可见；375 仍 32px、不退化 | |
| T6 | I2 底部留白与桌宠不遮挡页脚（防 ISSUE-003 回归） | 无 | 1280×900（鼠标环境，桌宠可见）打开 `/blog/hello-world/`、`/`、`/friends/`：滚到页底，对页脚每个链接（归档 / 分类 / 标签 / 网站动态 / GitHub / Email / RSS）取 rect 中心做 `document.elementFromPoint`，查命中自身或子元素、未被 `#pet-widget`/`.pet-stage-wrap` 覆盖；点一两个页脚链接确认可点；若方案为「仅在会被挡时补位/按滚动状态处理」，再在中间滚动位置与页底分别量并断言；同时照旧测桌宠操作（hover 出面板、点收起出现恢复胶囊、刷新保持）与 375/触屏无桌宠无多余空白 | 页底所有页脚链接可见且可点，不被桌宠遮挡（`elementFromPoint` 命中链接自身）；同一时刻页面没有 240px 无意义空白；桌宠既有行为不回归；375/触屏保持无桌宠 + 32px 底距；判据以架构师/设计师最终方案为准 | |
| T7 | I2 其他底部空白来源排查 | 无 | 全站 11 页量 `document.documentElement.scrollHeight`、`body`/`main`/`.site-footer` 的 margin-bottom/padding-bottom、是否有空占位元素；暗色主题再核一次（背景空白非贴色造成）；滚动到底截亮/暗 | 无除页脚安全区外的额外底部空隙（margin/padding/空元素）；暗色下同样无可见空白带；footer 上边框与背景衔接正常 | |
| T8 | I3 邮箱常量与源码 | 无 | `git grep -n "1498690097" -- src` 0 命中；`git grep -n "1498690093" -- src` 核对仅在 `src/consts.ts` 常量处（`reminders/notes/README/角色补充` 等文档若有旧值，按架构师口径核对）；`npm test -- src/consts.test.ts`（或对应）通过；临时改 `SOCIAL.email` 反证相关断言会跟随（测完还原） | `src/consts.ts` 的 `SOCIAL.email === '1498690093@qq.com'`；`src/` 无 `1498690097`；单一数据源未被破坏，测试断言跟常量而非硬编码旧值 | |
| T9 | I3 全站 mailto 消费方跟随 | 无 | 打开 `/`、`/blog/hello-world/`、`/friends/`、`/guestbook/`、`/about/`：收集全部 `a[href^="mailto:"]`、页面 HTML 中 `1498690097` / `1498690093` 出现次数；核对页脚 Email、`ProfileCard` Email、`ContactCard`（带 subject）、`FriendApply`（`mailto:1498690093@qq.com?subject=友链申请`）、`ContactLinks`（留言页/关于页带 subject/body）全部指向新邮箱 | 所有页面所有 mailto 均为 `1498690093@qq.com`（带 query 的保持原 subject/body，仅邮箱替换）；页面 HTML 中 `1498690097` 0 命中、`1498690093` 出现于各对应链接；无断链/错编码 | |
| T10 | 触控/响应式/主题下受影响区块回归 | 无 | 375×812（亮/暗）：首页/文章页/关于/友链：页脚 4 链接与社交链接 ≥40×40、无横向滚动；分享块（在新位置）不溢出、按钮可达 ≥36 高；目录隐藏规则不变；切亮/暗看页面观感截图（交设计师确认） | 375 下相关区块无溢出、触控目标与既有规则一致、亮暗配色正常（无裸色值/新令牌外溢） | |
| G-1 | 门禁与改动面（HC-1） | 无 | 分支上 `npm ci` → `npm test` / `npm run build` / `npm run check`；`git diff --name-only ab13700..HEAD` 核改动文件清单与架构师方案一致；对改动组件/样式扫裸色值（`#[0-9a-fA-F]{3,6}` / `rgb(`）；核 `tokens.css` / `astro.config.mjs` / `package.json` / 锁文件是否按方案未动；`tokens-usage.test.ts` 仍绿 | `npm test` 全过（原 229 + 新增/调整用例，具体数按实现）、`npm run build` **34 页**、`npm run check` 0 errors；改动面与方案一致；HC-1 无裸色值、无未经批准的新令牌；既有守卫绿 | |
| R-1 | 既有功能回归冒烟 | 无 | 1280 `/`：Hero、`.uptime` 295×46、站点一览 4 项、最新文章、侧栏；文章页 TOC/评论/相关/上下篇；`/activity/` 6 条与页脚入口；搜索开/Esc 关；桌宠 hover 面板；亮↔暗切换；`/blog/`、`/series/`、`/friends/`、`/guestbook/`、`/about/` 200；既有测试全过；零 pageerror | 既有功能/视觉无回归，无既有链接丢失或导航变化 | |
| G-2 | 合入后线上复核 | 环境:合入 master 后生产自动部署 | 合入 master 并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：文章页分享块在目录上方且无版权声明、页底无 240px 空白且页脚链接可点不被桌宠遮挡、页脚/关于/友链/留言 mailto 为 `1498690093@qq.com`、375 仍 32px、亮暗截图；记录结果 | 线上与本机轮结果一致，无回归 | 待合入后复核 |

## 未覆盖 / 风险

- **口径未定**：截至立稿，架构师尚未回填 ISSUE-006「修复方向与验收点」、设计师未发分享块落位/样式与 I2 方案口径；T1 的具体位置（例如目录栏顶部还是文章头部右栏）、T5/T6 的 I2 新方案判据（是否采用按需补位、目标 gap 数值）需在口径落地后同步修正本计划再发「测试计划已同步」。
- T6 的 `elementFromPoint` 只覆盖页底静止状态；若新方案依赖滚动位置/可见性动态留位，还需按方案补测中间滚动位置与首屏。
- I3 的文档/历史 plan 文档里仍有 `1498690097` 字样（`docs/superpowers/plans/2026-08-1*` 历史归档）——是否同步改文案由架构师口径决定，本计划以 `src/` 与渲染结果为准，不把历史归档当验收阻断项。
- 分享块移位后的视觉观感（与目录栏间距、亮暗）以设计师看截图确认，不写自动断言。
- 无独立验证环境：G-2 需合入后执行；合入前结论仅覆盖本机 + 构建产物。
