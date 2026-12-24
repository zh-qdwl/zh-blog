<!-- bootstrap: lang=zh-CN; encoding=UTF-8 -->
<!-- 入口文件 · Claude Code 读这份;Codex CLI / Cursor 读 AGENTS.md(内容相同) -->

# my-blog · 仓库 · AI 协作入口

**开工先读规则仓的核心页 `$DEV_TEAM_DIR/CORE.md`**（铁律、开工三步、生命周期 / 拍板 / 班子各一页），再读 my-blog 项目卡 [`my-blog-dev-team/project.md`](my-blog-dev-team/project.md)。规则仓 = Gitee `yocloud-aicloud/dev-team`（本机 clone 路径记在 `~/.claude/my-blog-local.env` 的 `DEV_TEAM_DIR`，还没 clone 就 `git clone git@gitee.com:yocloud-aicloud/dev-team.git` 并把路径写进去）。本机变量文件 = `~/.claude/my-blog-local.env`，模板 [`my-blog-dev-team/my-blog-local.env.example`](my-blog-dev-team/my-blog-local.env.example)。项目的事实与知识在 `my-blog-dev-team/`。

## ⚠️ 三件必须先知道的事

1. **单仓、主线 `master`，推送即上线**：站点由 Cloudflare Workers Builds 跟着 `master` 自动构建。**AI 永不 push `master`**，一切改动走 `docs/` · `fix/` · `refactor/` 分支 + PR，合并由负责人 zhanghao（`@zh-qdwl`）点。
2. **颜色 / 圆角 / 过渡时长只从 `src/styles/tokens.css` 的令牌取**，组件里不写裸色值、裸圆角与裸过渡时长（明暗两套主题靠令牌整套切换，`tokens.test.ts` / `contrast.test.ts` / `tokens-usage.test.ts` 会拦）；间距和字号没有令牌，照确认过的原型写数值；流程文档只进 `docs/` 六个目录，`dist/` 不入库。
3. **没有独立测试 / 预发环境**：`npm test`（Vitest 纯 TS 单测）+ `npm run build` + `npm run check`（`astro check` 类型检查）必须过；页面效果 `npm run dev` 本地看（http://localhost:4321）。合入 `master` 后 Cloudflare Workers Builds 自动构建部署，生产地址 https://blog.zhgyx.dpdns.org/ 即线上验证地址，测试工程师在生产地址做线上复核（事后验收）。

## 去哪找

| 你要找的 | 在哪 |
|---|---|
| 流程、班子与消息、拍板、测试 SOP、通用角色卡、开工脚本 | 规则仓 `$DEV_TEAM_DIR/` |
| my-blog 的仓库、人、知识、各角色的命令 | [`my-blog-dev-team/`](my-blog-dev-team/)（项目层） |
| 流程产物（需求 / 原型 / 方案 / 测试 / issue / 视觉规范） | [`docs/`](docs/)（六个目录各有 `README.md` 与 `_TEMPLATE.md`） |
| 硬约束 | [`my-blog-dev-team/knowledge/hard-constraints.md`](my-blog-dev-team/knowledge/hard-constraints.md) |
| 站点配置入口（标题、导航、`COMMENTS`、Hero） | `src/consts.ts` · `astro.config.mjs` · `src/content/blog/` |
| 友链、「关于博主」页的地点和照片 | `src/data/friends.ts` · `src/data/places.ts` |

---

> 本文件与 [`AGENTS.md`](AGENTS.md) 内容相同，只为兼容不同工具的入口约定（Codex / Cursor 读 `AGENTS.md`，Claude Code 读 `CLAUDE.md`）。**改一个要同步另一个。**
