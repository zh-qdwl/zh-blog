// 网站动态的纯计算函数（REQ-002 · SPEC-2 §3.4）。不 import astro:content，可直接单测。
// 年 / 月 / 日一律按 UTC 取，避免本地时区把 UTC 午夜日期算成前一天。

export type ActivityEntry = {
  id: string;
  date: Date;
  title: string;
  description?: string;
  draft?: boolean;
};

export type ActivityMonthGroup = { month: number; entries: ActivityEntry[] };
export type ActivityYearGroup = { year: number; months: ActivityMonthGroup[] };

/** 剔除 draft: true 的条目（返回新数组） */
export function filterPublishedActivities(entries: ActivityEntry[]): ActivityEntry[] {
  return entries.filter((e) => !e.draft);
}

function utcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** 按 date 的 UTC 日历日倒序；同一日期按 id 升序（确定性 tie-break）；不改入参 */
export function sortActivities(entries: ActivityEntry[]): ActivityEntry[] {
  return [...entries].sort((a, b) => utcDay(b.date) - utcDay(a.date) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** 年 → 月两级分组：年倒序、月倒序、月内按 sortActivities 排序；空数组返回 [] */
export function groupActivities(entries: ActivityEntry[]): ActivityYearGroup[] {
  const sorted = sortActivities(entries);
  const years: ActivityYearGroup[] = [];

  for (const entry of sorted) {
    const year = entry.date.getUTCFullYear();
    const month = entry.date.getUTCMonth() + 1;

    let yg = years.find((g) => g.year === year);
    if (!yg) {
      yg = { year, months: [] };
      years.push(yg);
    }
    let mg = yg.months.find((m) => m.month === month);
    if (!mg) {
      mg = { month, entries: [] };
      yg.months.push(mg);
    }
    mg.entries.push(entry);
  }

  years.sort((a, b) => b.year - a.year);
  for (const yg of years) yg.months.sort((a, b) => b.month - a.month);
  return years;
}

/** 日期文案：M 月 D 日（UTC） */
export function formatActivityDay(date: Date): string {
  return `${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`;
}

/** <time datetime> 用：YYYY-MM-DD（UTC） */
export function activityDateISO(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
