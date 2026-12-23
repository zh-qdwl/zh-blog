# UI 设计师 · my-blog 项目补充

**站点风格**：极简博客，明暗两套主题；颜色 / 圆角 / 过渡时长都在 `src/styles/tokens.css` 里做成令牌（硬约束 HC-1），组件不写裸值；间距和字号没有令牌，在原型里给出数值。

## 出原型时

- 原型落 `docs/design/<REQ-id>-<slug>/prototype.html`（单文件自包含、mock 数据）。
- 设计要对齐 `tokens.css` 里已有的令牌；新增令牌要单列在方案里。
- 涉及首页 Hero 的，注意 `HERO_TONE`（`light` / `dark`）与对比度（`tokens.test.ts` 守着）。
- 视觉规范（长期资产）落 `docs/design-system/`。
