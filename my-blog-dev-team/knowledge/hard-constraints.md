# my-blog 硬约束（Hard Constraints · HC）

> 违反 = 站点出错或悄悄不对。**审批人：zhanghao**（项目层其余文件由负责人审合；HC 条目只由他拍板）。
> 下游：需求 / 设计 / 方案阶段逐条对照；编码与测试只认方案里的验收 checklist（规则见 `$DEV_TEAM_DIR/CORE.md` 铁律 8）。

## 当前状态：生效 2 条（HC-1、HC-2）

| 编号 | 一句话 | 域 | 状态 |
|---|---|---|---|
| HC-1 | 颜色 / 圆角 / 过渡时长只从 `src/styles/tokens.css` 的令牌取，组件里不写裸值 | 样式 | 生效 |
| HC-2 | 流程文档只进主仓 `docs/`，构建产物 `dist/` 不入库 | 仓库 | 生效 |

> 编号一旦生效即永不复用、永不重排；退役的条目在本表标 `已退役` 保留。

## HC-1 · 颜色 / 圆角 / 过渡时长只从 `src/styles/tokens.css` 的令牌取，组件里不写裸值

**约束**：这三类在组件 / 页面里一律用 `var(--…)` 令牌；不在 `.astro` / `.css` 里写 `#hex` 或 `rgb()` 裸色，`border-radius` 不写裸 `px`，`transition` 不写裸时长。间距和字号没有令牌，不在本条内，照确认过的原型写数值。

**为什么是红线**：明暗两套主题靠令牌整套切换；写死一个色值在暗色主题下就不对（不报错、只是看不清）。`src/styles/tokens.test.ts` 用对比度计算守各套主题，并检查令牌引用。

**怎么验**：
- `npm test` 里 `tokens.test.ts` / `contrast.test.ts`（颜色）和 `tokens-usage.test.ts`（圆角、过渡时长）全过。
- 代码起手式：`git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" -- 'src/**/*.astro' 'src/**/*.css'` 命中的逐条看是不是令牌定义本身。
- 改 `src/consts.ts` 的 `HERO_TONE` 后确认 hero 对比度仍过（README「换首页的整屏底图」）。

**拍板人**：这条约束本身 = zhanghao；某件事里怎么实现 = 那件事的负责人。

## HC-2 · 流程文档只进主仓 `docs/`，构建产物 `dist/` 不入库

**约束**：需求 / 原型 / 方案 / 测试 / issue 一律落在 `docs/` 六个目录；`dist/`、`node_modules/` 不进 git。

**为什么是红线**：`dist/` 进库会和 Cloudflare Workers Builds 的构建产物打架；流程文档散到别处就没有唯一真源。

**怎么验**：
- `git status` 里 `dist/` 不出现。
- PR 的 diff 里 `docs/requirements/` 或 `docs/issues/` 只出现本编号那一份文档。

**拍板人**：zhanghao。
