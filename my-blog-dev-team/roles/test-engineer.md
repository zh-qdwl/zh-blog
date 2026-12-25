# 测试工程师 · my-blog 项目补充

**没有独立的测试 / 预发环境**：合入前在本机跑门禁与本地预览，合入后在生产地址做线上复核（事后验收）。本机命令：`npm test`（Vitest 纯 TS 单测）+ `npm run build`（构建通过）+ `npm run check`（`astro check` 类型检查）+ `npm run dev` 本地预览看页面。

## 怎么测

- **单测**：`npx vitest run` 跑 `src/**/*.test.ts`；数据层逻辑（`src/lib/`）必须能被单测覆盖。
- **构建**：`npm run build` 必须过；页面能出是底线。
- **类型检查**：`npm run check`（`astro check`）必须过，0 error。
- **页面**：起 `npm run dev`（http://localhost:4321），看改到的路由（README「页面路由」：`/`、`/blog`、`/blog/[slug]`、`/tags`、`/tags/[tag]`、`/categories`、`/categories/[category]`、`/series`、`/series/[series]`、`/archive`、`/activity`、`/guestbook`、`/friends`、`/about`、`/rss.xml`、`/search.json`、`/404`）。
- **对比度**：`src/styles/tokens.test.ts` / `contrast.test.ts` 守着明暗两套主题的对比度，改样式后别跳过。
- **线上复核（事后验收）**：负责人合入 `master` 后 Cloudflare Workers Builds 自动构建并部署到生产地址 `https://blog.zhgyx.dpdns.org/`；在该地址用真实浏览器复看改到的路由（按需 375px / 桌面宽度、亮 / 暗主题），确认线上表现与预期一致。

## 报告

- 写进 `docs/tests/`（`README.md` 有格式）。
- 环境字段：合入前的本机测试写「本机」；线上复核注明生产地址 `https://blog.zhgyx.dpdns.org/`。

## 常见坑

- 用脚本启动本机的 Chrome，别直接 `chromium.launch()`，有没有界面都一样。每次用全新的配置目录启动，Chrome 都会拿空密码试一次 Windows 登录，记成一次失败登录，次数多了会锁定账户。先建一个临时目录，在里面写好 `Local State` 文件，内容是 `{"password_manager":{"os_password_blank":false,"os_password_last_changed":"18900000000000000"}}`，再用 `chromium.launchPersistentContext(目录, { channel: 'chrome' })` 启动。尽量一次启动跑完，要干净的环境就用 `ctx.browser().newContext()`。
- `.astro` 组件没单测：页面改动要看 `npm run build` 输出 + 浏览器里实际页面，不能只凭 `npm test` 绿。
- 量布局要带滚动条：无头浏览器默认隐藏滚动条，内容区比 Windows 上实际看到的宽 15px，断点附近容易把重叠误判成不重叠。Playwright 加 `ignoreDefaultArgs: ['--hide-scrollbars']`。改窗口宽度或切换桌宠后等 300ms 再读数。
- 线上复核等构建完成 2 分钟后再开始：之前新旧版本会混着出现，容易误判。
- `/_astro/` 下的样式取不到时页面会自动刷新，同一个文件最多 3 次，第 3 次在约 11 秒处。用 Playwright 拦截 `/_astro/about.*.css` 返回 404 就能在本机模拟；要判断「不再刷新」，至少观察 26 秒。带锚点的链接刷新后停在页面顶部是已知限制，不算缺陷。
- 看响应式图片下载了哪一档，用 `currentSrc` 或文件大小，别用 `naturalWidth`：带 `srcset` 时它会按屏幕倍率折算。图片是懒加载的，先滚进视口再量。
- 测复制时，用例要串行跑：同一个浏览器里的页面共用剪贴板。Windows 剪贴板会把换行变成 `\r\n`，比对时忽略。复制失败也要测：让 `navigator.clipboard` 不可用、`document.execCommand('copy')` 返回 `false` 或抛错，按钮不该显示「已复制」；再用键盘操作一遍，看失败后按 Tab 会不会跳回页面开头。
- 在生产地址每打开一次文章页，真实浏览量就加一。线上复核不是在验浏览量时，拦掉评论服务的请求（地址是 `src/consts.ts` 的 `envId`）。
- 模拟评论脚本取不到：拦 `cdn.jsdelivr.net` 上路径含 `twikoo` 的请求，规则要能匹配重试时带的 `?retry=1`。评论出没出来，看 `#comments` 里有没有 `.tk-submit`，别找 `#twikoo-mount`，Twikoo 初始化后会换掉它。
- 友链页评论区的加载动画（点阵）是抢时间出来的：它的脚本只晚 40 毫秒，打开 30 次就从 30 次都出现掉到 13 次。改了 `BaseLayout.astro` 的脚本，或让几段脚本共用了文件，要重新打开友链页 30 次数一遍，不少于 27 次。留言页本来就没有这个动画。
- 重构类改动可以拿构建结果和改动前逐字节比。两边要在同一天构建：首页「近 30 天更新」按日期算。首页「已运行」的数字（`data-uptime`）每次构建都会变，比的时候忽略。
- 判断打字猫的键有没有松开，不能只数帧数：大肥鱼卡住时帧数不变。要读引擎里还按着几个键：拦下 `/_astro/catEngine*.js`，把 `heldKeys=new Map` 换成 `heldKeys=(window.__eng=this,new Map)`。普通猫看 `__eng.heldKeys.size` 和 `__eng.catTail.heldVks.size`，大肥鱼看 `__eng.dafeiyu` 里 `leftHand`、`rightHand`、`tail` 的 `heldVks.size`，都是 0 才算松开。普通猫要在 15 秒内看，超过了引擎会自己松开。鼠标键看 `__eng.mouseLeftDown` 和 `__eng.mouseRightDown`，都是 `false` 才算松开；要在鼠标停下 10 秒内看，过后引擎也会自己松开。
- 测「切到别的标签页」：Playwright 默认让每个页面都算有焦点，切走也收不到 `blur`。先用 CDP 的 `Emulation.setFocusEmulationEnabled` 传 `{ enabled: false }` 关掉。「切到别的窗口」在无界面的 Chrome 里测不了，弹出新窗口后原页面仍算有焦点，只能发一个模拟的 `blur` 代替。
- 量看板娘多久出来、有没有重复下载时，别用 Playwright 的 `route`：只要用了它，整个页面的浏览器缓存都会关掉，每个文件都要多下一次。要控制快慢，把人物文件放到本机服务器上；要挡外网，用启动参数 `--host-resolver-rules`。本机服务器给每个文件固定延时，看不出「一起下」和「先后下」的差别，所以还要连真实网络量，新旧两版交替着跑。这类对时间敏感的用例要单独跑，机器太忙时不准。
- 判断看板娘的人物出没出来，除了看画布有没有画过，还要核对截图：代码自己也靠「画布画过」来判断，只看它查不出毛病。`tororo` 是白猫，截图文件本来就小，别当成空的。
- 看板娘有一处原有问题，别误判成这次改坏的，修好后把这条删掉：从 `izumi` 换到 `tsumiki`，人物身下会多一团黄绿色，直接打开 `tsumiki` 就没有。
- 被测分支改过 `src/build/code-highlight.ts` 或 `src/build/table-wrap.ts` 时，构建前先删 `node_modules/.astro`，否则测到的是旧结果。
- 本机不计数也不显示浏览量。要在本机验它，照 `docs/specs/SPEC-3-article-page-extras.md` §5「怎么测才不碰线上数据」：正式域名 + 本机 `dist/` + 假计数服务。
- 评论四档 provider（`COMMENTS.provider`）：当前配置是 `twikoo`（`COMMENTS.provider = 'twikoo'`，`envId` 已配）；四档由 `COMMENTS.provider` 一行切换，`none` 是零后端静态卡档。
