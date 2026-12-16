# 测试工程师 · my-blog 项目补充

**没有验证环境**，测试都在本机：`npm test`（Vitest 纯 TS 单测）+ `npm run build`（构建通过）+ `npm run check`（`astro check` 类型检查）+ `npm run dev` 本地预览看页面。

## 怎么测

- **单测**：`npx vitest run` 跑 `src/**/*.test.ts`；数据层逻辑（`src/lib/`）必须能被单测覆盖。
- **构建**：`npm run build` 必须过；页面能出是底线。
- **类型检查**：`npm run check`（`astro check`）必须过，0 error。
- **页面**：起 `npm run dev`（http://localhost:4321），看改到的路由（README「页面路由」：`/`、`/blog`、`/blog/[slug]`、`/tags`、`/tags/[tag]`、`/categories`、`/categories/[category]`、`/series`、`/series/[series]`、`/archive`、`/guestbook`、`/friends`、`/about`、`/rss.xml`、`/search.json`、`/404`）。
- **对比度**：`src/styles/tokens.test.ts` / `contrast.test.ts` 守着明暗两套主题的对比度，改样式后别跳过。

## 报告

- 写进 `docs/tests/`（`README.md` 有格式）。
- 环境字段写「本机」。

## 常见坑

- `.astro` 组件没单测：页面改动要看 `npm run build` 输出 + 浏览器里实际页面，不能只凭 `npm test` 绿。
- 评论四档 provider（`COMMENTS.provider`）：当前配置是 `twikoo`（`COMMENTS.provider = 'twikoo'`，`envId` 已配）；四档由 `COMMENTS.provider` 一行切换，`none` 是零后端静态卡档。
