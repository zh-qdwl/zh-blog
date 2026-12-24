---
title: 用 Cloudflare Workers Builds 部署 Astro 博客
description: 把代码仓库连到 Cloudflare，推送后自动构建上线。这篇讲配置文件、构建命令和域名怎么设，响应头和旧网址跳转怎么写，以及刚上线时样式可能取不到的原因。
pubDate: 2026-08-09
updatedDate: 2026-12-24
category: 部署
tags: ['部署', 'Cloudflare']
featured: true
---

静态博客不需要自己的服务器。把代码放在 GitHub 或 GitLab 上，连到 Cloudflare Workers Builds，以后每次推送，它会自动拉代码、构建、发布。

免费版的额度：访问静态文件免费，不限次数；构建每月 3000 分钟；一个版本最多 20,000 个文件，单个文件不超过 25 MiB。

下面讲的是构建后全是静态文件的 Astro 站点。

## 一、准备配置文件

在仓库根目录新建 `wrangler.jsonc`：

```jsonc
{
  "name": "my-blog",
  // 填创建这个文件的日期
  "compatibility_date": "2026-12-24",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page"
  }
}
```

- **`name`**：要和 Cloudflare 后台里 Worker 的名字一致，不一致会构建失败。
- **`directory`**：构建产物所在的目录，Astro 默认是 `dist`。
- **`not_found_handling`**：访问不存在的网址时，返回站点里的 `404.html`，状态码是 404。在 Astro 里，它由 `src/pages/404.astro` 生成。

再把 Wrangler 装进项目，这样每次构建用的都是同一个版本：

```bash
npm install -D wrangler
```

没有这个配置文件也能部署：Cloudflare 会认出 Astro，自动提一个 PR 补上配置。不过它会顺带装上 `@astrojs/cloudflare` 适配器，那是给服务端渲染用的，纯静态站点用不到，所以自己写更简单。

## 二、连接仓库

1. 在 Cloudflare 后台打开 **Workers & Pages**，点 **Create application**。
2. 选 GitHub 或 GitLab，授权后选中博客的仓库。
3. 填构建设置：
   - 构建命令（Build command）：`npm run build`
   - 部署命令（Deploy command）：`npx wrangler deploy`，这是默认值，不用改
4. 点 **Save and Deploy**。

构建完成后会得到一个 `*.workers.dev` 网址，打开就能看到博客。

以后推送到生产分支，站点就会自动更新。生产分支默认是仓库的默认分支，可以在 **Settings → Build → Branch control** 里改。同一个地方还能打开预览构建：推送到其他分支时，只生成一个预览网址，不影响正式站点。

## 三、绑定自己的域名

域名要先添加到 Cloudflare，由它管理 DNS。这一点和 Cloudflare Pages 不同，Pages 可以只在别家的 DNS 里给子域名加一条 CNAME 记录。

然后打开这个 Worker 的 **Settings → Domains & Routes**，点 **Add → Custom Domain**，填上域名。DNS 记录和 HTTPS 证书会自动配好。如果这个域名已经有一条 CNAME 记录，会添加失败，先把那条记录删掉。

最后把 `astro.config.mjs` 里的 `site` 改成正式网址，站点地图和 RSS 里的链接都靠它生成：

```js
export default defineConfig({
  site: 'https://blog.example.com',
});
```

## 四、用 `_headers` 设置响应头

Cloudflare 给静态文件的默认缓存头是 `public, max-age=0, must-revalidate`：浏览器可以存下来，但每次用之前都要问一下服务器有没有变。

Astro 打包出来的样式和脚本放在 `/_astro/` 下，文件名里带内容的哈希，内容变了名字就变，所以可以放心长期缓存。新建 `public/_headers`：

```text
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```

第一行是路径，下面缩进的是响应头。有三点要注意：

- 每个路径单独写一块。几个路径挤在一块里，只有最后一个生效，前面的都会被忽略。
- 注释以 `#` 开头，单独占一行。
- 同一个请求匹配到几条规则时，同名的头会用逗号拼在一起。`Cache-Control` 拼起来会自相矛盾，所以设置它的几条规则，路径不要重叠。

## 五、用 `_redirects` 设置跳转

文章改了网址，旧链接要继续能打开。新建 `public/_redirects`，一行一条，依次是旧网址、新网址、状态码：

```text
/blog/old-name /blog/new-name/ 301
/blog/old-name/ /blog/new-name/ 301
```

带斜杠和不带斜杠算两个网址，所以各写一条。301 表示永久改了地址，不写状态码时默认是 302，表示临时跳转。

`_headers` 和 `_redirects` 由 Cloudflare 处理，`npm run dev` 和 `npm run preview` 都看不到效果。想在本地看，先构建，再运行 `npx wrangler dev`，写错的规则它也会列出来。上线后用 `curl -I` 加网址，可以看到实际的状态码和响应头。

## 六、刚上线时，页面可能没有样式

这个博客上线时遇到过：页面能打开，它引用的样式文件却返回 404。这时读者会看到一个没有样式的页面。

原因是新版本要过一会儿才传到 Cloudflare 的所有节点，官方说是几秒，这个博客有一次构建完成 18 秒后还没有完全切换。打开一个页面，要先取 HTML，再取它引用的样式文件，两次请求可能落在不同的版本上。每个版本只有自己的文件，样式的文件名又带哈希，对不上就是 404。

这是平台的正常行为，官方文档给了几种缓解办法，但没有关掉它的开关。时间很短，不处理也可以，读者刷新就好。

刷新有效的前提是，浏览器没有把这个 404 存下来。第四节给 `/_astro/*` 设了一年缓存，404 也可能带上它。上线后用 `curl -I` 请求一个不存在的 `/_astro/` 文件看一眼：这个博客返回的是 `max-age=0`，刷新有效。如果是一年，刷新前要先用 `fetch(样式网址, { cache: 'reload' })` 重新取一次。

这个博客的做法是在 `<head>` 里放一小段脚本，发现样式取不到就自动刷新，写的时候要注意：

- 脚本直接写在页面里，放在样式的前面。打包成单独的文件，它自己也可能取不到。
- 加载失败的事件不会冒泡，监听时要在捕获阶段接收，也就是 `addEventListener` 的第三个参数传 `true`。
- 记下刷新过几次，到了上限就停，免得一直刷。

完整代码在[这个文件](https://github.com/zh-qdwl/zh-blog/blob/master/src/layouts/BaseLayout.astro)的 `<head>` 里。

## 参考资料

- [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)：连接仓库；构建设置见 [Configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)，额度见 [Limits & pricing](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/)
- [在 Workers 上部署 Astro](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/)：静态站点的配置文件
- [静态文件的计费](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)和[数量、大小限制](https://developers.cloudflare.com/workers/platform/limits/#static-assets)
- [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)：绑定域名的条件和步骤
- [`_headers`](https://developers.cloudflare.com/workers/static-assets/headers/) 和 [`_redirects`](https://developers.cloudflare.com/workers/static-assets/redirects/)：写法和数量限制
- [Version skew and static assets](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)：新旧版本并存时文件取不到的原因
