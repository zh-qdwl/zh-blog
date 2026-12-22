# leader · my-blog 项目补充

- 开 PR / 推分支：`my-blog-dev-team/scripts/open-pr.sh <branch> "<title>" ["<body>"]`（`gh pr create`，目标 `master`）。
- 主 PR 的评论用 `gh pr view <号> --comments` / `gh pr comment <号> --body "…"` 看和发（`pr-digest.py` 只认 Gitee，不适用本仓）。
- **单仓单线**：所有角色都落在 `my-blog` 一个仓；`涉及` 写 `[my-blog]`。
- 没有独立测试 / 预发环境：⑤ 部署由 Cloudflare Workers Builds 跟着 `master` 自动做，不需要 DevOps 单独部署一棒；合入后测试工程师在生产地址 `https://blog.zhgyx.dpdns.org/` 做线上复核（事后验收）。
