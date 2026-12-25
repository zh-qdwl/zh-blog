# my-blog 项目卡（每个角色开工必读）

> 团队怎么干活在规则仓（本机 `$DEV_TEAM_DIR`，Gitee `yocloud-aicloud/dev-team`），那里不写任何项目的事实。**这一页是 my-blog 项目的事实**：有哪些仓、谁是负责人、怎么验证、东西在哪。给脚本读的同一份仓库清单在 [`project.conf`](project.conf)，两处成对维护。

**项目**：ZH 的个人博客（站点 `https://blog.zhgyx.dpdns.org`），Astro 5 静态站点，由 Cloudflare Workers Builds 自动构建部署。项目名（窗口标题里用）= `my-blog`，例：`测试工程师-my-blog-A班`。

## 仓库

| 仓 | 是什么 | 线 | 角色 | 路径变量 | 主线（PR 目标） |
|---|---|---|---|---|---|
| **my-blog** | 博客源码 + 全部流程文档 + 项目层 | 不分线（单仓） | **主仓** | `$MY_BLOG_REPO` | `master` |

- 平台是 **GitHub** `zh-qdwl/zh-blog`，不是 Gitee：`$DEV_TEAM_DIR/scripts/pr-digest.py` 只认 Gitee API，主 PR 评论用 `gh pr view <n> --comments` 看。
- 部署：Cloudflare Workers Builds 跟着 `master` 自动构建上线，生产地址 `https://blog.zhgyx.dpdns.org/` —— 推了 `master` 就等于发布，所以 AI 永不 push 主线。
- **单仓、没有从仓**：没有主从 PR 配对；`涉及` 一律写 `[my-blog]`。
- 技术栈：Astro 5 + TypeScript；`npm test` 跑 Vitest 纯 TS 单测（`src/**/*.test.ts`），`npm run build` 产出 `dist/`，`npm run check` 跑 `astro check` 类型检查。

## 人

| 人名 | GitHub handle | 备注 |
|---|---|---|
| zhanghao（昊） | `@zh-qdwl` | 负责人；规则维护人 |

- 文档里写人名 `zhanghao`；GitHub 评论里 @ `@zh-qdwl`。
- 各位负责人只在自己的机器上起自己的班子；同一台机器上的各 session 共用机主的 GitHub 账号，所以 AI 代记负责人的话必须写明「负责人 zhanghao 拍板，<角色> 代记」。

## 验证环境

**没有独立的测试 / 预发环境**：合入前在本机跑门禁，合入后在生产地址线上复核（事后验收）。

**合入前 · 本机门禁（必须过）**

1. `npm test` —— Vitest 单测（纯 TS 数据层：`src/lib/`、tokens、代码分层等）。
2. `npm run build` —— Astro 构建进 `dist/`，构建过 = 页面能出。
3. `npm run check` —— `astro check` 类型检查，0 error。
4. `npm run dev` —— 本地起 http://localhost:4321 看页面（需要肉眼看效果的项）。

**合入后 · 线上验证地址**

- 生产地址：`https://blog.zhgyx.dpdns.org/`。负责人合入 `master` 后，Cloudflare Workers Builds 自动构建并部署到生产地址。
- 生产地址即验证地址：测试工程师在生产地址做线上复核（事后验收），复核改到的路由与页面在线上真实表现。

## 东西在哪

| 要找的 | 在哪 |
|---|---|
| 流程产物（需求 / 原型 / 方案 / 测试 / issue / 视觉规范） | `docs/` 六个目录，各有 `README.md` 与 `_TEMPLATE.md` |
| 硬约束 | [`knowledge/hard-constraints.md`](knowledge/hard-constraints.md) |
| 本机路径变量 | `~/.claude/my-blog-local.env`（模板 [`my-blog-local.env.example`](my-blog-local.env.example)） |
| 开 PR | [`scripts/open-pr.sh`](scripts/open-pr.sh)（`gh pr create`，目标 `master`） |
| 各角色在本项目的补充 | [`roles/`](roles/) |
| 站点的内容与配置入口 | `src/consts.ts`（站点标题、导航、社交、`COMMENTS`、Hero 配置）· `src/data/friends.ts`（友链）· `src/data/places.ts`（「关于博主」页的地点和照片）· `astro.config.mjs`（site、sitemap）· `src/content/blog/`（文章） |

**用到才查，不要通读**：[`knowledge/hard-constraints.md`](knowledge/hard-constraints.md)（写需求、出原型、写方案时逐条对）。

## 本项目追加的几条

1. **单仓项目**：`涉及` 写 `[my-blog]`；没有跨仓契约和主从 PR。
2. **改动都要在本机跑过 `npm test`、`npm run build` 和 `npm run check`** 才算过；合入 `master` 后 Cloudflare Workers Builds 自动构建部署，测试工程师在生产地址 `https://blog.zhgyx.dpdns.org/` 做线上复核（事后验收）—— 不需要 DevOps 单独部署。
3. **`docs/superpowers/` 是旧工作流归档，只读**，不再往里写；新流程文档进六个目录。
4. 站点上线就是 `master` 合入（Cloudflare Workers Builds 自动构建），所以合入那一下由负责人点。
