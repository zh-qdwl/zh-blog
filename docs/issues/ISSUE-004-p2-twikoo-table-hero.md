---
id: ISSUE-004
title: 修复 P2：Twikoo 评论区样式、移动端文章表格挤压、Hero 文案构图
status: open
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 设计师整站设计评估（PR #4 评论 7768031100）
---

# ISSUE-004 · 修复 P2：Twikoo 评论区样式、移动端文章表格挤压、Hero 文案构图

设计师清单第三条（P2 批）。基线 `origin/master` `a5553d1`。

## 现象

### T1 · Twikoo 评论区补丁感（整站评估 P2）

- 输入框 12px 圆角，但前置标签仍是 element-ui 默认灰底、`border-radius: 4px 0 0 4px`，与圆角不搭。
- 「预览」是 3px 小方块圆角，与「发送」的 `999px` 胶囊同排（`src/styles/comments.css:224-228` `.tk-send` 999px）。
- 评论页脚（时间 / UA / 归属地）`#999` 对白底仅 **2.85:1**（暗色 6.57 过）——`comments.css:256-260` 的 `.tk-time, .tk-extras` 注释也点到这里（Twikoo 自身有 `color: #999999` 的规则靠 `!important` 盖）。

### T2 · 手机端文章表格挤成 2–4 字/行（整站评估 P2）

- `/blog/pocket-tools/` 的 3 列表格每列约 90px，「OCR 图片转文字」被折成「OCR 图/片转文/字」。
- `src/styles/base.css:348-352` 的 `.prose table { width: 100%; border-collapse: collapse }` 在窄屏直接吃满容器；`base.css:353-364` 的 th/td padding 8×12 也没让路。
- 建议：markdown 表格包横向滚动容器，或窄屏转卡片（由设计师定口径）。

### T3 · Hero 文案正好压在人物脸上（整站评估 P2）

- 1280 与 375 下首页文案都居中压在蜡笔小新与爸爸脸上，靠白描边保住可读，但画面主次打架。
- `src/components/Hero.astro:103` `.hero-body` 在 hero 里居中定位；设计师建议把 `hero-body` 下移到画面下三分之一，或换图选中心有负空间的图（换图属内容决定，另说）。

## 复现

- T1：线上 `https://blog.zhgyx.dpdns.org/` 打开有评论的文章（或 `/guestbook/` 留言页）看 Twikoo 表单与评论卡片样式；看 `src/styles/comments.css`。
- T2：375px 打开 `/blog/pocket-tools/` 看表格列宽与折行。
- T3：1280 / 375 打开首页看 Hero 文案与人物位置。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：T1 评论区表单控件圆角 / 按钮 / 页脚文字与本站令牌统一（页脚文字对白底 ≥4.5:1）；T2 窄屏表格不再挤成 2–4 字/行且有明确口径（横向滚动或转卡片）；T3 Hero 文案不压人物面部、主次分明；各自补回归断言（能拦旧写法变红）。
- 实际：见上。

## 修复方向与验收点

（架构师填）
