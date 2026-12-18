// REQ-002 · SPEC-2 §3.1：首页「站点一览」纯函数单测（含边界/自检）。

import { describe, it, expect } from 'vitest';
import {
  countChars,
  formatWordCount,
  formatLatestDate,
  latestDateISO,
  computeSiteStats,
  type StatsPost,
} from './site-stats';

const post = (pubDate: string, opts: { updatedDate?: string; body?: string } = {}): StatsPost => ({
  data: {
    pubDate: new Date(pubDate),
    ...(opts.updatedDate ? { updatedDate: new Date(opts.updatedDate) } : {}),
  },
  body: opts.body ?? '',
});

describe('countChars：去掉所有空白后的字符数', () => {
  it('中文 / 英文 / 数字 / 标点各算 1，空白不计', () => {
    expect(countChars('')).toBe(0);
    expect(countChars('   \n\t\u3000 ')).toBe(0);
    expect(countChars('a b\n中\t1!')).toBe(5); // a,b,中,1,!
    expect(countChars('中文 测试')).toBe(4);
  });

  it('自检：空白不该被计入（否则「约 N 字」口径就错了）', () => {
    expect(countChars('甲乙丙丁')).toBe(4);
    expect(countChars('甲 乙 丙 丁')).toBe(4);
    expect(countChars('甲 乙 丙 丁')).toBe(countChars('甲乙丙丁'));
  });
});

describe('formatWordCount：三段展示与边界', () => {
  it('0 字不带「约」；<1 万带「约 N 字」', () => {
    expect(formatWordCount(0)).toEqual({ pre: '', num: '0', unit: '字' });
    expect(formatWordCount(1)).toEqual({ pre: '约', num: '1', unit: '字' });
    expect(formatWordCount(9999)).toEqual({ pre: '约', num: '9999', unit: '字' });
  });

  it('1 万 ~ 1 亿：万字保留 1 位小数（整万也是 1.0）', () => {
    expect(formatWordCount(10_000)).toEqual({ pre: '约', num: '1.0', unit: '万字' });
    expect(formatWordCount(18_000)).toEqual({ pre: '约', num: '1.8', unit: '万字' });
  });

  it('≥1 亿：亿字保留 1 位小数', () => {
    expect(formatWordCount(100_000_000)).toEqual({ pre: '约', num: '1.0', unit: '亿字' });
    expect(formatWordCount(120_000_000)).toEqual({ pre: '约', num: '1.2', unit: '亿字' });
  });
});

describe('formatLatestDate / latestDateISO', () => {
  it('与构建年同为 UTC 年 → M 月 D 日；跨年 → YYYY 年 M 月 D 日；null → 暂无更新', () => {
    const now = new Date('2026-12-18T10:00:00Z');
    expect(formatLatestDate(new Date('2026-08-14T00:00:00Z'), now)).toBe('8 月 14 日');
    expect(formatLatestDate(new Date('2025-12-31T00:00:00Z'), now)).toBe('2025 年 12 月 31 日');
    expect(formatLatestDate(null, now)).toBe('暂无更新');
  });

  it('ISO 日期按 UTC 取，不受本地时区影响', () => {
    expect(latestDateISO(new Date('2026-08-14T00:00:00Z'))).toBe('2026-08-14');
    expect(latestDateISO(new Date('2026-12-31T23:30:00Z'))).toBe('2026-12-31');
    expect(latestDateISO(null)).toBe('');
  });
});

describe('computeSiteStats', () => {
  const now = new Date('2026-12-18T10:00:00Z');

  it('空数组：0 篇 / 0 字 / 0 篇 / 暂无更新', () => {
    const s = computeSiteStats([], now);
    expect(s).toEqual({ articleCount: 0, totalChars: 0, recentCount: 0, latestDate: null });
  });

  it('累计字数 = Σ countChars(stripMarkdown(body))（代码块/行内代码被 stripMarkdown 剥掉）', () => {
    const s = computeSiteStats(
      [
        post('2026-08-01', { body: '甲乙 丙丁' }), // 4 字符
        post('2026-08-02', { body: '前文 `inline` 后\n\n```js\nconst x = 1;\n```\n尾' }), // 前文 后 尾 = 4 字符
      ],
      now
    );
    expect(s.totalChars).toBe(8);
    expect(s.articleCount).toBe(2);
  });

  it('多喂一篇已发布文章 → articleCount +1、totalChars 增加', () => {
    const base = computeSiteStats([post('2026-08-01', { body: '甲乙' })], now);
    const more = computeSiteStats([post('2026-08-01', { body: '甲乙' }), post('2026-08-02', { body: '丙丁戊' })], now);
    expect(more.articleCount).toBe(base.articleCount + 1);
    expect(more.totalChars).toBe(base.totalChars + 3);
  });

  it('有效日期 = updatedDate ?? pubDate：updatedDate 优先参与最近更新与 30 天窗口', () => {
    const s = computeSiteStats(
      [post('2026-01-01', { updatedDate: '2026-12-17', body: '甲' })],
      now
    );
    expect(s.recentCount).toBe(1);
    expect(s.latestDate?.toISOString()).toBe('2026-12-17T00:00:00.000Z');
  });

  it('近 30 天窗口边界：days=0 计入、days=29 计入、days=30 不计、未来不计', () => {
    const s = computeSiteStats(
      [
        post('2026-12-18'), // days 0 → 计入
        post('2026-11-19'), // days 29 → 计入
        post('2026-11-18'), // days 30 → 不计
        post('2026-12-19'), // days -1（未来）→ 不计
      ],
      now
    );
    expect(s.recentCount).toBe(2);
    expect(s.articleCount).toBe(4);
  });

  it('最近更新取所有有效日期的最大 UTC 日历日', () => {
    const s = computeSiteStats(
      [
        post('2026-08-10', { updatedDate: '2026-12-01' }),
        post('2026-12-03'),
        post('2026-11-30', { updatedDate: '2026-11-30' }),
      ],
      now
    );
    expect(s.latestDate?.toISOString()).toBe('2026-12-03T00:00:00.000Z');
    expect(formatLatestDate(s.latestDate, now)).toBe('12 月 3 日');
  });

  it('自检：未来日期若被误计入会改变 recentCount（边界样本不是空转）', () => {
    const base = computeSiteStats([post('2026-12-18')], now);
    expect(base.recentCount).toBe(1);
    const futureOnly = computeSiteStats([post('2026-12-19')], now);
    expect(futureOnly.recentCount).toBe(0);
  });
});
