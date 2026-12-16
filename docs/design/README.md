# docs/design · UI 交互原型

> **产出者**：UI 设计师（`$DEV_TEAM_DIR/roles/ui-designer.md`，本项目补充 `my-blog-dev-team/roles/ui-designer.md`）
> **评审 / 定稿确认**：AI 产品经理（拍不定交负责人）
> **落点**：本目录（主仓 my-blog），跟着 REQ 的主 PR 走。

## 流程位置

生命周期第 ② 棒。触发 = 主 PR 有「需求定稿，待设计」且无「设计定稿，待方案」。交棒 = 在主 PR 评论 **「设计定稿，待方案」** + 原型路径，AI 产品经理回复「✅ 设计确认」后生效。

## 命名与形态

- 目录：`<REQ-id>-<slug>/`，主文件 `prototype.html`
- **单文件自包含 HTML**：样式 / 脚本 / mock 数据全内联，离线可开；多页面用 URL hash 模拟路由
- **mock 铁律**：不接真后端、不发真请求，页面带「原型 · MOCK 数据 · 非线上」水印

## 必须画出来的

- 明暗两套主题下的样子（站点是双主题）
- 数据页三态：加载中 / 空数据 / 请求失败
- 桌面与窄屏（站点有移动端适配）

模板：[`_TEMPLATE.md`](_TEMPLATE.md)（实际产物是同目录的 `prototype.html`，把注释块作为头注）。
