# ZH 的博客

一个用 [Astro](https://astro.build) 搭建的简洁现代博客，由 Cloudflare Workers Builds 自动构建部署。

## 本地开发

```bash
npm install      # 安装依赖（只需第一次）
npm run dev      # 启动本地预览，打开 http://localhost:4321
npm run build    # 生成静态站点到 dist/
npm run check    # Astro / TypeScript 类型检查（astro check）
npm run preview  # 预览构建结果
npm test         # 运行单元测试（纯数据层 lib/、样式变量 tokens.css、代码分层等）
```

## 目录结构

```
src/
├── consts.ts          # 站点标题、导航、社交链接（先改这里，含 SITE_START 建站日期、
                        # AUTHOR_ROLE 身份描述，gitee/juejin/csdn 等可选社交字段，
                        # 以及首页整屏 Hero 的 HERO_IMAGE / HERO_FOCUS / HERO_TAGLINES）
├── data/              # 平时会改的两份清单：friends.ts 友链、places.ts「关于博主」页的地点和照片
├── assets/about/      # 「关于博主」页的照片，怎么补见下方专门一节
├── content/blog/      # 所有文章（Markdown），新增文章就放这里
├── content/activity/  # 网站动态条目（frontmatter：date / title / description / draft）
├── content.config.ts  # 文章与网站动态的字段定义
├── components/        # 页头、页脚、文章卡片等组件
│   └── comments/      # 评论区：四档 provider 各一个组件 + 共用的联系方式链接
├── layouts/            # 页面骨架
├── lib/                # 数据层：读取/排序/分组文章供页面和搜索索引复用，
                        # 也含 contrast.ts（配色对比度计算）、comments.ts
                        #（评论线路径归一化 + 评论配置必填字段校验）这类纯函数
├── build/              # 只在构建时运行的插件：表格容器、代码高亮、站点地图的更新日期
├── scripts/            # 客户端交互小脚本（卡片光晕、加载点、划词小花、代码复制）
│   └── pet/           # 左下角桌宠：widget 入口、live2d 看板娘、kuro 打字猫、keys 和 mouse 打字猫的键盘和鼠标按键、panel 控制面板
├── vendor/             # 第三方引擎（kurocat 桌宠，含 LICENSE）
├── pages/              # 路由页面，见下方「页面路由」
└── styles/             # tokens（配色变量）/ base（重置与排版）/ layout（网格与断点）
                        # / motion（入场动效）/ comments（三方评论 widget 的外观映射）
                        # global.css 只是汇总引入以上五个文件
docs/                 # 流程文档（需求 / 设计 / 视觉规范 / 方案 / 测试 / issue）与项目说明
my-blog-dev-team/     # 研发团队项目层：项目卡、角色补充、硬约束
public/               # 静态资源（favicon、首页整屏 Hero 的底图等）
astro.config.mjs      # 站点地址 site、集成配置
```

### 代码分层

每个目录能引用谁是定好的，`src/layers.test.ts` 会检查：`npm test` 时有不该有的引用就报错，并指出文件名。

| 目录 | 放什么 | 能引用 |
|---|---|---|
| `src/consts.ts`、`src/data/`（下面叫「配置与内容」） | 站点配置、手写的内容清单和它们的类型 | 只能互相引用 |
| `src/lib/` | 计算和判断，不碰浏览器和文件。只有 `posts.ts`、`activity.ts` 可以读内容集合 | 配置与内容、`lib` |
| `src/build/` | 只在构建时运行的插件，可以用 `node:` 模块 | `lib`、`build` |
| `src/scripts/` | 只在浏览器里运行的代码。只有 `pet/kuro.ts` 可以引用 `vendor` 里的打字猫引擎，而且只能用 `import()`，这样选中打字猫才下载 | `lib`、`scripts` |
| `src/components/` | 界面 | 配置与内容、`lib`、`scripts`、`components` |
| `src/layouts/` | 页面骨架 | 同上，加 `layouts`、`styles` |
| `src/pages/` | 路由。只有文章页可以从 `astro:content` 引用 `render` | 配置与内容、`lib`、`scripts`、`components`、`layouts` |
| `src/styles/` | 全站样式 | 只能引用自己 |
| `src/vendor/` | 第三方代码 | 只能引用自己 |
| `src/content.config.ts` | 文章与网站动态的字段定义 | 只能引用 Astro 自己的包 |
| `astro.config.mjs` | 站点构建配置 | `build` |

检查只读 `.ts`、`.js`、`.mjs`、`.astro`，不读 `.css`。单测可以随意引用，但别的文件不能引用单测。

- `.astro` 里的打包脚本（没写 `is:inline` 的 `<script>`）在浏览器里运行，只能引用 `lib` 和 `scripts`。
- 两段打包脚本不要共用同一个文件，Astro 会把它们拆成外部 `.js`，运行得更晚。确认没有影响的，登记在 `src/layers.test.ts` 的 `SHARED_BY_SCRIPTS`。
- 双下划线开头的名字（如 `__createDotLoader`）只给挂在 `window` 上的东西用，都要登记在 `src/env.d.ts`；普通变量别这样起名，也会报错。
- 文件之间不能循环引用，`src/vendor/` 内部除外。引用路径要直接写明，用变量拼出来的会报错。
- 在 `src/` 下新建放代码的目录，要在 `src/layers.test.ts` 的 `LAYERS` 里加一层，上面的表也一起改。
- 确实需要例外时，在 `src/layers.test.ts` 的 `EXCEPTIONS` 里写明文件名和原因。

### 页面路由

- `/`、`/blog`、`/blog/[slug]` —— 首页、文章列表、文章详情
- `/tags`、`/tags/[tag]` —— 标签总览、单个标签下的文章
- `/categories`、`/categories/[category]` —— 分类总览、单个分类下的文章
- `/series`、`/series/[series]` —— 系列总览、单个系列下的文章
- `/archive` —— 按年份归档
- `/activity` —— 网站动态（页脚「网站动态」入口）
- `/guestbook` —— 留言（评论系统见下方「打开留言功能」）
- `/friends` —— 友链
- `/about` —— 关于博主
- `/rss.xml`、`/search.json` —— RSS 订阅、站内搜索用的数据接口
- `/404` —— 404 页

## 第一次使用要改的地方

1. `src/consts.ts` —— 站点标题、你的名字、GitHub / 邮箱链接；友链和「关于博主」页的地点在 `src/data/`
2. `astro.config.mjs` —— 把 `site` 改成你的正式网址
3. `src/content/blog/` —— 删掉现有文章，写你自己的

## 打开留言功能

`/guestbook` 与文章底部的评论区共用 `src/consts.ts` 的 `COMMENTS` 配置，四档：

| provider | 说明 |
|---|---|
| `'none'` | 渲染一张「发邮件 / 开 Issue」的静态卡片，不需要任何后端（零后端静态卡档） |
| `'giscus'` | GitHub Discussions。零后端，但访客必须有 GitHub 账号 |
| `'twikoo'`（当前） | 需自建后端。推荐 Cloudflare Workers + D1，步骤见 `docs/comments-backend.md`；当前 `envId` 已配好 |
| `'waline'` | 需自建后端。作为 Twikoo 换肤不理想时的退路 |

改 `provider` 一行就切换，对应那组配置填上即可——`npm test` 会检查启用的那档
必填字段没有留空（填一半的话构建不报错，页面上只是一块空白）。

文章页的评论区默认懒加载（滚到附近才拉三方脚本），由 `COMMENTS.lazyOnPosts`
控制；留言页始终立即加载。

`twikoo` 档的评论脚本取不到时（连不上、返回的内容不对，或 15 秒没有结果），评论区会显示提示、「重新加载」按钮和联系方式；另外几档没有这个提示。脚本取到了、只是评论服务连不上时也不会提示，读者看到的是表单和「没有评论」。

文章的浏览量也由 Twikoo 提供，换成别的档就不显示，见下方「文章页的摘要、浏览量与代码复制」。

## 换首页的整屏底图

把新图放进 `public/`，改 `src/consts.ts` 的 `HERO_IMAGE` 指向它即可。三点注意：

- **跟着改 `HERO_TONE`**。它决定 Hero 上用深字还是白字：浅色底图填 `'light'`，
  暗色底图填 `'dark'`。反了会直接掉到 2:1 以下，肉眼可见地读不出来。拿不准就量一下：
  ```bash
  node -e "require('sharp')('public/你的图.webp').stats().then(s=>console.log(s.channels.slice(0,3).map(c=>Math.round(c.mean)).join(',')))"
  ```
  三个值都偏高（>170）就选 `'light'`。

- **控制体积**。它是首页的 LCP 元素，建议 1920 宽、WebP、300KB 以内。仓库里装了 sharp
  （Astro 的依赖），可以直接压：
  ```bash
  node -e "require('sharp')('原图.jpg').resize({width:1920}).webp({quality:72}).toFile('public/hero.webp')"
  ```
- **必要时调 `HERO_FOCUS`**。竖屏会把宽图裁成一条窄带，默认居中常常正好切掉主体；
  这个值就是 CSS 的 `object-position`，改它把主体挪回可见区。

文字压在图上的可读性不依赖"这张图够暗/够亮"——`--hero-scrim` 遮罩负责兜底，
`tokens.test.ts` 按各自的最坏底图守着：白字那套算"底图纯白"，深字那套算"底图纯黑"。
所以只要 `HERO_TONE` 填对，换任何图都不会掉对比度。

- **文案在下三分之一**。Hero 标题整块落在画面下三分之一（底边距底 ≥84px，窄屏 ≥72px，与底部向下箭头留缝）；选图 / 调 `HERO_FOCUS` 时让主体避开下方文案区。

- **暗色主题会自动压暗浅色底图**。`HERO_TONE` 填 `'light'` 时，暗色主题在底图上叠 `--hero-image-tint`（`rgba(11, 18, 32, 0.60)` × `--hero-image-blend: multiply`），并给打字文案加半透明底托；亮色主题不叠加（画面不变）。首帧兜底用 `--hero-fallback`（暗色为深色渐变 `#1b2433 → #121a28`，不会闪浅色）。

## 给「关于博主」页补照片

家乡的三处地点写在 `src/data/places.ts` 的 `PLACES` 里，没有照片的地点只显示名称和说明。补一张照片做两步，再照常提 PR：

1. 把照片放进 `src/assets/about/`。JPG、PNG、WebP 都行；iPhone 的 `.heic` 要先转成 JPG。
2. 在 `PLACES` 里找到那个地点，去掉 `photo` 前面的 `//`，改两处：`file` 写文件名（大小写要和文件一致），`alt` 写画面里有什么。摄影者已经写好「昊」。

不用压缩，也不用管横竖，构建时会自动缩图、转正。文件名写错时构建会停下来，并说明是哪个地点、哪个文件，线上保持原样。

- **照片原文件会进公开仓库**。手机照片常带拍摄时间、手机型号和定位；页面上的图已经去掉这些，仓库里的原文件还带着，提交后很难彻底删掉。介意的话，第 1 步改用这条命令，它会去掉这些信息，再把照片放进去：
  ```bash
  node -e "require('sharp')('原图.jpg').rotate().resize({width:2000}).toFile('src/assets/about/文件名.jpg')"
  ```
- **用别人的照片**，`by` 写作者，再加一块 `license`：许可名称、许可链接、原图所在页面、做过的改动，四项都要填，照花洲书院那一条写。

## 加一条友链

在 `src/data/friends.ts` 的 `FRIEND_LINKS` 里加一项，填四样：`name` 名称、`href` 链接、`desc` 简介、`avatar` 头像，再照常提 PR。友链只显示在友链页（`/friends`）。

- **排版不用管**：友链页 1–3 条每条占一整行，4 条起排两列，窗口 ≤640px 总是一列；名称和简介放不下就换行，不会被截断。
- **头像可以不填**，没填或取不到时显示名称的第一个字。外站地址不稳定的话，把图放进 `public/`，`avatar` 写本站路径（如 `/friend-tudou.webp`）；对方以后换了头像，这里不会跟着变。
- **长期打不开的友链直接删掉那一项**，对方恢复后再加回来。收录要求写在友链页上。
- **改本站给别人用的换链信息**：改同一个文件里的 `FRIEND_LINK_INFO`，友链页上三种格式都取自它。它的简介和网站描述 `SITE_DESCRIPTION` 是两回事，改一个不影响另一个。

## 左下角桌宠（看板娘 / 打字猫）

有 hover 的桌面宽度下页面左下角有一只桌宠（默认看板娘，可切到打字猫）；窄屏（≤640px）与无 hover 的触屏设备不显示（触屏不加载桌宠引擎）。窗口 641–960px 时桌宠缩为 0.8×。

- 鼠标移入桌宠约 120ms 后，控制面板在桌宠**右侧**展开（底边与桌宠对齐，不遮住桌宠本体、也不挤动它）；鼠标移出约 160ms 后收起。点过面板按钮后移开鼠标也会收起，不会被残留焦点钉住。
- 键盘 Tab 聚焦进控制区即刻展开、焦点离开即收起；面板里 Enter / Space 操作后焦点保留、面板保持展开。
- 面板上方切换「看板娘 / 打字猫」，下方只列当前这只适用的操作——看板娘：刷新、换装；打字猫：换猫、音效；底部是「收起」，当前桌宠名显示在面板首行。
- 点「收起」后桌宠与控制面板一并隐藏，左下角留一个常驻的「桌宠」恢复胶囊，点它即叫回桌宠（鼠标点击不抢焦点；键盘 Enter 叫回后焦点落在面板首项）。
- 选择会被记住（`localStorage` 五个 key：`kanban-mode`、`pet-kind`、`kanban-skin`、`kuro-skin`、`kuro-sound`）；也可用 URL 参数 `?kanban=off` / `?kanban=2d` 覆盖收起 / 展开状态。
- 桌宠始终显示，滚到页面底部也在，页脚底部不留固定空白（`padding: 32px 0`）。为了少挡内容：页脚内容居中（641–960px 排成三行）；带侧栏的页面在侧栏最后一张卡片下留 80px 给桌宠站，只在会挡到的窗口宽度留（看板娘 961–1439px，打字猫 961–1549px），桌宠收起后不留。

## 键盘与触控

- 每页 Tab 的第一个焦点是左上角的「跳到正文」胶囊（`.skip-link`，不聚焦时移出视口）；按 Enter 跳到正文 `#content`，再按 Tab 从正文内第一个可聚焦元素开始。跳转链接的 `z-index: 130` 高于搜索遮罩（100）。
- ≤640px 触控视口下，顶栏图标按钮、标签、悬浮按钮、友链表单按钮与页脚链接等可点目标命中区 ≥40×40px，单独成行的链接也一样；句子里的文字链接除外，保持正文行高。桌面端尺寸不变。
- 搜索面板的 `Esc` 提示只在有键盘的桌面显示（≤640px 与无 hover 设备隐藏）；窄屏/触屏点遮罩关闭。

## 写新文章

在 `src/content/blog/` 下新建 `.md` 文件，最上面写文章信息，下面用 Markdown 写正文：

```md
---
title: 文章标题
description: 一句话简介
pubDate: 2026-08-10
category: 教程
tags: ['标签一', '标签二']
---

正文
```

字段定义在 `src/content.config.ts`，必填项漏了、写错了，构建会停下来报错。有两种错查不出来：`pubDate:` 后面留空，日期会变成 1970-01-01；可选项的名字拼错，这一项不生效。

| 字段 | 必填 | 说明 |
|---|---|---|
| `title` | 是 | 文章标题 |
| `description` | 是 | 简介，显示在文章列表里，也作为「摘要」显示在文章开头 |
| `pubDate` | 是 | 发布日期，`YYYY-MM-DD` |
| `updatedDate` | | 更新日期 |
| `tags` | | 标签，可以有多个 |
| `category` | | 分类，一篇只归一类；不填归到「未分类」 |
| `series` | | 系列名。名字相同的文章归为一个系列，按发布日期从早到晚排；文章页顶部显示系列进度，底部的上一篇、下一篇只在系列内翻 |
| `cover` | | 封面图路径，显示在列表卡片上；不填就不显示封面区 |
| `pinned` | | 设为 `true` 时置顶，排在首页和列表页最前面，带「置顶」角标 |
| `featured` | | 设为 `true` 时收进侧栏「作者精选」；一篇都没有时，这一栏不显示 |
| `draft` | | 设为 `true` 时是草稿，不会发布 |

文件名就是文章的网址。文章上线后再改文件名，要在 `public/_redirects` 里加上旧网址的跳转，带斜杠和不带斜杠各一条。

Markdown 表格照常写：构建时 rehype 插件 `src/build/table-wrap.ts` 会给每张表包一层 `.table-scroll` 横向滚动容器。桌面端与原来一致；≤640px 窄屏表格等分列宽、最小宽 520px，在容器内左右滑动（可键盘聚焦），页面本身不横向溢出。

代码块里太长的行会自动折行。用 `├──`、`└──` 画的层级图例外：它不折行，放不下就左右滑动，文章里不用写任何标记。

## 站点一览与网站动态

- **站点一览**：首页运行时间条下方有「站点一览」四格卡——已发布文章 / 累计字数 / 近 30 天更新 / 最近更新，全部在构建期从已发布文章自动算出（字数是去掉空白后的字符数，显示「约 N 字」；最近更新取每篇 `updatedDate ?? pubDate` 的最大值；近 30 天含今天）。增删文章后自动更新，无需手动维护。
- **网站动态**（`/activity/`）：按年 → 月倒序的时间线，页脚有入口。新增一条动态 = 在 `src/content/activity/` 新建一个 `.md`（建议文件名 `YYYY-MM-DD-slug.md`），frontmatter 写 `date`（必填，`YYYY-MM-DD`）、`title`（必填）、`description`（可选）、`draft: true` 则不展示；正文不参与渲染。目录为空时页面显示空态。现有 6 条初始动态用站主手记口吻，文字由负责人定稿，要改先问。

## 文章页的摘要、浏览量与代码复制

三样都是自动的，写文章时不用多做任何事。

- **摘要**：显示在标题信息下方、正文之前，内容就是文章 frontmatter 的 `description`，与文章列表里的是同一段，不截断。
- **浏览量**：标题信息行「约 N 分钟」后面显示「· N 次浏览」，打开文章就有，不用滚到评论区。每打开一次加一，不按人去重。
  - **本机看不到浏览量是正常的**。只有访问的域名与 `astro.config.mjs` 的 `site` 一致时才计数和显示；正式域名以外的地址（包括 `npm run dev`、`npm run preview`）都不计数、不显示，免得把真实数字刷高。换域名时 `site` 要一起改，否则线上也看不到。
  - 数字来自自建的 Twikoo 评论服务。`COMMENTS.provider` 不是 `'twikoo'`，或 `envId` 不是 http(s) 网址时，没有浏览量。
  - 服务异常或 5 秒内没有返回时，什么都不显示，也不报错。
- **代码复制**：正文里每段代码右上角有「复制」按钮，行内代码没有。成功后显示「已复制」，约 2.6 秒后恢复；浏览器拒绝写剪贴板时按钮变「重试」，代码块下方出现提示，并自动选中这段代码，方便手动复制。关闭 JavaScript 时没有按钮。
- 代码在哪：摘要在 `src/pages/blog/[...slug].astro`；浏览量在 `src/components/ArticleViews.astro` 与 `src/lib/page-views.ts`；代码复制在 `src/scripts/code-copy.ts` 与 `src/lib/code-copy.ts`，样式是 `src/styles/base.css` 的 `.code-copy`。

## 文章分享

文章页正文之后有「分享本文」复制链接入口（版权声明块已移除）：

- **位置**：窗口 ≥1101px 时，分享卡在文章右栏（sticky rail）里、**目录上方**（目录在 rail 内单独滚动，分享卡不随目录滚走）；≤1100px 时右栏隐藏，分享条回到正文之后、评论区之前横排显示。同一时间只有一份可见可操作。
- **复制链接**：点击按钮用浏览器剪贴板复制本文原文 URL（`/blog/<id>/`）；成功时按钮变「已复制」、状态行提示「链接已复制，可以去分享了」，约 2.6 秒后恢复；剪贴板不可用或被拒时显示只读输入框并自动全选，可手动复制。
- 组件 `src/components/ArticleShare.astro`（`rail` / `inline` 两个变体，用 `data-share-*` 钩子、无全局 id）；文案常量与 URL 拼接在 `src/lib/article-share.ts`（`SHARE_TEXT` / `SHARE_RESET_MS` / `buildArticleUrl`）。
- 不引第三方分享 SDK 或脚本，分享过程零外部请求。

## 部署

站点由 Cloudflare Workers Builds 部署：合入 `master` 后自动构建并发布，生产地址 <https://blog.zhgyx.dpdns.org/>（也是线上验证地址，合入后在这里复核页面）。

每次上线后的几十秒里，新旧两个版本会同时在线，页面引用的样式文件可能取不到（404）。这时页面会自动刷新：立刻一次，不行就等 3 秒、再等 8 秒，同一个样式文件最多 3 次；还取不到就停下，手动刷新即可。平时打开不会触发。脚本在 `src/layouts/BaseLayout.astro` 的 `<head>` 里。

文章《用 Cloudflare Workers Builds 部署 Astro 博客》按官方文档写通用做法。本站的构建设置在 Cloudflare 后台，仓库里没有 Wrangler 配置文件，和文章里的写法不完全一样。
