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

负责人 REQ-002 上线后三条反馈的验收（ISSUE-006 I1 / I2 / I3）+ 设计师 I1/I2 视觉/交互口径（PR #10 评论 7834676851，已并入 T1/T3/T5/T6/T10）+ ISSUE 文档「修复方向与验收点」（架构师回填后以其为准核对；截至同步时该节尚空，已按设计师口径 + 负责人原话 + 修前实测立稿）：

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
- **口径同步状态**：设计师 I1/I2 口径（7834676851）已并入本计划（详见文末「口径同步记录」）；`docs/issues/ISSUE-006-share-blank-email.md`「修复方向与验收点」架构师截至本稿尚未回填，待其提交后在 PR #10 核对差异并按需再同步（I3 常量/文档旧值处理亦以架构师口径核对）。

## 用例

前置说明：本项目无独立验证环境；本机项在分支 worktree 用 `npm run dev` + 真 Chrome（Playwright）实测并截图留证；「线上复核」项前置为合入 master 后 Cloudflare Pages 自动部署完成（`环境:合入 master 后生产自动部署`）。
**向 DevOps 的环境需求：0 条**（本机验证 + 合入后自动部署，无需备环境/账号）。
**向负责人预告的真人项：0 条**（无登录/扫码/人工判断项；分享块在目录栏的位置与样式、底部留白视觉观感以设计师口径与截图确认）。
视口：桌面 1280×900，窄屏 375×812；亮/暗两套主题。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| T1 | I1 分享卡移到目录上方 + 响应式单份（设计师口径 7834676851） | 无 | **≥1101（1280×800/900）** `/blog/hello-world/`、`/blog/tmux-guide/` + 无目录标题文章：量 rail（如 `.article-rail`）样式 `position:sticky/top:76px/max-height:calc(100vh - 100px)/display:flex/flex-direction:column/gap:12px`；分享卡 rect 在 `nav.toc` 上方同栏（间距 12、`card.bottom <= toc.top`、不遮顶部 header），宽 240（`width:100%`）、`padding:14px 16px`、`--card` 底 / `--border` 边 / `--radius-card` / 无 `box-shadow`；标题「分享本文」`0.8rem/700/0.06em/--text-soft/0 0 12px 级`、无品牌竖杠；按钮满宽 208×36 胶囊（`--brand-soft` 底/`--brand` 边/`--link` 字、hover `--brand`+`--brand-ink`、success 实底+✓）、状态行下方 `0.76rem`；目录 `.toc` 改 `position:static; flex:0 1 auto; min-height:0; overflow-y:auto`（长目录内部滚、rail 吸顶 top 76）；无目录标题页右栏仍有分享卡无空白栏；滚到正文下方截图；**≤1100（含 375×812）**：右栏隐藏，`.prose` 后、Comments 前出现无卡横排分享条（`margin-top:28px; flex-wrap:wrap; gap:8px 10px`，按钮 auto×36 `padding:0 14px`，状态 0.8rem 可折行，失败兜底整行换行 `flex-basis:100%`、`--radius`/`--bg-soft`/`--border`）；同一时刻仅一份可见可操作、无重复 `id`（`copy-link`/`share-url` 不冲突）、Tab 无重复项；跨断点缩放后可接受从默认态开始 | 桌面：分享卡在 240px 右栏 sticky rail 最上、目录 12px 之下，卡片/按钮/状态/标题规格与口径一致，目录条目完整可点可跳、长目录只自身滚动；无目录文章仍有分享卡；375：横排分享条在正文后评论前，不溢出、折叠正常；两断点只显示一份、无重复 id、无重复 Tab；`#copyright`/版权声明不存在 | |
| T2 | I1 版权声明移除（DOM / 构建 / 源码） | 无 | 6 篇文章页（`/blog/hello-world/`、`tmux-guide`、`pocket-tools`、`gvm-go-version-manager`、`how-to-write-posts`、`deploy-on-cloudflare`）查 `#copyright` / `.copyright` / 「版权声明」/ 旧文案（写于…最初发表在… / 想转载？ / 欢迎非商业）是否存在；查 `dist/blog/*/index.html` 无 `版权声明`/`id="copyright"`；源码 `git grep -n "版权声明\|COPYRIGHT_REPOST_NOTE\|COPYRIGHT_ORIGINAL_NOTE\|formatCopyrightDate\|id=\"copyright\"" -- src` 核对 | 所有文章页与构建产物无版权声明块、无旧文案；版权相关模板/样式/常量已按架构师口径清理（若 `article-share.ts` 保留分享常量则不残留未用版权导出）；无空白占位 | |
| T3 | I1 分享「复制链接」交互不回归（桌面卡 208×36 / 窄屏 auto×36） | 无 | 1280 文章页（localhost 安全上下文，授予剪贴板）：查初始 idle 文案；点「复制链接」→ 剪贴板实际写入 `https://blog.zhgyx.dpdns.org/blog/<id>/`、success 态（已复制 / 链接已复制，可以去分享了 / icon 切换 / 实底 `--brand`+`--brand-ink`）约 2600ms 回 idle；连点重计时；mock clipboard 缺失与 `writeText` reject → error 态、状态行 `--text` 500、只读输入框在卡内（`margin-top:8px`、`--bg-soft`/`--border`/`--radius-sm`、input 宽 100%、mono 0.72rem）可见、聚焦全选、Ctrl+C 可手动复制、重试成功；Tab 到按钮焦点环可见、Enter/Space 触发；`role=status aria-live=polite`；网络无新增第三方分享域；375 窄屏同样跑成功与失败（横排条不溢出、error 折行） | 三态文案/计时/键盘/失败兜底全部与 REQ-002 定稿一致；208×36 与 auto×36 按钮均正确、卡内/横排均不溢出；零 pageerror | |
| T4 | I1/I2 目录与文章页结构回归 | 无 | 1280 文章页：点目录两条锚点，查 `location.hash`、目标标题滚动到视口内、标题不可被 sticky 头部完全遮挡；查 TOC 标题「目录」、aria-label、条目数/顺序与标题一致；查文章页顺序 `.prose` → `Comments` → related（有则）→ post-nav 仍正常；375×812 文章页打开（目录按现有规则隐藏/展示），查无横向滚动、分享块/目录无溢出 | 目录可点可跳、条目完整；评论区、相关、上下篇位置与行为不回归；375 无溢出、无横向滚动 | |
| T5 | I2 页脚恢复 `padding: 32px 0`、240px 空白消除（全站 1280 + 375） | 无 | 1280×900 对 6 篇文章 + `/`、`/blog/`、`/friends/`、`/activity/`、`/about/` 共 11 页量：`.site-footer` computed `padding-top/bottom`、footer 高、`.footer-inner` 底到文档底 gap、`scrollHeight` 与修前基线对比；核对 `@media (max-width:640px),(hover:none)` 恢复覆盖已删、`--pet-safe` 令牌及消费方已移除（`git grep -- '--pet-safe'` 0 命中，除非架构师另有保留决定）；滚到页底截图；375×812 同样 3 页核对仍 32px 且无横向滚动；亮/暗各一次 | 11 页 `.site-footer` `padding: 32px 0`、footer 高约 **57px**（原 297）、`footer-inner` 底到文档底 gap≈0（文档底即页脚底，不再有 240px 空白；滚动高度比基线减少约 240px 量级）；页脚内容完整可见；≤640 与触屏规则不再需要特判；375 无横向滚动 | |
| T6 | I2 桌宠页脚让位（IntersectionObserver 缓冲带 240px；防 ISSUE-003 回归） | 无 | 1280×900 鼠标环境：① 打开 `/blog/hello-world/`、`/`、`/friends/`、404 等短页：查 footer 观察 `rootMargin: '0px 0px 240px 0px'`、`threshold: 0`（或等价尺寸），首屏/滚到底时 `.pet-widget.is-yielding` 成立：`opacity:0`、`translate: 0 10px`、`pointer-events:none`、`inert`/不可 Tab 聚焦、桌面宠面板/桥/恢复胶囊整组一起淡出；若焦点原在桌宠内先退出；页脚各链接 rect 中心 `elementFromPoint` 命中链接自身（非 `#live2d-container`/`#pet-widget`），链接可点；② 向上滚到 footer 距视口底 >240px（及刚进入 <240px 边界）复核 `is-yielding` 移出、桌宠淡入恢复原位，hover/操作正常；③ 收起态（恢复胶囊）遇页脚让位后回滚仍恢复胶囊；④ 短页（404）初始即让位；⑤ `data-mode`/宠物选择/localStorage 无写入不改写；⑥ `prefers-reduced-motion: reduce` 下 `.pet-widget` 瞬时切换（transition none）；⑦ 375 与 `(hover:none)` 触屏仍无桌宠、无多余空白；⑧ 让位/恢复过程 opacity/translate transition 走 `--dur` | 滚近/进入页脚 240px 缓冲带前桌宠先让位（`is-yielding` 成立、不可点不可 Tab、焦点安全退出），页脚所有链接可见可点不被遮；离开缓冲带恢复原态（含收起胶囊/面板状态），不写 localStorage、不改 mode/宠物选择；短页初始让位；reduced-motion 瞬切；375/触屏无影响；桌宠既有 hover/键盘/收起恢复不回归 | |
| T7 | I2 其他底部空白来源排查 | 无 | 全站 11 页量 `document.documentElement.scrollHeight`、`body`/`main`/`.site-footer` 的 margin-bottom/padding-bottom、是否有空占位元素；暗色主题再核一次（背景空白非贴色造成）；滚动到底截亮/暗 | 无除页脚安全区外的额外底部空隙（margin/padding/空元素）；暗色下同样无可见空白带；footer 上边框与背景衔接正常 | |
| T8 | I3 邮箱常量与源码 | 无 | `git grep -n "1498690097" -- src` 0 命中；`git grep -n "1498690093" -- src` 核对仅在 `src/consts.ts` 常量处（`reminders/notes/README/角色补充` 等文档若有旧值，按架构师口径核对）；`npm test -- src/consts.test.ts`（或对应）通过；临时改 `SOCIAL.email` 反证相关断言会跟随（测完还原） | `src/consts.ts` 的 `SOCIAL.email === '1498690093@qq.com'`；`src/` 无 `1498690097`；单一数据源未被破坏，测试断言跟常量而非硬编码旧值 | |
| T9 | I3 全站 mailto 消费方跟随 | 无 | 打开 `/`、`/blog/hello-world/`、`/friends/`、`/guestbook/`、`/about/`：收集全部 `a[href^="mailto:"]`、页面 HTML 中 `1498690097` / `1498690093` 出现次数；核对页脚 Email、`ProfileCard` Email、`ContactCard`（带 subject）、`FriendApply`（`mailto:1498690093@qq.com?subject=友链申请`）、`ContactLinks`（留言页/关于页带 subject/body）全部指向新邮箱 | 所有页面所有 mailto 均为 `1498690093@qq.com`（带 query 的保持原 subject/body，仅邮箱替换）；页面 HTML 中 `1498690097` 0 命中、`1498690093` 出现于各对应链接；无断链/错编码 | |
| T10 | 触控/响应式/主题下受影响区块回归 | 无 | 375×812 与 320 宽（亮/暗）：首页/文章页/关于/友链：页脚 4 链接与社交链接 ≥40×40、无横向滚动；≤1100 分享横排条（正文后评论前）不溢出、按钮 ≥36 高、失败兜底 `flex-basis:100%` 卡不溢出；右栏 rail/目录隐藏；≥1101/≤1100 跨断点拖动后只一份可见；切亮/暗截图（交设计师确认）；新 CSS 走现有令牌无裸色值/无新令牌 | 窄屏相关区块无溢出、触控目标与既有规则一致、亮暗观感正常；断点切换只余一份分享且可操作 | |
| G-1 | 门禁与改动面（HC-1） | 无 | 分支上 `npm ci` → `npm test` / `npm run build` / `npm run check`；`git diff --name-only ab13700..HEAD` 核改动文件清单与架构师方案一致；对改动组件/样式扫裸色值（`#[0-9a-fA-F]{3,6}` / `rgb(`）；核 `tokens.css` / `astro.config.mjs` / `package.json` / 锁文件是否按方案未动；`tokens-usage.test.ts` 仍绿 | `npm test` 全过（原 229 + 新增/调整用例，具体数按实现）、`npm run build` **34 页**、`npm run check` 0 errors；改动面与方案一致；HC-1 无裸色值、无未经批准的新令牌；既有守卫绿 | |
| R-1 | 既有功能回归冒烟 | 无 | 1280 `/`：Hero、`.uptime` 295×46、站点一览 4 项、最新文章、侧栏；文章页 TOC/评论/相关/上下篇；`/activity/` 6 条与页脚入口；搜索开/Esc 关；桌宠 hover 面板；亮↔暗切换；`/blog/`、`/series/`、`/friends/`、`/guestbook/`、`/about/` 200；既有测试全过；零 pageerror | 既有功能/视觉无回归，无既有链接丢失或导航变化 | |
| G-2 | 合入后线上复核 | 环境:合入 master 后生产自动部署 | 合入 master 并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：文章页分享块在目录上方且无版权声明、页底无 240px 空白且页脚链接可点不被桌宠遮挡、页脚/关于/友链/留言 mailto 为 `1498690093@qq.com`、375 仍 32px、亮暗截图；记录结果 | 线上与本机轮结果一致，无回归 | 待合入后复核 |

## 未覆盖 / 风险

- **口径同步记录**：设计师 I1/I2 视觉/交互口径已于 2026-12-18 经 PR #10 评论 7834676851 发布并并入本计划（T1 / T3 / T5 / T6 / T10 已按口径改写：≥1101 sticky rail 240px 分享卡在目录上方 12px、≤1100 正文后评论前横排分享条、版权整块移除；`.site-footer` 恢复 `padding:32px 0`、删 `--pet-safe`；桌宠对 footer `IntersectionObserver` `rootMargin '0px 0px 240px 0px'` + `threshold 0` → `.pet-widget.is-yielding` 让位，清焦点、`inert`/不可 Tab、`data-mode`/localStorage 不改写、离开恢复、短页初始让位、reduced-motion 瞬切）。架构师「修复方向与验收点」如另有补充（例如 I2 的 observer 实现细节或 I3 文档旧值处理）待回填后再核对同步。
- T6 以真实滚动位置验证 `IntersectionObserver` 缓冲带（footer 距视口底 240px 边界、短页初始即让位、离开恢复）；若架构师实现参数与设计口径不同（如观察目标/阈值/尺寸写法），以架构师回填验收点为准补测。
- T1/T5 的数值（rail `<1101` 断点、卡片 240/208×36、footer 高约 57px）来自设计师口径与修前实测；实际实现若用不同结构（不改断点/规格）只核结果指标。
- I3 的文档/历史 plan 文档里仍有 `1498690097` 字样（`docs/superpowers/plans/2026-08-1*` 历史归档）——是否同步改文案由架构师口径决定，本计划以 `src/` 与渲染结果为准，不把历史归档当验收阻断项。
- 分享块移位后的视觉观感（与目录栏间距、亮暗）以设计师看截图确认，不写自动断言。
- 无独立验证环境：G-2 需合入后执行；合入前结论仅覆盖本机 + 构建产物。
