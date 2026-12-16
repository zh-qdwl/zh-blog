---
id: SPEC-<n>
title: <标题>
status: draft          # draft → confirmed
owner: 架构师
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - docs/requirements/REQ-<n>-<slug>.md
  - docs/design/REQ-<n>-<slug>/prototype.html
---

# SPEC-<n> · <标题>

## 1 · 目标

<一句话可验证的成功定义。>

## 2 · 改动清单

| 文件 | 改什么 |
|---|---|
| `src/...` | <...> |

## 3 · 契约

<受影响的 URL 路由、`src/consts.ts` 字段、数据结构、组件 props；无则写「无对外契约变更」。>

## 4 · 变更

<破坏性变更：无 / ⚠️ + 说明>

## 5 · 验收 checklist

- [ ] `npm test` 通过（新增/改动的 `src/**/*.test.ts` 用例：…）
- [ ] `npm run build` 通过
- [ ] `npm run check` 通过
- [ ] <页面行为验收项>

## 6 · 回滚方案

<revert 哪些提交 / 文件即可，有无不可逆项。>

## 7 · 实现方案

<技术选型、职责划分、风险。>

## 8 · 生成物与校验

<要跑的命令：`npm test` / `npm run build` / `npm run check`；补哪些测试。>
