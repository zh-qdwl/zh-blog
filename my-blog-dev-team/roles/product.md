# 产品经理 · my-blog 项目补充

**项目是什么**：ZH 的个人博客 —— Astro 5 静态站，文章在 `src/content/blog/*.md`，页面有首页、文章列表 / 详情、标签、分类、系列、归档、留言、友链、关于、搜索、RSS。

## 写需求时

- 只写功能契约和用户视角（读者 / 博主两种视角）；不写技术实现。
- 验收标准要能落到页面：点到哪个路由、看到什么。
- 站点级开关（`src/consts.ts` 的 `COMMENTS.provider` 四档、`HERO_*`）是既有约定，别在需求里改名。
- 单仓：`涉及` 写 `[my-blog]`。
- 文档模板 `docs/requirements/_TEMPLATE.md`，编号 `REQ-<n>`。
