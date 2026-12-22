# docs/tests · 测试计划、用例与报告

> **产出者**：测试工程师（`$DEV_TEAM_DIR/roles/test-engineer.md`，本项目补充 `my-blog-dev-team/roles/test-engineer.md`）
> **落点**：本目录（主仓 my-blog）。

## 流程位置

- 方案确认（或 ISSUE 问题确认）后出**测试计划**（主 PR 评论「测试计划」），再执行测试。
- 一轮测完发一次结论：**「✅ 测试完成」** 或 **「❌ 测试不通过」**。

## 命名

`TEST-<REQ 或 SPEC 号>-<slug>.md`。

## 本项目怎么测

- `npm test`（Vitest 纯 TS 单测，`src/**/*.test.ts`）
- `npm run build`（Astro 构建通过）
- `npm run check`（`astro check` 类型检查，0 error）
- `npm run dev` + 浏览器看改到的路由
- 合入 `master` 后：Cloudflare Workers Builds 自动构建部署，在生产地址 <https://blog.zhgyx.dpdns.org/> 做线上复核（事后验收）
- 环境字段：本机测试写「本机」；线上复核注明生产地址 `https://blog.zhgyx.dpdns.org/`

模板：[`_TEMPLATE.md`](_TEMPLATE.md)。
