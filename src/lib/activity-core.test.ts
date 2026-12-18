// REQ-002 · SPEC-2 §3.4：网站动态纯函数单测（分组/排序/同日 tie-break/空数组/UTC 边界）。

import { describe, it, expect } from 'vitest';
import {
  filterPublishedActivities,
  sortActivities,
  groupActivities,
  formatActivityDay,
  activityDateISO,
  type ActivityEntry,
} from './activity-core';

const entry = (id: string, date: string, title = id, extra: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id,
  date: new Date(date),
  title,
  ...extra,
});

describe('filterPublishedActivities', () => {
  it('剔除 draft: true，保留未标 draft 的条目', () => {
    const list = [
      entry('a', '2026-12-18'),
      entry('b', '2026-12-17', 'b', { draft: true }),
      entry('c', '2026-12-16', 'c', { draft: false }),
    ];
    expect(filterPublishedActivities(list).map((e) => e.id)).toEqual(['a', 'c']);
  });
});

describe('sortActivities', () => {
  it('按 date 的 UTC 日倒序；不改入参', () => {
    const list = [entry('a', '2026-08-09'), entry('b', '2026-12-18'), entry('c', '2026-11-30')];
    const orig = list.map((e) => e.id);
    const sorted = sortActivities(list);
    expect(sorted.map((e) => e.id)).toEqual(['b', 'c', 'a']);
    expect(list.map((e) => e.id)).toEqual(orig); // 未就地修改
  });

  it('同一日期按 id 升序（确定性 tie-break）', () => {
    const list = [entry('z', '2026-12-16'), entry('a', '2026-12-16'), entry('m', '2026-12-16')];
    expect(sortActivities(list).map((e) => e.id)).toEqual(['a', 'm', 'z']);
  });

  it('UTC 日比较：同一天不同时刻视为同一天，再按 id 排', () => {
    const list = [
      entry('b', '2026-12-18T23:30:00Z'),
      entry('a', '2026-12-18T00:10:00Z'),
    ];
    expect(sortActivities(list).map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('groupActivities', () => {
  it('空数组返回 []', () => {
    expect(groupActivities([])).toEqual([]);
  });

  it('年倒序 → 月倒序 → 月内条目倒序', () => {
    const list = [
      entry('2026-08-09-launch', '2026-08-09'),
      entry('2026-12-18', '2026-12-18'),
      entry('2026-12-17', '2026-12-17'),
      entry('2026-11-30', '2026-11-30'),
      entry('2025-12-31', '2025-12-31'),
    ];
    const groups = groupActivities(list);
    expect(groups.map((g) => g.year)).toEqual([2026, 2025]);
    expect(groups[0].months.map((m) => m.month)).toEqual([12, 11, 8]);
    expect(groups[0].months[0].entries.map((e) => e.id)).toEqual(['2026-12-18', '2026-12-17']);
    expect(groups[0].months[1].entries.map((e) => e.id)).toEqual(['2026-11-30']);
    expect(groups[0].months[2].entries.map((e) => e.id)).toEqual(['2026-08-09-launch']);
    expect(groups[1].months[0].entries.map((e) => e.id)).toEqual(['2025-12-31']);
  });

  it('同日多条按 id 升序稳定分组', () => {
    const list = [
      entry('2026-12-16-pet-controls', '2026-12-16'),
      entry('2026-12-16-search-dark-hero', '2026-12-16'),
    ];
    const [y2026] = groupActivities(list);
    expect(y2026.months[0].entries.map((e) => e.id)).toEqual([
      '2026-12-16-pet-controls',
      '2026-12-16-search-dark-hero',
    ]);
  });
});

describe('formatActivityDay / activityDateISO：UTC 边界', () => {
  it('格式：M 月 D 日 / YYYY-MM-DD（补零）', () => {
    expect(formatActivityDay(new Date('2026-12-18T00:00:00Z'))).toBe('12 月 18 日');
    expect(formatActivityDay(new Date('2026-01-05T00:00:00Z'))).toBe('1 月 5 日');
    expect(activityDateISO(new Date('2026-01-05T00:00:00Z'))).toBe('2026-01-05');
    expect(activityDateISO(new Date('2026-12-18T00:00:00Z'))).toBe('2026-12-18');
  });

  it('UTC 23:00 不跨到第二天/把本地时区算错（一律 UTC 取值）', () => {
    const late = new Date('2026-12-18T23:30:00Z');
    expect(formatActivityDay(late)).toBe('12 月 18 日');
    expect(activityDateISO(late)).toBe('2026-12-18');
    expect(late.getUTCFullYear()).toBe(2026);
  });

  it('自检：UTC 年末最后一刻仍属当年 12 月（不会变成次年 1 月）', () => {
    const endOfYear = new Date('2025-12-31T23:59:59Z');
    expect(activityDateISO(endOfYear)).toBe('2025-12-31');
    expect(formatActivityDay(endOfYear)).toBe('12 月 31 日');
    const [y] = groupActivities([entry('x', '2025-12-31T23:59:59Z')]);
    expect(y.year).toBe(2025);
    expect(y.months[0].month).toBe(12);
  });
});
