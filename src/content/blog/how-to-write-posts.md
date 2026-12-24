---
title: 用 Astro 写博客：一篇文章就是一个 Markdown 文件
description: 文章信息写在文件开头，Astro 构建时会检查有没有漏填、写错。这篇讲字段怎么定义、文件怎么变成网页、改名后旧链接怎么办，以及草稿怎么处理。
pubDate: 2026-08-10
updatedDate: 2026-12-24
category: 教程
tags: ['教程', '指南']
pinned: false
---

用 Astro 写博客，不需要数据库，也不需要管理后台。一篇文章就是仓库里的一个 Markdown 文件，标题、日期这些信息写在文件开头，构建时 Astro 会检查它们有没有漏填、写错。

用官方的博客模板新建项目，会带上一份字段定义和文章页面，可以在它的基础上改：

```bash
npm create astro@latest -- --template blog
```

## 一、一篇文章长什么样

在 `src/content/blog/` 下新建 `learn-astro.md`：

```md
---
title: 学 Astro
description: 从新建项目到写出第一篇文章
pubDate: 2026-12-24
tags: ['Astro']
---

从这里开始写正文，用 Markdown 语法。
```

两行 `---` 之间的部分叫 frontmatter，每行一个字段。

## 二、定义有哪些字段

字段由你自己定，写在 `src/content.config.ts` 里。Astro 把一组同类文件叫作一个**内容集合**，下面定义了一个叫 `blog` 的集合：

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  // 哪些文件算文章
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  // 每篇文章有哪些字段
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
```

- 什么都不加的是必填，比如 `title`。
- 加了 `.optional()` 的可以不填。
- 加了 `.default(…)` 的也可以不填，不填就用括号里的值。
- `z.coerce.date()` 会把 `2026-12-24` 这样的写法转成日期。

## 三、漏填、写错时会怎样

比如漏了 `title`，`npm run build` 会停下来，并说明是哪个集合、哪篇文章：

```text
[InvalidContentEntryDataError] blog → learn-astro data does not match collection schema.
```

接下来几行会列出有问题的字段、原因和文件路径。`tags` 写成了一个字符串，或者 `pubDate` 写成了「明天」，也一样会报错。

有两种错默认查不出来。

一种是 `pubDate:` 后面忘了填。空值会被转成 1970-01-01，构建照样成功。

另一种是可选字段的名字拼错了。比如把 `tags` 写成 `tagss`，构建也会成功，只是这篇文章没有标签。想让它报错，在字段定义后面加上 `.strict()`，没定义过的字段就不允许出现：

```ts
schema: z.object({
  // 字段同上
}).strict(),
```

## 四、把文件变成网页

定义了集合，还要有一个页面来显示文章。新建 `src/pages/blog/[slug].astro`：

```astro
---
import { getCollection, render } from 'astro:content';

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { post },
  }));
}

const { post } = Astro.props;
const { Content } = await render(post);
---

<h1>{post.data.title}</h1>
<Content />
```

`getStaticPaths` 列出要生成哪些页面，一篇文章一个。`post.data` 里是 frontmatter 的字段，`<Content />` 是正文。

如果有文章放在子文件夹里，这个页面的文件名要改成 `[...slug].astro`，否则构建会报错。

## 五、文件名就是网址

`post.id` 由文件名得来，所以 `learn-astro.md` 的网址是 `/blog/learn-astro/`。

大写字母和空格会自动转换，`My First Trip.md` 会变成 `my-first-trip`。建议一开始就用小写英文加连字符，文件名和网址一致，好找。

想单独指定网址，可以在文件开头加一行 `slug: my-trip`，它会代替文件名。前面用了 `.strict()` 的话，`slug` 也要加进字段定义。

文章发布以后，网址不要随便变。改了文件名，网址就跟着变，别人收藏的旧链接会打不开。非改不可的话，在 `astro.config.mjs` 里加一条跳转：

```js
export default defineConfig({
  redirects: {
    '/blog/old-name': '/blog/learn-astro/',
  },
});
```

静态站点里，Astro 会在旧网址上生成一个自动跳转的页面。如果托管平台支持自己设置跳转，用平台的更好，能返回 301 状态码，告诉搜索引擎网址已经永久更换。Cloudflare 上的写法见[《用 Cloudflare Workers Builds 部署 Astro 博客》](/blog/deploy-on-cloudflare/)。

## 六、草稿

前面定义了 `draft` 字段，但 Astro 不会自动隐藏草稿，要在读取文章时自己过滤：

```ts
const posts = await getCollection('blog', ({ data }) => !data.draft);
```

首页、文章列表、标签页、RSS，凡是读取文章的地方都要过滤，漏掉一处，草稿就会露出来。最好写成一个函数，大家都从它这里取：

```ts
// src/lib/posts.ts
import { getCollection } from 'astro:content';

export function getPublishedPosts() {
  return getCollection('blog', ({ data }) => !data.draft);
}
```

想在本地预览时看到草稿、正式构建时不发布，把条件改成 `import.meta.env.DEV || !data.draft`。

草稿只是不生成网页。仓库是公开的话，别人仍然能在仓库里看到它。

## 参考资料

- [Content collections](https://docs.astro.build/en/guides/content-collections/)：定义集合、检查字段、过滤草稿
- [Content Loader API](https://docs.astro.build/en/reference/content-loader-reference/)：`glob()` 的参数，以及文件名怎么变成 `id`
- [Routing](https://docs.astro.build/en/guides/routing/)：`[slug]` 和 `[...slug]` 的区别，以及 `redirects`
- [`InvalidContentEntryDataError`](https://docs.astro.build/en/reference/errors/invalid-content-entry-data-error/)：字段不符合定义时的报错
