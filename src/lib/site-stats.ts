// 首页「站点一览」的纯计算函数（REQ-002 · SPEC-2 §3.1）。
// 不 import astro:content，可直接单测；now 由调用方注入以便测试固定时间。

import { stripMarkdown } from './markdown';

export type WordCountParts = { pre: string; num: string; unit: string };

/** 计算文章字数的输入形状（结构上兼容 CollectionEntry<'blog'>） */
export type StatsPost = {
  data: { pubDate: Date; updatedDate?: Date };
  body?: string;
};

export type SiteStats = {
  articleCount: number;
  totalChars: number;
  recentCount: number;
  latestDate: Date | null;
};

/** 去掉所有空白后的字符数（中文/英文/数字/标点各算 1） */
export function countChars(text: string): number {
  return text.replace(/\s+/g, '').length;
}

/** 字数三段展示：pre + num + unit（0 字不带「约」；整万也保留 1 位小数，宽度稳定） */
export function formatWordCount(total: number): WordCountParts {
  if (total <= 0) return { pre: '', num: '0', unit: '字' };
  if (total < 10_000) return { pre: '约', num: String(total), unit: '字' };
  if (total < 100_000_000) return { pre: '约', num: (total / 10_000).toFixed(1), unit: '万字' };
  return { pre: '约', num: (total / 100_000_000).toFixed(1), unit: '亿字' };
}

function utcMidnight(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** 最近更新日期文案：null → 暂无更新；与构建年同为 UTC 年 → M 月 D 日；跨年 → YYYY 年 M 月 D 日 */
export function formatLatestDate(latest: Date | null, now: Date): string {
  if (!latest) return '暂无更新';
  const m = latest.getUTCMonth() + 1;
  const d = latest.getUTCDate();
  if (latest.getUTCFullYear() === now.getUTCFullYear()) return `${m} 月 ${d} 日`;
  return `${latest.getUTCFullYear()} 年 ${m} 月 ${d} 日`;
}

/** 最近更新日期的 ISO 日历日（YYYY-MM-DD，UTC），供 <time datetime> 使用 */
export function latestDateISO(latest: Date | null): string {
  if (!latest) return '';
  return latest.toISOString().slice(0, 10);
}

/** 构建期统计：文章数 / 累计字数 / 近 30 天更新 / 最近更新（有效日期 = updatedDate ?? pubDate） */
export function computeSiteStats(posts: StatsPost[], now: Date): SiteStats {
  const todayUTC = utcMidnight(now);
  const dayMs = 86_400_000;

  let totalChars = 0;
  let recentCount = 0;
  let latestMs: number | null = null;

  for (const post of posts) {
    totalChars += countChars(stripMarkdown(post.body ?? ''));

    const effective = post.data.updatedDate ?? post.data.pubDate;
    const effectiveMs = utcMidnight(effective);
    const days = (todayUTC - effectiveMs) / dayMs;
    // 含今天（days=0）共 30 个日历日；未来日期（days<0）不计
    if (days >= 0 && days < 30) recentCount++;

    if (latestMs === null || effectiveMs > latestMs) latestMs = effectiveMs;
  }

  return {
    articleCount: posts.length,
    totalChars,
    recentCount,
    latestDate: latestMs === null ? null : new Date(latestMs),
  };
}
