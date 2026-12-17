---
id: ISSUE-005
title: 修复 P3 收口：.uptime 胶囊 / 友链触控目标 / 手机搜索 Esc / 768 头像卡 / 动效与圆角令牌 / skip link
status: open
owner: leader-myblog-A班
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - 2026-12-16 设计师整站设计评估（PR #4 评论 7768031100）P3 段
---

# ISSUE-005 · 修复 P3 收口

设计师整站评估 P3 段（最后一批）。基线 `origin/master` `8596319`。

## 现象

- **P3-1 `.uptime` 撑满 868px 空胶囊**：`src/components/UptimeBar.astro:21-35` `.uptime` `display:flex; justify-content:center` 无宽度约束，桌面下是一条几乎撑满的空胶囊。建议 `fit-content` 或分格数据卡。
- **P3-2 `/friends/` 触控目标偏小**：`src/components/FriendInfoCode.astro:132-160` 一带 `.fmt-tab` 实测 54×26、`.fmt-copy` 52×31；页脚链接高 24（手机上偏小）。
- **P3-3 手机搜索面板仍显示 `Esc` 键**：`src/components/SearchPanel.astro:22` `<kbd>Esc</kbd>` 在窄屏 / 触屏没有隐藏入口。
- **P3-4 768 头像卡拉成 728px 偏空**：`src/components/widgets/ProfileCard.astro` 在 768 断点下卡宽 728px 显得空。
- **P3-5 组件里写死的时长与圆角**：组件里仍有 `0.15s` / `0.2s` 写值（未走 `--dur/--ease`）；圆角 8 / 10 / 12 / 14 / 16 写值未成令牌。建议补 `--dur-fast`、`--radius-*` 令牌。
- **P3-6 全站无 skip link**：键盘用户进页面须跳过导航才能到正文。

## 不做

- `.pet-current` 的 `aria-live`（ISSUE-003 已做）；REQ-001 的「加载中 / 失败兜底」原型项（已决定不做）；换 Hero 图（内容决定）。

## 复现

- P3-1：1280 首页 → 看侧栏 `.uptime` 胶囊宽度（~868px）。
- P3-2：`/friends/` 手机视口 → 量 `.fmt-tab` / `.fmt-copy` / 页脚链接。
- P3-3：375 打开搜索面板 → 看 `Esc`。
- P3-4：768 视口 → 看头像卡。
- P3-5：`git grep -nE "0\.15s|0\.2s|border-radius:\s*(8|10|12|14|16)px" -- 'src/**/*.astro' 'src/**/*.css'`
- P3-6：Tab 从地址栏进入页面 → 应出现「跳到正文」。
- 门禁：`npm test`、`npm run build`、`npm run check`。

## 期望与实际

- 期望：P3-1 胶囊按内容收紧或分格；P3-2 触控目标达到最小尺寸（设计师定数）；P3-3 窄屏 / 触屏不显示 Esc；P3-4 768 头像卡不再拉空；P3-5 时长 / 圆角走令牌且守卫能拦旧写法；P3-6 有 skip link 且键盘可达、聚焦可见。
- 实际：见上。

## 修复方向与验收点

（架构师填）
