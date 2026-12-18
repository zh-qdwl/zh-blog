import { getCollection } from 'astro:content';
import { filterPublishedActivities, groupActivities, type ActivityEntry, type ActivityYearGroup } from './activity-core';

/**
 * 网站动态数据入口：读 activity 集合 → 去 draft → 年/月分组（倒序）。
 * 新增一条动态只需在 src/content/activity/ 放一个 .md 文件，不改这里。
 */
export async function getActivityGroups(): Promise<ActivityYearGroup[]> {
  const raw = await getCollection('activity');
  const entries: ActivityEntry[] = raw.map((e) => ({
    id: e.id,
    date: e.data.date,
    title: e.data.title,
    description: e.data.description,
    draft: e.data.draft,
  }));
  return groupActivities(filterPublishedActivities(entries));
}
