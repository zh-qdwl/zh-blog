# 前端工程师 · my-blog 项目补充

**项目栈**：Astro 5 + TypeScript，静态构建；样式是 `src/styles/` 里的 CSS 变量令牌（`tokens.css` / `base` / `layout` / `motion` / `comments`），明暗两套主题。

## 改之前看

- 新文件放哪个目录、能引用谁，见 README「代码分层」；不该有的引用 `src/layers.test.ts` 会拦。
- 数据层在 `src/lib/*.ts`，纯函数优先，配 `src/lib/*.test.ts`；只在构建时用的插件在 `src/build/`。
- 站点级配置集中在 `src/consts.ts`（标题、导航、社交、`COMMENTS`、Hero 的 `HERO_IMAGE` / `HERO_TONE` / `HERO_FOCUS` / `HERO_TAGLINES`）；友链在 `src/data/friends.ts`，「关于博主」页的地点和照片在 `src/data/places.ts`。
- 文章是 `src/content/blog/*.md`，字段定义 `src/content.config.ts`；网站动态是 `src/content/activity/*.md`（frontmatter `date` / `title` / `description` / `draft`，页面只读 frontmatter）。
- 站点一览 / 网站动态 / 文章分享的纯函数在 `src/lib/site-stats.ts`、`activity-core.ts`、`article-share.ts`（分享三态文案、复位时长与 URL 拼接在 `article-share.ts`；分享组件是 `ArticleShare.astro`，`rail`（右栏目录上方分享卡）/ `inline`（≤1100 正文后横排条）两变体，用 `data-share-*` 钩子、无全局 id）。
- 文章页小件：浏览量的判断与请求在 `src/lib/page-views.ts`，占位与脚本在 `ArticleViews.astro`；代码复制的文案与时长在 `src/lib/code-copy.ts`，插按钮在 `src/scripts/code-copy.ts`；文首摘要直接写在 `[...slug].astro`，取 frontmatter 的 `description`。
- 颜色只用 `tokens.css` 的令牌，不写裸色值（硬约束 HC-1）；`tokens.test.ts` / `contrast.test.ts` 会拦。圆角与过渡时长也走令牌：`--radius-xs` 4 / `--radius-sm` 8 / `--radius-md` 10 / `--radius` 12 / `--radius-card` 16 / `--radius-pill` 999px，`--dur-fast` 150ms / `--dur` 220ms / `--dur-slow` 320ms + `--ease`。

## 校验

```bash
npm test          # Vitest 单测
npm run build     # Astro 构建（页面能出）
npm run check     # Astro / TS 类型检查（astro check）
npm run dev       # 本地看页面 http://localhost:4321
```

## 坑

- `.astro` 组件没有单测，改了靠 `npm run build` + 本地预览看效果。用脚本启动 Chrome 自测前，先看 `test-engineer.md`「常见坑」里 `Local State` 那一条，否则可能锁定 Windows 账户。
- `.astro` 的 `<style>` 会加 `data-astro-cid` 作用域：`<script>` 里 `createElement` 造的动态节点没有这个属性，动态节点上的样式选择器要写成 `.results :global(a)` 这种（`src/styles/scoped-styles.test.ts` 会拦未包 `:global()` 的动态类名/标签）。父组件的样式要选子组件里的元素也得这样写，如 `FriendRows.astro` 的 `:global(.f-avatar)`，这种单测不拦。
- 桌宠面板展开只认「指针 hover（延迟 120ms 开 / 160ms 关）」与「键盘可见焦点（立即）」：延迟时间和键盘判断在 `src/lib/pet-panel.ts`，展开收起在 `src/scripts/pet/panel.ts`（行为单测 `panel.test.ts`），展开规则挂在 `data-panel='open'|'closed'` 上；别再用 `:focus-within` 当展开条件（`src/lib/pet-panel.test.ts` 会拦旧写法）。
- 桌宠的界面和样式在 `ModelWidget.astro`，脚本在 `src/scripts/pet/`：`widget.ts` 是入口，管切换和按钮；`live2d.ts` 是看板娘；`kuro.ts` 是打字猫，只有它能引用 `src/vendor/`，而且要用 `import()`，写成普通 `import` 每个页面都会下载引擎；`keys.ts`、`mouse.ts` 是打字猫的键盘和鼠标按键，按下的键要保证最后都松开（`keys.test.ts`、`mouse.test.ts`）。猫的名字在 `src/lib/pet-cats.ts` 另存了一份，升级引擎后要对上（`pet-cats.test.ts` 会拦）。
- 看板娘的人物要先用 `fetch` 下载好，再一个一个交给库（`live2d.ts`，`live2d.test.ts`）。别改回直接调用 `loadlive2d`：库里数贴图的计数器所有人物共用，两个人物同时下载，或有一张贴图下载失败，人物就可能一直不出来，也不报错。模型和贴图是有意一起下载的：打开页面和之后的换装更快，代价是打开页面后第一次换装慢约 0.3 秒。想改成先后下载，先看 `docs/issues/ISSUE-016-pet-mount-mouse.md`「第一次换装变慢」里的对比。
- 看板娘的「刷新」和「换装」共用 `widget.ts` 里的一个计时：最后一次点击后 1.2 秒，两个按钮的转圈一起停。这个计时没有单测，改了要在浏览器里试：两个按钮换着点、同一个连点、拦下 `/live2d.min.js` 让它慢或取不到。
- 桌宠始终显示，`ModelWidget.astro` 和 `src/scripts/pet/` 里别加页脚临近就隐藏的代码（`src/lib/pet-panel.test.ts` 会拦）。不挡内容靠 `src/styles/layout.css`：页脚内容居中，侧栏在会挡到的宽度底部留 80px。这 80px 按页脚高度、`main` 下内边距和桌宠外框尺寸算，只有 7px 余量，改其中任何一个都要重算；单测只守这个数值，发现不了它们变了。
- 文章页两栏 `.layout-toc` 的文章列用 `var(--maxw-prose)`，别写成 `1fr`，否则多出来的宽度会变成文章和目录之间的空白（`src/styles/layout.test.ts` 会拦）。
- Twikoo 评论样式在 `src/styles/comments.css` 的 `/* ===== Twikoo ===== */` 段：每条声明必须带 `!important`、每条选择器以 `.twikoo` 开头（类名来自 Twikoo 1.7.19 产物，`src/styles/comments-css.test.ts` 会拦）；改样式不动 Twikoo 版本号。
- 改评论脚本的加载和失败提示前，先看 `CommentsTwikoo.astro` 开头列的几点（`twikoo-loader.test.ts` 会拦）。提示的文字由负责人确认过，改字先问。
- 文章表格由构建期 rehype 插件 `src/build/table-wrap.ts`（注册在 `astro.config.mjs` 的 `markdown.rehypePlugins`）包一层 `.table-scroll`；≤640px 表格 `min-width: 520px` + `table-layout: fixed`，桌面仍 auto（`src/build/table-wrap.test.ts` 有源扫描守卫）。
- 有鼠标的设备上，文章正文会带 `has-flower-canvas`（选区开花），`base.css` 的 `.prose.has-flower-canvas > *` 给正文每个直接子元素设 `position: relative; z-index: 1`。直接子元素要用别的定位或层级，选择器权重必须压过它，否则样式被静默盖掉；画布因此写成 `.prose.has-flower-canvas > .flower-canvas`，别改短（`src/styles/flower-canvas.test.ts` 会拦）。触屏没有这个类，要用鼠标环境验。
- 开花画布比正文大一圈，宽高、偏移、坐标原点、清除范围都从 `src/scripts/selection-flower.js` 的 `CANVAS_BLEED` 算，别在 CSS 里写 `left` / `top`。左右不能超过 33px，否则窄屏出横向滚动条（`src/styles/flower-canvas.test.ts` 会拦）。
- 改悬浮按钮（`FloatingActions.astro`）的位置、大小或进度环时，要同步改 `base.css` 里的两处 16px：800px 及以下 `.code-copy` 的 `margin-right`，640px 及以下 `.prose pre[data-tree] .code-copy` 的右边距。它们按悬浮按钮占的宽度算，对不上就会盖住「复制」。单测只守第一处的数值，发现不了第二处被改、也发现不了悬浮按钮变了。
- 代码块在构建时由 `src/build/code-highlight.ts` 处理：主题里太浅的颜色换成令牌 `--code-comment`、`--code-variable`，层级图加 `data-tree`。要调这两种颜色就改令牌，对比度按主题自带的底色 `#fff` / `#24292e` 算，不是 `--code-bg`（`code-highlight.test.ts` 会拦）。
- 改了 `code-highlight.ts`（只改颜色对照表也算），要把用到它的那个 transformer 的 `name` 也改一下（如 `code-colors` 改成 `code-colors-2`）：Astro 会缓存渲染好的文章，看不出这个文件里的改动，`name` 变了才会自动清缓存。`table-wrap.ts` 没有 `name`，改完本地先删 `node_modules/.astro` 再构建。漏了这一步，本地和线上都可能还是旧结果，线上怎么清见 `devops.md`。
- 脚本往代码块里插元素时，文字别包 `<span>`（暗色主题对 `.astro-code span` 的颜色带 `!important`，会盖掉你的颜色），也别拿 `<pre>` 当定位参照（触屏上是 `static`，鼠标设备上是 `relative`）。
- 浏览量只在域名等于 `astro.config.mjs` 的 `site` 时请求和显示，本机看不到是正常的；要在本机看效果，照 `docs/specs/SPEC-3-article-page-extras.md` §5「怎么测才不碰线上数据」。占位元素别用 `id="twikoo_visitors"`，评论组件会找这个 id 再计一次。
- `transition` 里别写裸时长、`border-radius` 里别写裸 px（`50%` / `inherit` / `0` / `var(--radius-*)` 除外，`src/styles/tokens-usage.test.ts` 会拦；`prefers-reduced-motion` 块与 `src/vendor/` 不扫）。
- 全局 `:focus-visible` 会给聚焦元素加 `border-radius: var(--radius-xs)`；要保持其他圆角的元素（如 `.skip-link`）须在自己的 `:focus, :focus-visible` 规则里再声明 `border-radius`（权重压过全局；`tokens-usage.test.ts` 守着 skip-link）。
- `BaseLayout.astro` 的 `<head>` 里有一段内联脚本，本站样式 404 时自动刷新页面。改它时保留三点：带 `is:inline`；排在样式链接前面；`addEventListener` 的第三个参数是 `true`。`src/layouts/css-retry.test.ts` 守着第一、三点和刷新次数，守不到位置：改了 `<head>` 的顺序，要看 `dist/` 里它是不是还在第一个 `<link rel="stylesheet">` 之前。别把脚本失败也算进来：脚本取不到页面照样能读，广告拦截插件拦掉脚本时还会误刷。
- 「关于博主」页的照片由 `PlaceList.astro` 在构建时处理，宽高只从 `getImage` 返回的 `attributes` 取，别读原图的 `src.width` / `src.height`：读了 Astro 会把原图也发布到 `dist/_astro`，手机照片就会带着定位上网。单测守不到这一点，改完看 `dist/_astro` 里这些照片是不是只有 `.webp`。
- 「关于博主」页的正文和 `PLACES` 里的地点说明是负责人逐字确认过的，要改字先问负责人。
- 友链只放在友链页，「关于博主」页不放友链内容（负责人定的）。友链列表是 `FriendRows.astro`，头像是 `FriendAvatar.astro`；换链三步是 `FriendSwap.astro`，里面的本站信息是 `FriendInfoCode.astro`，代码框和复制是 `CopyCode.astro`。友链页的文字由负责人逐字确认过，改字先问。
- 做复制按钮时，退回 `document.execCommand('copy')` 要看它的返回值：失败时返回 `false`，不抛错，只靠 `try / catch` 会误报「已复制」。这个办法借用的临时输入框会带走焦点，用完要还给原来的元素，否则键盘用户再按 Tab 会跳回页面开头。写法照 `ContactCard.astro` 的 `copyText`；单测只守返回值和提示那句话（`src/components/copy-feedback.test.ts`），不守焦点。
- `ContactCard.astro` 和 `CopyCode.astro` 各有一份 `copyText`，是有意写两份的，别抽成共用文件：一旦共用，Astro 会把这两段脚本从页面内联改成外部 `.js`，后面的脚本跟着推迟，友链页评论区的加载动画就不出现了。给别的组件脚本抽共用代码时，也要比一下构建后页面的外部脚本数。两段脚本共用文件，`src/layers.test.ts` 会报错；登记到 `SHARED_BY_SCRIPTS` 就不再拦，登记前先照 `test-engineer.md` 数一遍友链页的加载动画。
- 搜索（`SearchPanel.astro`）和评论（`Comments.astro`、`CommentsTwikoo.astro`）的脚本有意用 `is:inline` 直接写在页面里，别搬到 `src/scripts/`。搬出去以后，文章页的搜索要等分享按钮的外部脚本下载完才能用；评论脚本会变成外部文件，上线切换时可能 404，「评论没有加载出来」的提示也会一起失效。试过的结果见 `docs/specs/SPEC-7-layering.md` 第 7 节。
- 判断图片取没取到，先看 `complete`、`currentSrc`、`naturalWidth`，没有结果再监听 `load` / `error`：图片可能在脚本运行前就失败了，那时再监听等不到事件。写法照 `FriendAvatar.astro`。
- 改完记得刷新 `dist/` 里的东西不要入库（`.gitignore` 已忽略）。
