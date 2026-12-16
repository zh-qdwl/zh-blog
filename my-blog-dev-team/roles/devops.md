# DevOps · my-blog 项目补充

**没有服务器、没有验证环境**：站点是静态的，部署由 Cloudflare Pages 跟着 `master` 自动构建（`npm run build` → `dist/`）。

## 本项目 DevOps 要做的

- 几乎不需要部署动作：负责人合入 `master` 后 Cloudflare Pages 自动发。
- 需要时查构建产物与配置：`astro.config.mjs` 的 `site`、`public/` 里的静态资源（`_headers`、robots 等）。
- 合入 / 发布分支：`master` 是主线，AI 不 push。

## 校验

```bash
npm run build     # 确认构建能过
```
