---
id: SPEC-7
title: 梳理依赖关系，分层解耦（重构）
status: confirmed
owner: 架构师-my-blog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - docs/issues/ISSUE-014-layering.md
---

# SPEC-7 · 梳理依赖关系，分层解耦（重构）

## 0 · 概要

> 负责人 zhanghao 2026-12-24 在 leader 窗口的原话（leader 转达）：「方案你定就行，不用给我看，直接改」。
> 随后负责人在架构师窗口亲自确认，原话：「确认方案」。

**现在的情况**：整体依赖是健康的，没有乱引用。真正的问题有四个：友链、照片和评论后台配置挤在一个文件里；只在构建时用的代码和别的混在一起；桌宠一个文件 787 行；规则没写下来，也没有检查。

**改完的好处**

- 加友链、补照片，各有自己的小文件，不会碰到评论后台的配置。
- 以后谁写出不该有的引用，`npm test` 会直接报错，并指出是哪个文件。
- 桌宠是改得最多的组件（21 次提交）。拆成三块后，改一块不用翻完整个文件，面板的展开和收起也能用单测验证。

**要动多少**：分四步，共 34 个文件，其中 7 个是说明文档。每一步都能单独撤回。

**风险**：读者看到的页面不变。搬文件的第二、三步我在本机试改过，网页内容和原来一样。要留心的是第四步桌宠，它有不少状态，需要测试工程师把桌宠完整点一遍。

**有几处不拆**：搜索、评论、文章目录。搜索和评论我试拆过，结果对读者更差，见第 7 节。

### 友链和照片：搬，站点信息不搬

| 要改什么 | 以后去哪改 |
|---|---|
| 友链、本站的换链信息 | `src/data/friends.ts` |
| 「关于博主」页的地点和照片 | `src/data/places.ts` |
| 站点标题、首屏、导航、评论等 | `src/consts.ts`，不变 |

- **为什么搬这两份**：它们是负责人平时会改的内容。现在友链在 257 行文件的中间，上面紧挨着「我的小程序」的说明，下面是评论后台的配置。搬完打开文件就是友链，填写格式不变。
- **怎么保证好找**：两个新文件开头写明怎么改；`src/consts.ts` 开头写明这两样搬去了哪；`README.md`、`CLAUDE.md`、`AGENTS.md` 的指引同步改。
- **为什么不搬站点信息**：很少改，说明文档里到处写着 `src/consts.ts`，搬了没有明显好处。

## 1 · 目标

每个目录属于哪一层、能引用谁，有明确的规则和自动检查；读者看到的页面和行为不变。

## 2 · 改动清单

### 逐条结论

AI 架构师拍板，负责人已确认。

| | 结论 | 怎么改，或者为什么不改 |
|---|---|---|
| D1 `consts.ts` 混杂 | **改一部分** | 友链和家乡照片搬到 `src/data/`，其余不动。`consts.ts` 从 257 行减到约 153 行，导出从 22 个减到 16 个 |
| D2 `lib/` 平铺 | **改一部分** | 只把 3 个构建插件搬到 `src/build/`。其余 17 个不分子目录：读取文章的只有 `posts.ts` 和 `activity.ts`，用检查点名就够；再分要改几十处引用，换不来别的好处 |
| D3 桌宠 `ModelWidget` | **改** | 脚本搬到 `src/scripts/pet/`，分成三块。它现在就是外部脚本，搬出来不影响加载 |
| D3 搜索 `SearchPanel` | **不改** | 试拆过，文章页的搜索会晚一步才能用 |
| D3 评论 `CommentsTwikoo` | **不改** | 试拆过，评论脚本会变成外部文件。上线切换时它可能 404，「评论没有加载出来」的提示也靠它显示，会一起失效 |
| D3 目录 `Toc` | **不改** | 逻辑只有它自己用，没有别的文件依赖它，也没有单测截取它的代码来运行 |
| D4 三份截取代码的单测 | **不改** | 这三段脚本必须直接写在页面里，单测运行的正是读者拿到的代码。换写法后单测会断，但会明确报错，不会漏过 |
| D5 两个 `window` 函数 | **不改机制，补登记** | 原因同「评论」。两个名字都写进 `src/env.d.ts`，检查里拦住没登记的新名字。评论的加载时机完全不变 |
| D6 没有规则和检查 | **改** | 新增 `src/layers.test.ts`，规则写进 `README.md` |

ISSUE-014 里的数字复核过，都对。补充一点：`css-retry` 那份单测不是 D3 造成的，它对应的脚本在 `BaseLayout.astro` 的 `<head>` 里，SPEC-4 规定必须内联。

### 分四步做

一步一个提交，每步都要通过三道门禁。搬文件用 `git mv`，保留历史。

| 步 | 做什么 | 文件 | 风险 |
|---|---|---|---|
| 1 先上检查 | 按现状写规则，暂时放行两处：桌宠组件引用引擎、`lastmods.ts` 引用 `node:` | 新增 `src/layers.test.ts`；改 `src/env.d.ts`、`README.md` | 很低，不动页面代码 |
| 2 搬构建插件 | `table-wrap`、`code-highlight`、`lastmods` 连同单测搬到 `src/build/`，去掉第 1 步的第二处放行 | 搬 6 个；改 `astro.config.mjs`、`src/styles/base.css` 和 `tokens.css`（只改注释里的路径）、`README.md`、`src/layers.test.ts`、项目层 `roles/` 的 `devops.md`、`test-engineer.md`、`frontend-engineer.md` | 低。搬完构建结果不变 |
| 3 搬两份清单 | 新增 `src/data/friends.ts`、`src/data/places.ts`，开头写法见第 7 节；`src/places.test.ts` 搬到 `src/data/` | 改 `src/consts.ts`、`FriendAvatar`、`FriendInfoCode`、`FriendRows`、`PlaceList`、`src/pages/friends.astro`；指引改 `README.md`、`CLAUDE.md`、`AGENTS.md`、`my-blog-dev-team/project.md`、`roles/devops.md`、`roles/frontend-engineer.md` | 低。负责人改内容的位置会变 |
| 4 拆桌宠 | 脚本分成三块，补面板的行为单测，去掉第 1 步的第一处放行 | 新增 `src/scripts/pet/widget.ts`、`kuro.ts`、`panel.ts`、`panel.test.ts`；改 `ModelWidget.astro`、`src/lib/pet-panel.test.ts`、`src/styles/scoped-styles.test.ts`、`src/layers.test.ts`、`README.md`、`roles/frontend-engineer.md` | 中。状态多，要完整回归 |

`docs/` 下的旧方案、旧测试报告是历史记录，里面的旧路径不改。

## 3 · 契约

无对外契约变更：网址、RSS、`/search.json`、站点地图、组件参数都不变。

- **浏览器里已存的设置不变**：`theme`、`kanban-mode`、`pet-kind`、`kanban-skin`、`kuro-skin`、`kuro-sound`，键名和取值都不动。网址参数 `?kanban=` 也不变。
- **站内引用位置变化**：`FriendLink`、`FRIEND_LINK_INFO`、`FRIEND_LINKS` 改从 `src/data/friends` 引用，`Place`、`PlacePhoto`、`PLACES` 改从 `src/data/places` 引用。名称、字段、内容都不变。`consts.ts` 不保留转发，免得同一份数据有两个入口。
- **硬约束**：HC-1、HC-2 都不碰。没有红线。

### 目标分层

箭头指向被引用的一方，反过来不行；具体以下面的表为准。

```
pages ──→ layouts ──→ components          astro.config.mjs
  │          │             │                     │
  └──────────┴──────┬──────┘                     ↓
                    ↓                          build
                 scripts ──→ vendor              │
                    │       （只许 pet/kuro.ts） │
                    ↓                            │
                   lib ←─────────────────────────┘
                    ↓
              consts.ts、data
```

| 层 | 放什么 | 能引用 |
|---|---|---|
| `src/consts.ts`、`src/data/` | 站点配置、手写的内容清单和它们的类型 | 只能互相引用 |
| `src/lib/` | 计算和判断，不碰浏览器和文件。只有 `posts.ts`、`activity.ts` 可以读内容集合 | 配置与内容、`lib` |
| `src/build/`（新） | 只在构建时运行的插件，可以用 `node:` | `lib`、`build` |
| `src/scripts/` | 只在浏览器里运行的代码 | `lib`、`scripts`；引擎只许 `pet/kuro.ts` 引用 |
| `src/components/` | 界面。它的打包脚本只能引用 `lib` 和 `scripts` | 配置与内容、`lib`、`scripts`、`components` |
| `src/layouts/` | 页面骨架 | 同上，加 `layouts`、`styles` |
| `src/pages/` | 路由。只有文章页可以从 `astro:content` 引用 `render` | 配置与内容、`lib`、`scripts`、`components`、`layouts` |
| `src/vendor/` | 第三方代码，内部不检查 | 只能引用自己 |
| `astro.config.mjs` | 站点构建配置 | 只能引用 `build` |

`src/content.config.ts` 只引用 Astro 自己的包。

## 4 · 变更

非破坏性。

## 5 · 验收 checklist

测试时拦掉 `twikoo.zhgyx.dpdns.org`。基线用 `dbc57f2` 构建，并且**和被测版本在同一天构建**，因为首页有「已运行」时间和「近 30 天更新」。

**构建结果**

- [ ] **V1** 每一步的 `npm test`、`npm run build`、`npm run check` 都通过，单测不少于现在的 358 条。
- [ ] **V2** 第 1 到第 3 步做完，`dist/` 与基线逐个文件比对：除首页外逐字节相同，首页只差 `data-uptime` 里的数字。
- [ ] **V3** 第 4 步做完，只有桌宠脚本的内容和文件名变了，网页里只差引用它的那个文件名。它仍然是一个文件，引擎仍然是选中打字猫才下载。

**自动检查**

- [ ] **V4** 检查对下面每一种都会报错，并指出文件名。写成单测里的自检，用造出来的代码片段，不改真实文件：
  - `lib` 引用组件；`lib` 引用页面；`lib` 只用 `typeof import()` 引用 `scripts`
  - `scripts` 引用 `build`；`scripts` 引用 `consts.ts`；`kuro.ts` 以外的文件引用引擎
  - `posts.ts`、`activity.ts` 以外的 `lib` 文件读内容集合；`build` 以外的文件引用 `node:`
  - 引用了不存在的文件；`vendor` 以外出现循环引用；用了没登记的 `window.__名字`
- [ ] **V5** 两段打包脚本（组件或页面的）共用同一个文件时会报错，除非已经登记。现在只登记 `lib/article-share.ts`。
- [ ] **V6** 文章页的脚本确实被检查到了：`[...slug].astro` 里有一个自闭合的 `<script … />`，写得不对会把后面真正的脚本漏掉。
- [ ] **V7** 四步做完，第 1 步的两处放行都已去掉。

**原有的守卫没有失效**（桌宠脚本搬走后，这两条不会报错，但会读不到脚本）

- [ ] **V8** 在 `src/scripts/pet/` 任一文件里临时加上 `is-yielding`，`pet-panel.test.ts` 会报错。
- [ ] **V9** 在 `src/scripts/pet/` 里临时新建一个带新类名的元素，并在 `ModelWidget.astro` 里给它写普通样式，`scoped-styles.test.ts` 会报错。

**桌宠**

- [ ] **V10** `panel.test.ts` 用假的计时器验证行为：鼠标移入 120ms 后展开，移出 160ms 后收起；120ms 内移走就不展开；键盘焦点进入立即展开、离开立即收起；焦点在面板内移动时不收起；鼠标点过留下的焦点不会让面板一直开着；`reset()` 后是收起状态，也没有残留的计时。
- [ ] **V11** 真浏览器里和基线对照：切换看板娘和打字猫、换装、换猫、刷新、开关声音、隐藏后再叫回（鼠标和键盘各一次）。刷新页面后，选择都还在。
- [ ] **V12** `?kanban=off` 仍然隐藏桌宠；触屏设备仍然不下载看板娘的库和打字猫引擎；切到别的标签页再回来，打字猫继续动。

**没有动的地方**

- [ ] **V13** 文章页没滚到评论区附近时不请求评论脚本，滚到附近才请求，并出现点阵动画；留言页打开就请求，没有点阵。
- [ ] **V14** `git diff dbc57f2` 里没有 `SearchPanel.astro`、`Toc.astro`、`src/components/Comments.astro`、`src/components/comments/`、`BaseLayout.astro`、`src/vendor/`。

**负责人改内容**（在测试目录里临时改，不提交）

- [ ] **V15** 在 `src/data/friends.ts` 加一条友链，友链页多一条。
- [ ] **V16** 在 `src/data/places.ts` 写一个不存在的照片文件名，构建停下来，提示里有地点名和文件名。
- [ ] **V17** 除了 `docs/`，仓库里搜不到旧路径 `lib/table-wrap`、`lib/code-highlight`、`lib/lastmods`，也没有哪里还说友链或照片在 `src/consts.ts`。
- [ ] **V18** 两个新文件开头写明怎么改，`src/consts.ts` 开头写明友链和照片在哪；只看这几处说明，就能加一条友链、补一张照片。

**上线后**：在生产地址看首页、一篇文章、友链页、关于博主页、留言页，再点一遍桌宠。

## 6 · 回滚方案

每一步是一个提交，revert 那个提交即可，没有不可逆的东西，也不涉及读者的数据。从最后一步往前撤最省事；单独撤中间一步时，`src/layers.test.ts` 里的规则可能要手工合并。

## 7 · 实现方案

### 为什么有几处不拆

Astro 对组件里的 `<script>` 有两种处理：小于 4KB、不和别人共用文件、也没有动态引用的，直接写进页面；否则变成外部 `.js` 文件。外部文件要多等一次下载，排在它后面的脚本也跟着等。ISSUE-011 就是这样让友链页的加载动画消失的。

| 试了什么 | 结果 |
|---|---|
| 搜索打分搬到 `lib`，脚本改成打包 | 脚本仍在页面里，但要排在分享按钮的外部脚本后面。让脚本文件慢 0.4 秒，文章页从按钮出现到能打开搜索，由约 0.05 秒变成约 0.88 秒。首页和留言页没有变慢 |
| 评论改成 `import` 共用函数，去掉 `window` 上的两个名字 | 评论脚本变成外部文件，还多出一个共用文件 |
| 构建插件、两份清单搬家 | 77 个文件里 76 个逐字节相同，首页只差「已运行」时间 |
| 桌宠脚本搬到 `src/scripts/pet/`（试的是分成两块） | 仍然是一个外部文件，大小 9318 → 9335 字节；其余文件只差它的文件名 |

都在本机用 `36e2540` 试的，试验代码没有推送。

### 自动检查怎么写

- 用 TypeScript 的语法树找引用（`ts.createSourceFile`），它是现有的开发依赖，不用装新东西。静态引用、动态 `import()`、`typeof import()` 都能找到。原来写的是 `ts.preProcessFile`，编码后复核发现它会漏 `export * as x from`，以及带反引号的正则后面的引用，所以换掉。
- `kuro.ts` 只能用 `import()` 引用引擎，静态引用也要报错：否则每一页都会下载引擎。
- `.astro` 文件把开头的代码和每段打包脚本分开检查，`is:inline` 的脚本不能引用别的文件，跳过。取脚本的写法照 `scoped-styles.test.ts` 的 `extractBlocks`，它已经处理了自闭合的 `<script … />`。
- 引用路径先去掉 `?url` 这类后缀再判断文件在不在。
- 规则写成一张表放在文件开头，和第 3 节的表一致。例外逐个写文件名，并注明原因。
- 单测文件不检查，但别的文件不能引用它们。
- 我用原型跑过原代码：除了第 1 步要放行的两处，没有别的违规。

### 两份清单的开头怎么写

- **`friends.ts`**：第一段写「加一条友链：照下面的样子加一项，填 `name`、`href`、`desc`、`avatar`；头像可以不填，也可以把图放进 `public/`、写本站路径；删友链就删掉那一项」。`FRIEND_LINKS` 排在最前面，后面是 `FRIEND_LINK_INFO`。
- **`places.ts`**：沿用现在的两步说明，包括「照片原文件会进公开仓库」的提醒。
- **`consts.ts`**：开头加一行「友链在 `src/data/friends.ts`，「关于博主」页的照片在 `src/data/places.ts`」。「我的小程序」的说明回到 `MINI_PROGRAM` 上面，现在它和友链的说明粘在一起。

### 桌宠怎么分

| 文件 | 管什么 |
|---|---|
| `panel.ts` | 面板展开和收起。`initPetPanel(dock)` 返回 `{ reset() }`，延迟时间仍从 `lib/pet-panel.ts` 取 |
| `kuro.ts` | 打字猫：下载引擎、启动停止、换猫、声音、键盘和鼠标反馈。**唯一能引用 `vendor` 的文件** |
| `widget.ts` | 看板娘、两种桌宠的切换、按钮、初始化。触屏上直接退出，这个判断留在最前面 |

`ModelWidget.astro` 只留界面和样式，脚本只剩一行引用，约 340 行。监听的注册顺序照旧。只搬代码，不顺手改写逻辑。

内部函数怎么拆、怎么命名、单测怎么组织，下放给前端工程师。

## 8 · 生成物与校验

- 每一步都跑 `npm test`、`npm run build`、`npm run check`。第 2 步构建前删掉 `node_modules/.astro`。
- 新增 `src/layers.test.ts`、`src/scripts/pet/panel.test.ts`；改 `pet-panel.test.ts`、`scoped-styles.test.ts`，让它们也读 `src/scripts/pet/`。
- 第 2 步搬了 `code-highlight.ts` 和 `table-wrap.ts`，但渲染结果不变，上线时不用清 Cloudflare 的构建缓存。
- `dist/` 不入库。
