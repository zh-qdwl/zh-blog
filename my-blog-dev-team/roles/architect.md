# 架构师 · my-blog 项目补充

**项目语境**：Astro 5 静态博客，单仓（`$MY_BLOG_REPO`），无后端服务；评论走 `src/consts.ts` 的 `COMMENTS`（none / giscus / twikoo / waline 四档）。没有跨仓契约。

## 方案要落死的地方

- 改到的文件（`src/components/*.astro`、`src/pages/**`、`src/lib/*.ts`、`src/styles/*.css`）、`src/consts.ts` 的字段、URL 路由（`/blog/[slug]`、`/tags/[tag]` 等，见 README「页面路由」）。
- 纯数据层放 `src/lib/`（可单测，`src/lib/*.test.ts`），页面只消费它。
- 新文件放哪个目录、能引用谁，照 README「代码分层」，`npm test` 会查。要加一层或加例外，在方案里写明原因。
- 颜色、圆角、过渡时长只用 `src/styles/tokens.css` 的令牌（硬约束 HC-1），间距和字号照原型写数值；主题有明暗两套。
- 验收 checklist 写清能 `npm test` 验的（`vitest` 的 `src/**/*.test.ts`）和要 `npm run build` 验的。

## 技术选型

- 沿用 Astro 原生组件 + 既有 `src/lib/` 工具；**不引入前端框架（React/Vue）和重依赖**，偏离要单列理由。
- 不另起第二套样式体系；先用 `tokens.css` 令牌，组件局部样式写在 `.astro` 的 `<style>` 里。
- 构建：`npm run build`，产物 `dist/` 不入库（硬约束 HC-2）。
