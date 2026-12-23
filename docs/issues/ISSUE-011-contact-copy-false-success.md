---
id: ISSUE-011
title: 邮箱复制失败时，“联系我”卡片的按钮仍显示“已复制”
status: verified
owner: leader-my-blog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - REQ-005（PR 19）里架构师、文档工程师提出，见 DevOps 收尾评论 7983771490 末段
  - 负责人 zhanghao 2026-12-23 在 leader 窗口拍板立项，原话「立项修掉」
---

# ISSUE-011 · 邮箱复制失败时，“联系我”卡片的按钮仍显示“已复制”

## 现象

邮件联系卡片上有个「复制」按钮，用来复制邮箱地址。浏览器没让复制时，按钮照样变成「已复制」。读者以为复制好了，粘贴出来却是空的，或是之前复制的别的内容。

两个页面都有这张卡片：

- `/about/`「关于博主」，标题是「联系我」
- `/guestbook/`「留言」，标题是「私下联系」

平时很少碰到：正式网站是 https，浏览器一般都允许复制。只有新的复制接口不可用或被拒绝，退回的旧办法也失败时才会出现。

## 复现

leader 读代码得出，立项时没有实测，请测试工程师在修前基线里确认。

1. 打开 `/about/`，在页面里让 `navigator.clipboard.writeText` 抛错、`document.execCommand('copy')` 返回 `false`
2. 点「联系我」卡片里的「复制」
3. `/guestbook/` 的「私下联系」卡片同样操作一遍

## 期望与实际

- **期望**：复制失败时不显示「已复制」，读者能知道没复制成，并且能马上手动复制
- **实际**：显示「已复制」1.5 秒，没有任何失败提示

## 定位

- `src/components/ContactCard.astro:83-88`：退回 `document.execCommand('copy')` 后直接调 `done()`，没看返回值。它失败时返回 `false`，不抛错，所以 `catch` 接不住。
- 使用处：`src/pages/about.astro:52`、`src/pages/guestbook.astro:26`。
- 同样的问题在友链的代码框里已由 REQ-005 修好，写法见 `src/components/CopyCode.astro` 的 `copyText`：看返回值，失败时给出提示并替读者选中文字。
- 另外两处复制（`src/components/ArticleShare.astro`、`src/scripts/code-copy.ts`）只用新接口，不走 `execCommand`，没有这个问题，不在本件里。

## 修复方向与验收点

> 架构师落笔（2026-12-23）。改法在本机构建产物上试过，对比基线是 `master` `a52a4f9`，行号也以它为准。外部域名全部拦截，没有碰评论服务。

**问题已实测确认**：两个页面都一样。新接口被拒绝或不存在、旧办法又返回 `false` 时，按钮显示「已复制」，邮箱并没有进剪贴板。旧办法抛错时不误报，但点了没有任何反应。

### 怎么改

只改 `src/components/ContactCard.astro`，两个页面自动都好。

1. **判断**：照 `CopyCode.astro:63-86` 的 `copyText` 写，返回 `true` / `false`，看 `document.execCommand('copy')` 的返回值；它抛错也算失败。
   - **比 `CopyCode.astro` 多一步：把焦点还回去。** 旧办法要借用一个临时输入框，焦点会被它带走，键盘用户再按 Tab 就跳回页面开头。建输入框之前先记下 `document.activeElement`，移除输入框之后再对它调 `focus({ preventScroll: true })`。先还焦点，再选中邮箱。
2. **成功**：和现在完全一样，「已复制」1.5 秒，期间按钮不可点。如果上次的失败提示还在，清掉它。
3. **失败**：按钮保持「复制」；显示提示；替读者选中邮箱地址，按一次 Ctrl+C（手机上是系统的“复制”）就能复制。
4. **提示的字**：沿用 `CopyCode.astro:61` 那句「复制失败，请手动选中上面的文字复制」，一个字不改，不用产品经理再确认。
5. **提示的位置**：`.contact-row` 的正下方，「打开邮件客户端」的上面。直接写在模板里：

   ```html
   <p class="contact-copy-hint" role="status" data-copy-hint></p>
   ```

   标签之间不能有任何字符，平时是空的，不占高度：

   ```css
   .contact-copy-hint { margin: -6px 0 14px; color: var(--text); font-size: 0.8rem; font-weight: 500; line-height: 1.6; }
   .contact-copy-hint:empty { display: none; }
   ```

   `-6px` 用来抵掉 `.contact-row` 的一部分下边距，让提示离邮箱框 8px，和友链代码框一致。
6. **手机上的可点范围**：按钮现在高 38px，`README.md:140` 要求 640 宽及以下不小于 40px。外观不变，只把可点范围往上下各扩一点：

   ```css
   @media (max-width: 640px) {
     .contact-copy { position: relative; }
     .contact-copy::after { content: ''; position: absolute; inset: -3px 0; }
   }
   ```

**【必须】不要把 `copyText` 抽成两边共用的文件。** 我先试的就是这个写法，会弄坏别的地方：

- 现在两段脚本都直接写在页面里。一旦共用一个文件，Astro 会改成外部 `.js`，多两个请求，后面的脚本跟着推迟。
- 结果是友链页评论区的加载动画不出现：1280 宽试了 10 次，10 次都没有；改前和只改卡片的写法 10 次都有。
- 代价是约 20 行判断写了两份。请在 `ContactCard.astro` 的注释里写明原因，免得以后有人顺手合并。

**单测**：加一条守卫，读两个组件的源码：

- 两个组件的提示是同一句话
- 两个组件里都没有不看返回值的 `document.execCommand('copy');`

修前红、修后绿。

**不改**：`CopyCode.astro`、`about.astro`、`guestbook.astro`、`tokens.css`、两页的正文。

### 验收点

**怎么造出失败**：在页面脚本运行之前注入。只点按钮，不要提交留言；拦掉 `twikoo.zhgyx.dpdns.org`。

```js
Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => undefined });
document.execCommand = () => false;
```

「新接口被拒绝」这一种，把 `get` 换成返回 `{ writeText: () => Promise.reject(new Error('denied')) }`。

- [ ] **A1 失败时说实话**：`/about/` 和 `/guestbook/`，新接口不存在、新接口被拒绝两种情况，旧办法返回 `false` 和抛错两种结果，共四种组合。点「复制」后按钮仍是「复制」，出现那句提示，邮箱地址被选中。修前返回 `false` 时显示「已复制」，抛错时没有反应。
- [ ] **A2 能马上手动复制**：A1 之后直接按 Ctrl+C，得到完整的邮箱地址，前后没有空格。
- [ ] **A3 成功时不变**：新接口成功、新接口被拒绝但旧办法成功，两种都显示「已复制」1.5 秒后变回「复制」，剪贴板里是邮箱，没有提示。
- [ ] **A4 失败后再成功**：先失败一次，再让它成功，提示消失，显示「已复制」。
- [ ] **A5 平时版面不变**：没点按钮时，两个页面在 320 / 375 / 768 / 1280 宽下，每个元素的位置和大小与修前相同。“随机推荐”每次不同，比对前先固定 `Math.random`。
- [ ] **A6 提示看得清**：明暗两套主题、320 和 1280 宽，提示不溢出、不盖住别的内容。提示出现时卡片会变高约 29px，这是正常的。
- [ ] **A7 没有连带影响**：`/friends/` 构建出来的 HTML 与修前相同；`/about/` 和 `/guestbook/` 的外部脚本数与修前相同，都是 1 个。
- [ ] **A8 键盘**：用 Tab 走到「复制」，按 Enter 复制失败后，焦点仍在「复制」上，再按 Tab 到「打开邮件客户端」。修前跳回页面开头的「跳到正文」。
- [ ] **A9 手机可点范围**：320 / 375 / 640 宽，「复制」的可点高度不小于 40px，按钮外观仍是 57×38。修前可点高 38px。
- [ ] **A10 门禁**：`npm test`（含新守卫）、`npm run build`、`npm run check` 0 error。

**没有验证**：Safari、Firefox、真机。
