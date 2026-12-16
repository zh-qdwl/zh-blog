# docs · 流程产物

> 本目录是 **my-blog 研发团队流程**（[`my-blog-dev-team/`](../my-blog-dev-team/)）的产物落点。每个子目录有 `README.md`（用途 + 流程 + 命名）与 `_TEMPLATE.md`（模板），**起草时一律 copy 模板**。

| 目录 | 产物 | 产出者 | 生命周期棒 |
|---|---|---|---|
| [`requirements/`](requirements/) | 需求文档 | AI 产品经理起草，负责人定稿 | ① |
| [`design/`](design/) | UI 交互原型（全 mock） | UI 设计师 | ② |
| [`design-system/`](design-system/) | 视觉规范（长期资产，不占 REQ 编号） | UI 设计师，负责人拍板 | — |
| [`specs/`](specs/) | 方案设计 | 架构师 | ③ |
| [`tests/`](tests/) | 测试计划 + 报告 | 测试工程师 | ⑥ |
| [`issues/`](issues/) | 缺陷（ISSUE） | 测试工程师提，对应线修 | — |

- 流程规矩在规则仓 `$DEV_TEAM_DIR/`（`CORE.md` / `PROCESS.md`）；项目事实在 [`my-blog-dev-team/project.md`](../my-blog-dev-team/project.md)。
- `superpowers/` 与根目录下的散篇旧文档是历史归档，只读；新流程文档进上面六个目录。
- 一个 PR 的 diff 里，`requirements/` 与 `issues/` 下各只应出现它自己那一份文档。
