# docs/issues · 缺陷（ISSUE）

> **产出者**：测试工程师或挂号人提，对应线修
> **落点**：本目录（主仓 my-blog），走 `fix/ISSUE-<n>-<slug>` 分支 + 主 PR。

## 流程位置

ISSUE 走和 REQ 同一张生命周期表：① 换成「问题确认，待方案」或「问题确认，直接待编码」，由负责人说、leader 代记。

## 命名

`ISSUE-<n>-<slug>.md`，`<n>` 三位数字，全局递增。

## frontmatter 必填

`id` · `title` · `status`（`open / doing / fixed / verified / closed`）· `owner` · `涉及: [my-blog]` · `负责人: zhanghao` · `来源引用`。

## 写什么

现象 · 复现 · 期望与实际。

模板：[`_TEMPLATE.md`](_TEMPLATE.md)。
