# DevOps · my-blog 项目补充

**没有服务器、没有独立测试 / 预发环境**：站点是静态的，部署由 Cloudflare Workers Builds 跟着 `master` 自动构建并发布（`npm run build` → `dist/`），生产地址 `https://blog.zhgyx.dpdns.org/`。

## 本项目 DevOps 要做的

- 几乎不需要部署动作：负责人合入 `master` 后 Cloudflare Workers Builds 自动发到生产地址；合入后的线上复核由测试工程师在生产地址做（事后验收）。
- 看构建成没成：`gh api repos/zh-qdwl/zh-blog/commits/<合并提交>/check-runs`，看 `Workers Builds: zh-blog` 的结果。
- 构建显示完成后的几十秒里，线上仍会时新时旧，页面和它引用的 `/_astro/` 文件可能对不上（404），这是 Cloudflare 逐个节点更新造成的，不算上线失败。采样从合入开始，到构建完成后 2 分钟；要记的字段见 `docs/specs/SPEC-4-deploy-switch-styles.md` §7，取失败的那次也要记。
- 构建时会用 `sharp` 处理 `src/assets/about/` 里的照片。`src/data/places.ts` 的 `PLACES` 写了不存在的文件名（大小写也算）时构建会失败，日志里有地点名和文件名，线上保持原样。
- 合入的改动里有 `src/build/code-highlight.ts` 或 `src/build/table-wrap.ts` 时，上线后要看一眼文章页是不是新效果。前者如果改了 transformer 的 `name`，Astro 会自动清缓存。没改 `name`，或者改的是后者，而 Cloudflare 后台 Settings → Build → Build cache 又开着，就会沿用上次的 `node_modules/.astro`，文章可能还是旧的：请负责人在那里点 Clear Cache，再重新构建。
- 需要时查构建产物与配置：`astro.config.mjs` 的 `site`、`public/` 里的静态资源（`_headers`、robots 等）。
- 合入 / 发布分支：`master` 是主线，AI 不 push。

## 校验

```bash
npm run build     # 确认构建能过
```
