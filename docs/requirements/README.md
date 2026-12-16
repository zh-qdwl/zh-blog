# docs/requirements · 需求文档

> **产出者**：AI 产品经理（`$DEV_TEAM_DIR/roles/product.md`，本项目补充 `my-blog-dev-team/roles/product.md`），或负责人自己写
> **评审 / 合入闸**：这件事的负责人（`zhanghao`，`my-blog-dev-team/project.md`）
> **落点**：本目录（主仓 my-blog），跟着 REQ 的主 PR 走。

## 流程位置

生命周期第 ① 棒。开 `req/REQ-<n>-<slug>` 分支 + 首 commit 需求文档 + 开**主 PR** → 负责人评估 → 在主 PR 评论 **「需求定稿，待设计」**（纯后端写「无 UI，直接待方案」）= 发车。

## 命名

`REQ-<n>-<slug>.md`，例：`REQ-001-dark-mode-toggle.md`；`<n>` 三位数字，全局递增，不复用。

## frontmatter 必填

`id`（与文件名一致）· `title` · `status`（`draft` → `closed`）· `owner` · `涉及`（本项目固定 `[my-blog]`）· `负责人`（`zhanghao`）· `来源引用`。

## 写什么

九件事缺一不可（见 `$DEV_TEAM_DIR/roles/product.md`「起草需求」）：电梯陈述 · 使用场景 · 背景（现状 → 问题 → 演进）· 目标 · 用户价值 · 功能边界 · `涉及` · `负责人` · 验收标准。

**只写功能契约，不写技术实现**（文件、组件、函数、接口形态归架构师的 `docs/specs/`）。

- 用模板：[`_TEMPLATE.md`](_TEMPLATE.md)。
