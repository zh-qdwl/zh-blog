---
id: ISSUE-012
title: “关于博主”页去掉友链内容，换链用的本站简介换一句
status: verified
owner: leader-my-blog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 负责人 zhanghao 2026-12-23 在 leader 窗口交办，原文见「负责人的要求」
  - REQ-005（PR 19）当时定的是关于页保留友链，本件改掉这个决定
---

# ISSUE-012 · “关于博主”页去掉友链内容，换链用的本站简介换一句

## 负责人的要求

原文：

> 名称：昊的博客
> 链接：https://blog.zhgyx.dpdns.org/
> 头像：https://blog.zhgyx.dpdns.org/touxiang.webp
> 简介：Welcome to Howard blog
>
> 这个改一下
>
> 然后关于博主页不需要友链的内容

## 期望与实际

| | 期望 | 实际（`master` @ `a52a4f9`） |
|---|---|---|
| I1 本站信息 | 简介是「Welcome to Howard blog」，名称、链接、头像不变 | 简介是「记录编程、技术与思考」，另外三项与原文相同 |
| I2 “关于博主”页 | 没有友链内容 | 正文下面有「小伙伴们」（友链卡片、「查看友情链接页 →」）和「交换友链」（本站信息、需要你提供什么）两块 |

**以下是 leader 的理解，负责人可推翻**

- I1 的原文是「纯文本」那一格。HTML 那一格也带简介，用的是同一份数据，会一起变；Markdown 那一格没有简介，不变。
- I1 的英文照原文写，`blog` 是小写 b。首页大标题里写的是 `Welcome to Howard Blog...`，那一句不动。
- I1 只改换链用的简介。网站自己的描述（`SITE_DESCRIPTION`，搜索引擎和 RSS 用）不动。
- I2 去掉的是上面两块，「联系我」卡片、评论区和正文都保留。去掉之后，进友链页走顶部菜单「关于 → 友链」。

## 定位

**I1**：`src/consts.ts:130`，`FRIEND_LINK_INFO.desc`。

**I2**

- `src/pages/about.astro:35-50`，以及只给这两块用的导入和样式（`.friends-section`、`.section-heading`、`.friends-empty`、`.friends-more`）。
- 去掉后没有别处再用的组件：`src/components/FriendLinks.astro`、`src/components/FriendApply.astro`。`FriendAvatar.astro`、`FriendInfoCode.astro`、`CopyCode.astro` 友链页还在用。
- 说到“两页共用”的地方要跟着改：`src/consts.ts:122-126` 和 `FriendRows.astro`、`FriendSwap.astro`、`FriendAvatar.astro` 的注释，`README.md`「加一条友链」一节，`my-blog-dev-team/roles/frontend-engineer.md:42`。

**不在本件里**：`ContactCard.astro` 的复制按钮，由 ISSUE-011（PR 20）修。

## 修复方向与验收点

> 架构师落笔（2026-12-23）。改法在本机构建产物上试过，对比基线是 `master` `a52a4f9`，行号也以它为准。外部域名全部拦截。

### I1 · 本站简介

`src/consts.ts:130`，`FRIEND_LINK_INFO.desc` 改成 `'Welcome to Howard blog'`。HTML 和纯文本两格一起变，Markdown 那格没有简介，不变。

### I2 · “关于博主”页去掉友链

**1. `src/pages/about.astro`**

- 删 `:34-50`：从「友链放在正文之外」那行注释，到 `<FriendApply />`。
- 删 `FriendLinks`、`FriendApply` 两行导入，`FRIEND_LINKS` 也从 `../consts` 的导入里去掉。
- 删 `.friends-section`、`.section-heading`、`.friends-empty`、`.friends-more` 四条样式，只留 `.article-header h1`。

**2. 删掉两个组件**：`src/components/FriendLinks.astro`、`src/components/FriendApply.astro`（AI 架构师拍板）。去掉后没有别处在用，留着只会让人以为关于页还有友链；以后想恢复，git 历史里都在。

**3. 改过时的注释**，只改注释，不动代码：

| 文件 | 现在写的 | 改成 |
|---|---|---|
| `src/consts.ts:122-126` | 关于页和 /friends 页都要显示同一份 | 只有友链页在用；放在这里是为了改信息不用碰页面代码 |
| `FriendRows.astro:2` | 关于页用的是小卡片 `FriendLinks.astro` | 去掉这半句 |
| `FriendSwap.astro:4` | 关于页用的是旧说明 `FriendApply.astro` | 去掉这一行 |
| `FriendAvatar.astro:2` | 友链页的大卡片和关于页的小卡片共用 | 友链页的卡片用 |

`README.md`「加一条友链」一节和 `frontend-engineer.md:42` 由文档工程师改。

**不改**：正文文字、`ContactCard.astro`、`FriendInfoCode.astro`、`CopyCode.astro`、`SITE_DESCRIPTION`、首页大标题、菜单、友链数据。

**不加单测**：只是删内容和改一句话，没有新逻辑。现有 324 条照样全过。

### 已定：邮件卡片的标题改成“发邮件”

> 负责人 zhanghao 2026-12-23 在 leader 窗口拍板，原话「改了再上线」，记录见 PR 21 评论 7984731067。

去掉友链后，正文的小标题「联系我」和邮件卡片的标题「联系我」只隔一句话，看起来像重复。

- **怎么改**：去掉 `about.astro` 里 `<ContactCard>` 的 `title="联系我"`，卡片显示组件自带的标题「发邮件」。
- **不动**：正文的小标题「联系我」和那句话，留言页的「私下联系」。

### 验收点

比对前先固定 `Math.random`，“随机推荐”每次不同。拦掉 `twikoo.zhgyx.dpdns.org`。

**I1**

- [ ] **A1 新简介**：`/friends/` 的 HTML 和纯文本两格都是「Welcome to Howard blog」，大小写相同，后面没有标点；名称、链接、头像与负责人的原文相同；Markdown 那格与修前相同。
- [ ] **A2 复制出来也对**：三格各点一次「复制」，得到的内容与页面上的一致。
- [ ] **A3 没改错地方**：构建产物里，不带句号的「记录编程、技术与思考」是 0 处（修前 4 处）；带句号的是网站描述，仍是 9 处；首页大标题不变。

**I2**

- [ ] **A4 去干净了**：“关于博主”页主区里没有「小伙伴们」「交换友链」、友链卡片和去友链页的链接。顶部菜单「关于 → 友链」还在，点得开。
- [ ] **A5 其余原样**：320 / 375 / 768 / 1280 / 1920 宽，正文的文字、位置和大小与修前相同；联系卡片除了整体上移，大小和里面的排列不变。如果负责人改了卡片标题，标题的文字除外。
- [ ] **A6 没留空档**：正文最后一段到联系卡片 36px，联系卡片到评论区 48px，没有横向滚动条。
- [ ] **A7 友链页不变**：明暗两套、320 / 375 / 768 / 1280 宽，除了那两格简介的文字，每个元素的位置、大小、颜色与修前相同。
- [ ] **A8 门禁**：`npm test`、`npm run build`、`npm run check` 0 error；源码里搜不到 `FriendLinks`、`FriendApply`。

**会看到的正常变化**：样式文件重新分组。友链页多出一个 `friends.*.css`（6.6KB，原来有一部分直接写在页面里），“关于博主”页少一个。看起来没有区别。

**没有验证**：Safari、Firefox、真机。
