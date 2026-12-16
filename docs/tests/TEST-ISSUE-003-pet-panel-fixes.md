---
id: TEST-ISSUE-003
title: ISSUE-003 桌宠面板焦点保持/侧栏遮挡/hover 与平板策略 · 测试计划与报告
status: draft
owner: 测试工程师
涉及: [my-blog]
负责人: zhanghao
环境: 本机 + 合入后生产地址（https://blog.zhgyx.dpdns.org/）
来源引用:
  - docs/issues/ISSUE-003-pet-panel-fixes.md
---

# TEST-ISSUE-003 · ISSUE-003 测试计划

## 范围

ISSUE-003 的：**P1-a** 鼠标点面板按钮后移出不收起（`:focus-within` 粘住）；**P1-b** 桌宠压侧栏「分类」卡 / 文章内容、768 平板；**P2** 暗色面板边界 / hover-intent 延迟 / 无 hover 触屏策略；**P3**（若验收点纳入）面板高度 / 悬停本体反馈 / `#pet-current` aria-live。
判据 = `docs/issues/ISSUE-003-pet-panel-fixes.md`「修复方向与验收点」（架构师待回写）+ 设计师在 PR #6 的平板策略/面板边界/延迟口径。
回归基线：REQ-001 已验收行为（右侧面板 142px、gap 10、底对齐、切换/操作/收起恢复/记忆/Tab/375 隐藏）不能退步。

## 修前基线（分支 fix/ISSUE-003-pet-panel-fixes @ b39a317，基于 master 8134b4b）

- 环境：本机 worktree `E:/github/my-blog-wt/ISSUE-003`，Node v24.23.0 / npm 11.13.0；`npm ci` 成功。
- 门禁：`npm test` **10 文件 / 170 通过 / 0 失败** · `npm run build` **33 页** · `npm run check` **0 errors / 0 warnings / 8 hints**。
- 线上复现（生产 https://blog.zhgyx.dpdns.org/，master 8134b4b；证据 `~/.config/alma/scratch/issue003-baseline/`）：
  - **P1-a**：悬停桌宠 → 点 `#ms-refresh` → 鼠标移到 (800,300) 等 600ms：`hover=false`、`focus-within=true`、`activeElement=#ms-refresh`、`:focus-visible=false`，但 `.pet-panel` `opacity:1`、`pointer-events:auto`（面板一直盖着）。截图 `P1a-after-click-mouseout.png`。
  - **P1-b**：1280×900 `/blog/`：侧栏「分类」卡 rect `[60,560,260,239]` 与桌宠视觉盒 `[8,704,135,180]` 重叠；在重叠区域取点 (100,717) / (100,758) / (110,760) / (90,740) 的 `elementFromPoint` 命中 `#live2d-container`（桌宠 canvas），不是下面的分类链接（「随笔」「项目」文字被挡）。截图 `P1b-blog-1280x900.png`。768×1024 触屏（`hasTouch`）：`(hover: none)` 命中、`(pointer: coarse)` 命中，`#pet-widget` 仍 `display:block`、无 hover 入口。截图 `P1b-blog-768x1024.png`、`P2-tablet-768.png`。
  - **P2**：暗色面板 `background: rgb(17,26,43)`、`border-color: rgb(31,42,61)`（面板与边框低对比、边界弱，设计师实测 1.21:1）；`transition-duration: 0.22s`，悬停无 intent 延迟（鼠标移到桌宠即开始展开）。截图 `P2-dark-panel.png`。

## 用例

前置说明：本项目无独立镜像/容器部署；页面项在本机分支 worktree 用 `npm run dev` 真 Chrome 实测并截图（亮/暗、1280×900、768×1024、375×812）；线上复核前置为合入 master 后 Cloudflare Pages 自动部署完成。
**向 DevOps 的环境需求：0 条**；**向负责人预告的真人陪测项：0 条**（暗色边界 / 延迟 / 平板策略以设计师口径 + 截图确认为准）。

| # | 用例 | 前置 | 步骤 | 期望 | 结果 |
|---|---|---|---|---|---|
| P1A-1 | 鼠标点击面板按钮后移出不粘住（P1-a） | 无 | 1280×900 首页/文章页：悬停桌宠 → 依次点 `#ms-refresh`、`#ms-skin`、`#pet-kuro`、`#kuro-skin`、`#kuro-sound` 等（含切桌宠后）→ 鼠标移到 (800,300)，等过渡（~500ms）：查 `.pet-panel` computed opacity / pointer-events、`#pet-widget` 的 `:hover` / `:focus-within`、`document.activeElement`、`:focus-visible` | 点击后面板按钮操作照常生效；鼠标移出后 `.pet-panel` 回到隐藏（按验收口径：opacity 0 / pointer-events none，过渡完成后）；不再因鼠标点击留下的焦点（`:focus-within` 非 `:focus-visible`）把面板粘住 | 待测 |
| P1A-2 | 收起恢复后不粘住 + 键盘聚焦仍能展开（P1-a） | 无 | ① 悬停 → 点 `#ms-toggle` 收起（焦点按现状到 `#pet-restore`）→ 点 `#pet-restore` 恢复 → 鼠标移到 (800,300) 等过渡，查面板是否隐藏/焦点状态；② 键盘：鼠标不在桌宠上，用 Tab 聚焦到面板按钮（`:focus-visible`）→ 面板是否展开；再 Tab/Shift+Tab 移出或 blur → 面板收起 | 点「叫回桌宠」后鼠标移出面板不粘住（不因程序转移的焦点常开）；键盘 Tab 进入（`:focus-visible`）时面板仍按设计展开、键盘可用；焦点离开即收起；焦点环正常 | 待测 |
| P1A-3 | 焦点/展开条件的回归断言或守卫（P1-a） | 无 | 按架构师验收点：查是否新增静态/单测断言（如 `scoped-styles.test.ts` / 新增测试）能拦住「用普通 `:focus-within` 当展开条件」或锁住约定写法；有则跑 `npm test` 并做反证（旧写法/旧片段必须红，自检在）；无则按验收点原文核对 | 新增断言存在且有效（对旧写法敏感、带自检），不误伤其他组件；`npm test` 全绿 | 待测 |
| P1B-1 | 1280 侧栏页不再遮挡「分类」卡/可交互内容（P1-b） | 无 | 1280×900 打开 `/blog/`、`/tags/`、`/categories/`、`/archive/`、`/series/`：量桌宠视觉盒与侧栏「分类」卡（及其他 sidebar widget 链接）是否重叠；在重叠候选点做 `elementFromPoint` 应命中链接/文字而非 `#pet-widget`；实际点击分类链接可跳转；亮/暗各看并截图 | 侧栏「分类」卡及侧栏链接/文字不再被桌宠遮挡（重叠为 0，或口径允许的避让方案生效）；可点击正常跳转；桌面其余区域无新遮挡 | 待测 |
| P1B-2 | 文章页 / 表格 / 正文不被桌宠遮挡（P1-b） | 无 | 1280×900 打开文章页（含表格/代码块的文章，如 `/blog/tmux-guide/`、`/blog/pocket-tools/`）滚动到中下部：量桌宠视觉盒与 `.article-body` / 表格 / 正文可读区域是否重叠、在重叠点 `elementFromPoint` 命中什么；检查无横向溢出、无新遮挡 | 桌宠不再压正文文字/表格/可交互元素（按验收口径）；不影响阅读与选择；亮/暗正常 | 待测 |
| P1B-3 | 768 平板（`hover:none`）策略（P1-b / P2） | 无 | 模拟 768×1024 触屏（`hasTouch`、`(hover: none)` 命中）：按设计师口径核对——若口径是隐藏：`#pet-widget` `display:none`（含桌宠/面板/恢复胶囊）；若是点按开合：点桌宠/按钮能开合面板、点外部关闭、不再常驻遮挡；同时看 641–768 宽桌面鼠标（`hover:hover`）不受误伤 | 768 `hover:none` 行为与设计师口径一致：不出现无法操作、常驻遮挡的桌宠；点按方案可正常开合；桌面鼠标端行为不变 | 待测 |
| P2-1 | 暗色面板边界可辨（P2） | 无 | 亮/暗主题下悬停展开桌宠面板：取 `background` / `border-color` 计算与面板底的对比度（按设计师口径阈值）并截图；检查亮色主题不因改动变差 | 暗色下面板轮廓清晰可辨（border 与 panel 底色达到口径对比度 / 口径方案生效），与文章卡片不再糊成一片；亮色主题无退化 | 待测 |
| P2-2 | hover-intent 延迟（P2） | 无 | 桌面 1280×900：鼠标从远处移入桌宠，在 0 / 50ms / 100ms / 200ms 采样 `.pet-panel` opacity（按口径延迟 100–150ms）；移入后在延迟内移出看不会闪出；停在桌宠上超过延迟后展开；键盘 Tab 聚焦不受延迟影响（立即/按原过渡展开）；鼠标经 10px 桥到面板保持展开 | 鼠标划过不立即弹面板，按口径延迟（100–150ms）后才展开；延迟内移出不弹；键盘 focus 不等延迟；桥接仍不闪断 | 待测 |
| P2-3 | P3 项（按验收点纳入时核对） | 无 | 读架构师验收点：① 面板高度是否调整到口径（现 260.7px 高于桌宠）；② 桌宠悬停本体是否有反馈（如缩放/高亮，按设计师口径）；③ `#pet-current` 是否加 `aria-live` 并随切换更新；逐项按验收点核对 | 验收点纳入的 P3 项符合口径；未纳入的不判 | 待测 |
| R-1 | REQ-001 核心行为回归（几何/切换/操作/收起恢复/记忆） | 无 | 1280×900 亮/暗：悬停面板在桌宠右侧 gap≈10、width 142、底对齐、不挤出视口；切看板娘/打字猫只显适用操作；刷新/换装/换猫/音效生效且 `#pet-current`/title 同步；收起 → `#pet-restore` 胶囊、不 hover 可点、恢复后按记忆回来；5 个 localStorage key 刷新保留、`?kanban=off` 生效 | 与 REQ-001 验收一致，无回归 | 待测 |
| R-2 | 键盘/无障碍与层级/窄屏回归 | 无 | ① Tab 顺序与焦点环、焦点进入展开/离开收起；收起态仅 `#pet-restore` 可达；② 搜索遮罩 z 100 盖住桌宠（z 90）；③ 375×812 亮/暗 `#pet-widget` 整体 `display:none`、无横向滚动；641px 边界行为按口径 | 键盘/层级/窄屏行为与 REQ-001 一致；无新回归 | 待测 |
| G1 | 三件门禁与改动面 | 无 | 分支上跑 `npm test`、`npm run build`、`npm run check`；`git diff --name-only` 核对改动清单；按 HC-1 起手式扫改动组件裸色值；确认 `consts.ts` 等无关文件未被改 | `npm test` 不低于基线 170 且全过；`npm run build` 33 页；`npm run check` 0 errors；HC-1 无裸色值；改动面仅本 issue 相关文件（+docs） | 待测 |
| G2 | 合入后线上复核 | 环境:合入 master 后生产自动部署 | 合入并自动部署后在 https://blog.zhgyx.dpdns.org/ 重跑：P1A-1/P1A-2（点击→移出是否收起、键盘焦点展开）、P1B-1（/blog/ 侧栏分类卡）、P2-1（暗色边界）、P2-2（延迟）、P1B-3（768 触屏策略），截图留证 | 线上与本地一致，无回归、零 pageerror / console error | 待测 |

## 结果

> 编码完成后按轮次追加；每条结果记版本（分支 commit）。

- `npm test`：待编码后重跑（基线 10 文件 170 通过）
- `npm run build`：待编码后重跑（基线 33 页）
- `npm run check`：待编码后重跑（基线 0 errors / 0 warnings / 8 hints）
- 页面检查：待编码后 `npm run dev` 逐条截图留证
- 线上复核：待合入 master 自动部署后执行（G2）

## 未覆盖 / 风险

- 架构师「修复方向与验收点」与设计师口径（暗色面板边界方案/阈值、hover 延迟具体毫秒、768 平板隐藏还是点按、P3 是否纳入）尚未回写；落定后按验收点逐条对齐并同步本计划。
- P1-b 的栏宽/避让方案（移动 dock、避让侧栏安全区、隐藏等）以验收点为准，本计划只验「侧栏卡/正文可点、可读、不被遮挡」的结果。
- 768 触屏的 `hover:none` 通过 Playwright `hasTouch` 模拟，非真机；`pointer: coarse` / 视口断点边缘（640/641/768px）细节以口径为准。
- hover-intent 延迟的采样用 `opacity` 轮询，受浏览器调度抖动影响约 ±20ms，按口径区间判定。
- 线上复核在合入自动部署后执行，执行前确认线上已是新构建。
