# docs/specs · 方案设计

> **产出者**：架构师（`$DEV_TEAM_DIR/roles/architect.md`，本项目补充 `my-blog-dev-team/roles/architect.md`）
> **评审 / 拍板**：这件事的负责人
> **落点**：本目录（主仓 my-blog），跟着 REQ 的主 PR 走。

## 流程位置

生命周期第 ③ 棒。触发 = 主 PR 有「设计定稿，待方案」（或纯后端 REQ 的「无 UI，直接待方案」）且无你的「方案定稿，待编码」。交棒 = 在主 PR 评论 **「方案定稿，待编码」**，附改动清单 + 验收 checklist 摘要。

## 命名

`SPEC-<n>-<slug>.md`，`<n>` 按顺序取、不跟 REQ 编号走（取号前先看远端）。

## 八段（缺一不可）

1. **目标** —— 一句话可验证的成功定义
2. **改动清单** —— 文件 / 组件 / 函数级
3. **契约** —— 受影响的 URL 路由、`src/consts.ts` 字段、`COMMENTS` 配置、数据结构形态
4. **变更** —— 对既有行为的破坏性变更（无则明写「无破坏性变更」）
5. **验收 checklist** —— 可勾、可验（带 `npm test` 用例 / 页面动作）
6. **回滚方案** —— 代码怎么 revert
7. **实现方案** —— 技术选型、职责划分、风险
8. **生成物与校验** —— 要跑 `npm test` / `npm run build` / `npm run check`，补哪些测试

## 为什么重要

它是约束进入下游的唯一通道：编码与测试只认这份的验收 checklist。

模板：[`_TEMPLATE.md`](_TEMPLATE.md)。
