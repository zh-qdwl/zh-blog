---
id: SPEC-3
title: 文章页小件（代码一键复制 / 浏览量显示 / 文首摘要）· 技术方案
status: draft          # draft → confirmed
owner: 架构师
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - docs/requirements/REQ-003-article-page-extras.md（9b7a1dc）
  - docs/design/REQ-003-article-page-extras/prototype.html（27f7220）
---

# SPEC-3 · 文章页小件

> 架构师落笔（2026-12-22）。行号以 `origin/master` `a22312b` 为准；ISSUE-007 会先合入并改到 `base.css` 与 `selection-flower.js`，编码前先 rebase，行号按内容对。
> 长相与交互以原型 `27f7220` 的推荐项为准（首行让位 / 标签另起一行 / 浅底框 + 小标）。本页写死原型定不了的技术契约；与原型实现写法不同的只有一处：浏览量的占位方式（§3.2）。

## 1 · 目标

任意一篇文章里，读者能一键复制每段代码、在正文前看到摘要、不滚动就看到真实的浏览量；浏览量拿不到时什么都不显示，页面不跳动。

### 先回答：现有评论服务能不能给出浏览量

**能，而且不需要滚动到评论区。**

| 问题 | 结论 | 依据 |
|---|---|---|
| 有没有计数接口 | 有。`COUNTER_GET` 按文章地址加一，再返回累计次数 | 评论服务源码 `twikoo-cloudflare` `src/index.js:1075` |
| 线上部署的版本支不支持 | 支持。不带 `url` 调用，返回计数函数自己的「参数"url"不合法」；调用一个不存在的接口，返回「请更新 Twikoo 云函数」 | 2026-12-22 实测。前一种调用在写库之前就报错，没有产生计数 |
| 博客页面能不能直接调 | 能。跨域预检对 `https://blog.zhgyx.dpdns.org` 返回 204 并放行 | 同上 |
| 要不要先加载评论组件 | 不用。它是独立的 POST 接口 | 同上 |

**还没证实的一点**：线上数据库里计数表是否存在。只有真实计数一次才能知道，那会写入线上数据，所以没有做。建表脚本 `schema.sql` 里有这张表，且与评论表在同一个脚本里，评论在线上可用，所以判断它在。万一不在，页面表现是不显示浏览量，补跑一次建表脚本即可（语句是「不存在才建」）。

## 2 · 改动清单

| 文件 | 改什么 |
|---|---|
| `src/lib/page-views.ts`（新） | 浏览量的纯函数与请求函数（§3.2） |
| `src/lib/page-views.test.ts`（新） | 单测 |
| `src/components/ArticleViews.astro`（新） | 浏览量占位元素、样式、客户端脚本 |
| `src/lib/code-copy.ts`（新） | 复制按钮的文案、复位时长、可读名称（§3.1） |
| `src/lib/code-copy.test.ts`（新） | 单测 |
| `src/scripts/code-copy.ts`（新） | `mountCodeCopy(article)`：插按钮、绑事件 |
| `src/pages/blog/[...slug].astro` | `:97-101` 换成 `<ArticleViews />` 加单独一行的标签（`:95-96` 的阅读时长不动）；`.article-header` 末尾加摘要；脚本里挂 `mountCodeCopy` |
| `src/styles/base.css` | 加 `.code-copy`、`.code-copy-hint`（正文区样式都在这里，按钮又是脚本动态创建的，不能用组件内样式） |

**不改**：`src/consts.ts`、`tokens.css`、`Comments.astro` 与 `comments/` 下全部组件、`src/lib/comments.ts`、`selection-flower.js`、`astro.config.mjs`、`package.json` 与锁文件。不加依赖，不加令牌。

## 3 · 契约

### 3.1 代码一键复制

- **范围**：`.prose pre` 里带 `<code>` 的，每段一个按钮。行内代码没有。
- **按钮**：`<button type="button" class="code-copy" data-copy-state="idle|success|error">`，作为 `<pre>` 的**第一个子元素**，右浮动。样式照原型 `:197-236`。
  - 按钮自己写 `position: relative`，不拿 `<pre>` 当定位参照。触屏上 `<pre>` 是 `static`，鼠标设备上是 `relative`，靠它定位会一边对一边错。
  - 按钮文字是直接的文本节点，不包 `<span>`：`base.css:365` 会在暗色主题下强制改写 `.astro-code span` 的颜色。
- **复制内容** = `code.textContent`，不加工。
- **文案与时长**（`src/lib/code-copy.ts` 导出，组件与单测共用）：

  | 状态 | 按钮文字 | `aria-label` | 多久复位 |
  |---|---|---|---|
  | idle | 复制 | 复制第 n 段代码 | — |
  | success | 已复制 | 已复制第 n 段代码 | 2600ms，直接引用 `SHARE_RESET_MS`；期间再点重新计时 |
  | error | 重试 | 重试，复制第 n 段代码 | 不自动复位，复制成功才离开 |

- **失败**：`<pre>` 后面插入 `<p class="code-copy-hint">复制失败，请手动选中上面的代码复制</p>`（每段最多一条，成功后移除），并选中这段代码。
- **AI 架构师拍板：失败就是失败，不再试旧式 `execCommand`。** 依据：验收写的是「浏览器拒绝写剪贴板时出现失败提示」；站内最近的同类实现 `ArticleShare.astro` 也不试；线上是 https，新式接口可用；失败时已替读者选中代码，再按一次系统复制即可。`navigator.clipboard` 不存在时同样走失败。
- **读屏**：脚本创建一个 `.sr-only` 的 `role="status"` 区域，播报「第 n 段代码已复制」或失败提示。
- **没有 JavaScript 时没有按钮**：按钮只由脚本插入，不写进 HTML。
- **AI 架构师拍板：不改开花脚本。** `mountCodeCopy(prose)` 放在挂载开花的代码**之后**调用。本站用系统字体，开花通常是同步挂载的，收集文字时按钮还不存在。个别情况下按钮文字被收进去，后果也只是跨代码块拖选时右上角可能多一两朵花，和选中首行代码时一样，不值得为它多改一个文件。

### 3.2 浏览量

**请求**（每次打开文章发一次，页面脚本执行时立即发，与滚动无关）

```
POST <COMMENTS.twikoo.envId>
Content-Type: application/json
credentials: omit

{ "event": "COUNTER_GET", "url": "/blog/tmux-guide/", "title": "<document.title>" }
```

| 字段 | 要求 |
|---|---|
| `url` | 构建期算好的 `normalizeCommentPath(Astro.url.pathname)`，与评论用同一个键。不读 `location.pathname`：带不带尾斜杠会被当成两篇 |
| `title` | **必传且非空**。服务端直接写进非空字段，漏传会报错，表现为「永远没有数字」 |
| `accessToken` | **不传，响应里带回来的也不存**。它是评论者的身份，浏览量不该动它 |

**响应**：成功 `{ "time": <正整数>, "accessToken": "…" }`；失败时 HTTP 仍可能是 200，只有 `message` 没有 `time`。所以**只认 `time` 是正整数**，其余一律当作拿不到。

**函数**（`src/lib/page-views.ts`）

```ts
export const VIEWS_TIMEOUT_MS = 5000;

/** 能计数时返回服务地址，否则 null。只有 provider 是 twikoo 且 envId 是 http(s) 地址才算 */
export function viewsEndpoint(cfg: CommentsConfigLike): string | null;

/** 只在正式域名上计数 */
export function shouldCountViews(hostname: string, siteHostname: string): boolean;

/** time 是正整数才返回，否则 null */
export function parseViewCount(payload: unknown): number | null;

/** 请求一次。超时、网络错误、非 2xx、响应不合法都返回 null，绝不抛出 */
export function fetchViewCount(opts: {
  endpoint: string; path: string; title: string;
  timeoutMs?: number; fetchImpl?: typeof fetch;
}): Promise<number | null>;

/** 「· 129 次浏览」，不加千分位 */
export function formatViews(n: number): string;
```

**显示**

- `viewsEndpoint` 返回 `null`（评论关闭，或换成别的评论服务）时，占位元素和脚本都不输出。
- 占位元素在阅读时长之后，**初始为空**，只在拿到数字后写入文字。现有的 `hidden` 元素与 `#post-views` 删掉。
- **预留宽度，防止换行跳动**：`.views { min-width: 7.5em; white-space: nowrap; }`，为空时用 `::before { content: '\200b' }` 撑住行高。原型是「有数字才占位」，屏幕窄或带「更新于」时，数字会把这一行挤成两行。实测：

  | 宽度 | 标题信息 | 不预留时下移 | 预留后 |
  |---|---|---|---|
  | 320 | 任意日期 | 28px | 0 |
  | 414 | 带「更新于」 | 29px | 0 |
  | 360 / 375 / 1280 | 现有几种组合 | 0 | 0 |

  7.5em 是 98.4px，5 位数实测 84.8px，6 位数也放得下。
- 标签放进 `<span class="post-tags">`，`flex-basis: 100%` 独占一行；没有标签时不输出这个元素。
- 出现时淡入，时长用 `var(--dur)`；减弱动态效果由 `motion.css` 统一处理，不用另写。
- **元素不能用 `id="twikoo_visitors"`**：评论组件加载后会找这个 id 再计一次数，一次打开会算成两次。

**本机与预览环境怎么隔离（AI 架构师拍板）**：`location.hostname` 不等于 `Astro.site` 的域名就**不发请求、不显示**。评论组件自己对 localhost 也是这么做的。

- 线上只有一套评论服务，本机打开一次就会给真实数字加一，按域名挡住最省事也最难误用。
- 代价：`npm run dev` 里看不到浏览量，要用 §5 的办法看。通过 Cloudflare 的 `*.pages.dev` 地址访问也不计数、不显示。
- 不采用「本机用另一个键计数」：那样会往线上数据库写测试数据。

### 3.3 文首摘要

- 放在 `.article-header` 内、`.post-meta` 之后：

  ```html
  <section class="article-summary" aria-label="摘要">
    <p class="as-label">摘要</p>
    <p class="as-text">{description}</p>
  </section>
  ```

- 内容就是 `post.data.description`，与列表页 `PostCard.astro:34` 同源，不截断。构建时写进 HTML，不依赖 JavaScript。
- `description` 去掉空白后为空时不输出整块。
- 样式照原型 `:251-254`，写在 `[...slug].astro` 的 `<style>` 里。

### 3.4 对外契约

URL 路由、`src/consts.ts` 字段、内容集合字段：**无变更**。单仓，没有跨仓契约。

## 4 · 变更

**非破坏性。** 有两处看得见的排版变化，都已由负责人或产品经理确认：标签另起一行；正文因摘要整体下移（1280 宽实测约 130px）。

约束核对：HC-1 不碰（只用现有令牌）；HC-2 不碰。没有碰到红线。

## 5 · 验收 checklist

### 先看：怎么测才不碰线上数据

用正式域名打开页面，但内容全部来自本机 `dist/`，计数服务用假的。这样 `location.hostname` 是正式域名，计数逻辑会真的跑，又一个外部请求都不发。已实测可行：

```js
const HOST = 'blog.zhgyx.dpdns.org';
const counts = {};
await context.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.hostname === HOST) {
    const p = decodeURIComponent(u.pathname);
    return r.fulfill({ path: DIST + (p.endsWith('/') ? p + 'index.html' : p) });
  }
  if (u.hostname === 'twikoo.zhgyx.dpdns.org' && r.request().postDataJSON()?.event === 'COUNTER_GET') {
    const { url } = r.request().postDataJSON();
    counts[url] = (counts[url] ?? 0) + 1;
    return r.fulfill({
      headers: { 'access-control-allow-origin': 'https://' + HOST, 'content-type': 'application/json' },
      body: JSON.stringify({ time: counts[url] }),
    });
  }
  return r.abort();
});
await page.goto(`https://${HOST}/blog/tmux-guide/`);
```

- 请求被拦掉时，浏览器自己会在控制台打一行 `Failed to load resource`，这不算页面报错。判「不报错」看 `pageerror` 和未处理的 Promise 拒绝。
- 测真实剪贴板可能覆盖本机剪贴板，先告诉在用这台机器的人。

### 代码一键复制

- [ ] **C1** `/blog/tmux-guide/` 有 15 个 `.code-copy`，`/blog/gvm-go-version-manager/` 有 9 个，6 篇合计 26 个，都等于该页 `.prose pre` 的数量；`.prose :not(pre) > code` 里没有按钮。
- [ ] **C2** 逐个点击 26 个按钮，剪贴板内容与 Markdown 源里的代码逐字一致（换行统一成 `\n` 再比）。
- [ ] **C3** 成功后按钮文字为「已复制」，`data-copy-state="success"`，约 2600ms 后回到「复制」；1500ms 时再点一次，从第二次点击起重新计时。
- [ ] **C4** 分别让 `writeText` 拒绝、让 `navigator.clipboard` 不存在，点击后：按钮变「重试」，代码块下方出现失败提示，这段代码被选中，没有 `pageerror`；连点三次提示仍只有一条；恢复剪贴板后再点，变「已复制」且提示消失。
- [ ] **C5** 触屏模拟（375×812，`hasTouch` + `isMobile`）不悬停就看得到按钮，点按有效，可点高度不小于 40px。键盘 Tab 能到，焦点轮廓可见，`aria-label` 含「第 n 段」，Enter 和空格都能触发。
- [ ] **C6** 1280、768、375 的鼠标设备和 375 触屏：26 段的按钮矩形与代码文字矩形零重叠，按钮不超出代码块。**鼠标和触屏都要测**，两者的 `<pre>` 定位方式不同。
- [ ] **C7** 暗色主题下三种状态的按钮文字颜色等于对应令牌，没有被代码高亮的颜色盖掉。

### 浏览量

- [ ] **V1** 用上面的办法打开文章、不滚动：标题信息行出现「· 1 次浏览」。请求恰好一次，请求体只有 `event`、`url`、`title` 三个字段，`title` 非空。
- [ ] **V2** 重新打开同一篇，数字变大；打开另一篇，从自己的数字开始。`/blog/tmux-guide` 与 `/blog/tmux-guide/` 用的是同一个 `url`。
- [ ] **V3** 滚动到评论区并让评论组件真正加载后，`COUNTER_GET` 仍然只有一次。这一条要额外放行 `cdn.jsdelivr.net` 的 `twikoo.min.js`，发往评论服务的其他请求照旧拦掉。
- [ ] **V4** 数字出现前后，`.post-tags`、`.article-summary`、`.prose` 的顶部坐标差为 0：6 篇 × 1280 / 375，外加 320 宽；再造一篇带 `updatedDate` 的临时文章测 414 宽（现有 6 篇都没有这个字段，**不造就测不到会跳的情况**），测完删掉。
- [ ] **V5** 以下每种情况都看不到「次浏览」字样和横线，没有 `pageerror`，正文正常：请求被拦；HTTP 500；返回 `{"message":"x"}`；返回 `{"time":0}`；一直不返回（等满 6 秒）。
- [ ] **V6** 在 `http://localhost` 打开文章，一次 `COUNTER_GET` 都不发，也不显示浏览量。
- [ ] **V7** 临时把 `COMMENTS.provider` 改成 `none` 后构建：文章页 HTML 里没有浏览量占位元素，打开不发计数请求、不报错。测完还原。
- [ ] **V8** 评论区加载规则不变：`git diff origin/master -- src/components/Comments.astro src/components/comments src/lib/comments.ts src/consts.ts` 为空；打开 tmux-guide 不滚动，不请求 `twikoo.min.js`；滚到评论区顶部距视口底部 400px 以内时才请求。
  - **不要逐篇比「不滚动时有没有加载」**：摘要把评论区推低约 130px，deploy-on-cloudflare 在 1280×800、hello-world 在 1920×1080 会从「加载」变成「不加载」。规则没变，是页面变长了。

### 文首摘要与整体

- [ ] **S1** 6 篇的 `.as-text` 文字与 `/blog/` 列表里同一篇的摘要逐字一致，位置在 `.prose` 之前。
- [ ] **S2** 关闭 JavaScript：摘要可见，没有复制按钮，没有「次浏览」字样。
- [ ] **S3** 明暗两套主题 × 1280 / 375：无横向溢出，新增元素不遮挡正文、目录、分享区；新增文字对比度不低于 4.5:1。
- [ ] **S4** 打开文章并滚到底，请求的域名不超出这几个：本站、`static.cloudflareinsights.com`、`cdn.jsdelivr.net`、`twikoo.zhgyx.dpdns.org`，以及改动前评论区加载后本来就有的。
- [ ] **S5** ISSUE-007 不回归：桌面 1280 下正文末尾到评论区仍是 48px，选中正文时花仍长在字背后；复制失败提示出现后，画布高度仍等于正文高度。

### 门禁

- [ ] **G1** `npm test` 全过，含新增的两个测试文件（用例见 §8）；`npm run build`、`npm run check` 通过。
- [ ] **G2** 改动面等于 §2 清单；`tokens.css`、`package.json`、锁文件无 diff；新样式无裸色值、裸时长、裸圆角。

### 合入后线上复核

- [ ] **P1** 在生产地址打开 tmux-guide，不滚动，5 秒内出现「N 次浏览」；刷新一次，N 变大；再打开 hello-world，数字独立。**每打开一次都会计入真实浏览量**，这几次就够，其余复核请拦掉 `twikoo.zhgyx.dpdns.org`。
- [ ] **P2** P1 没有数字时，先看 `COUNTER_GET` 响应里的 `message`。提示没有计数表，就补跑一次评论服务的建表脚本（要负责人的 Cloudflare 授权）。

**需求 17 条的对应**：复制 6 条 → C1–C6；浏览量 7 条 → V1 + P1、V2 + P1、V2、V4、V5、V7、V8；摘要 2 条 → S1、S2；整体 2 条 → S3 + C7、S4。

## 6 · 回滚方案

revert 本件的合并提交即可，页面回到现状。线上计数表里已累计的数字留着，不影响评论，重新上线后接着累计。没有不可逆项。

## 7 · 实现方案

- **顺序**：等 ISSUE-007（PR 12）合入后 rebase 再编码（负责人已拍板）。两件事都改 `base.css`。
- **职责**：能单测的判断都在 `src/lib/`；`ArticleViews.astro` 只负责占位和调用；`src/scripts/code-copy.ts` 只管 DOM。
- **以下下放实现**：私有函数拆分、图标写法、注释措辞、测试用例的组织。

| 风险 | 说明与应对 |
|---|---|
| 线上计数表不存在 | 见 §1。表现为不显示，不影响阅读；P2 有补救办法 |
| 多一份服务调用 | 每次打开文章最多多 2 次请求和 1 行写入，与评论共用额度。数字见下面「免费额度」，按个人博客的访问量够用；超额或服务异常时浏览量按「拿不到」处理 |
| 同一 IP 的限流也共用 | 评论服务对每个 IP 默认限 250 次请求（`twikoo-func` 的 `MAX_REQUEST_TIMES`，实例回收才清零），浏览量也算在内。同一出口 IP 连续打开并读评论约 40 篇（原来约 60 篇）会被拦，评论暂时加载不出来。这是原有机制，本件不改；自动化测试要拦掉评论服务 |
| 数字能被脚本刷高 | 计数接口本来就是公开的，不是这次引入。需求写明如实累计、不去重，这次不处理 |
| 换评论服务 | 浏览量随之不显示，计数留在旧服务里 |

**免费额度**（2026-12-22 查 Cloudflare 官方文档：[Workers](https://developers.cloudflare.com/workers/platform/limits/) · [D1](https://developers.cloudflare.com/d1/platform/pricing/) · [Pages](https://developers.cloudflare.com/pages/functions/pricing/)）

| 项目 | 免费额度（整个账号合计） | 打开一次文章 | 再滚到评论区 |
|---|---|---|---|
| Worker 请求 | 10 万次 / 天 | 最多 2 次（计数 + 跨域预检） | 原有的最多 4 次（2 次读取，各带预检） |
| D1 写入 | 10 万行 / 天 | 1 行；每篇的第一次是 2 行 | 0 |
| D1 读取 | 500 万行 / 天 | 约 5 行 | 随该文评论数增加 |

- **先到顶的是 Worker 请求**：每次都读评论，一天约 1.6 万次打开（现状约 2.5 万次）；都不读评论，约 5 万次。这是每个请求都带预检的最坏情况，预检结果浏览器会缓存，实际更宽。
- **用完的后果**：评论的读取和发表、浏览量一起停，到 UTC 0 点（北京时间 8:00）恢复。免费版不会产生费用。文章页是静态文件，不占额度，照常打开。
- **没有确认的**：账号是不是免费版、现在每天用了多少、同账号有没有别的 Worker 或 D1 库。要登录 Cloudflare 后台看。

## 8 · 生成物与校验

- 命令：`npm test`、`npm run build`、`npm run check`。
- `page-views.test.ts` 至少覆盖：
  - `viewsEndpoint`：twikoo + https 地址 → 地址；`none`、`giscus`、`waline`、空 `envId`、腾讯云环境 ID（不是网址）→ `null`。
  - `shouldCountViews`：正式域名 → true；`localhost`、`127.0.0.1`、`x.pages.dev`、`blog.zhgyx.dpdns.org.example.com` → false。
  - `parseViewCount`：1、129 → 原数；0、-1、1.5、`"5"`、`null`、`{message}` → `null`。
  - `fetchViewCount`：请求体字段恰好三个、`credentials` 为 `omit`；非 2xx、网络错误、超时都得到 `null` 且不抛出。
- `code-copy.test.ts` 至少覆盖：三种状态的文字、`aria-label` 带序号、复位时长等于 `SHARE_RESET_MS`。
- 文档工程师收尾：README 补三个小件的说明，以及「本机看不到浏览量是正常的」。
