// 社交链接的单一数据源。
//
// 数据只在 consts.ts 的 SOCIAL 里维护一处：这里从 SOCIAL 派生出带 key / label 的
// 链接列表，供渲染器消费。consts.ts 里新填一个 gitee / 掘金 / CSDN，所有消费方一起更新。
//
// 消费方式：
// - ProfileCard：带图标，按 key 选 SVG
// - Footer：纯文字，直接 map label
//
// href 留空串的项会被 filterSocialLinks 剔除，consts.ts 里留空即隐藏。
// isExternalHref 统一「是否跳出站外」判断：http(s) 才开新标签页；
// mailto: 与同源 /rss.xml 原地打开（原先无条件 _blank 的怪行为随之理顺）。

import { SOCIAL } from '../consts';

export type SocialLink = {
  key: string;
  label: string;
  href: string;
};

/** consts.SOCIAL 里社交链接用得到的那几个字段（repo 不在此列） */
export type SocialConfig = {
  github?: string;
  gitee?: string;
  juejin?: string;
  csdn?: string;
  email?: string;
  rss?: string;
};

/** 从 SOCIAL 配置派生链接列表（顺序与 label 固定；email 非空时拼 mailto:）。 */
export function buildSocialLinks(social: SocialConfig): SocialLink[] {
  return [
    { key: 'github', label: 'GitHub', href: social.github ?? '' },
    { key: 'gitee', label: 'Gitee', href: social.gitee ?? '' },
    { key: 'juejin', label: '掘金', href: social.juejin ?? '' },
    { key: 'csdn', label: 'CSDN', href: social.csdn ?? '' },
    { key: 'email', label: 'Email', href: social.email ? `mailto:${social.email}` : '' },
    { key: 'rss', label: 'RSS', href: social.rss ?? '' },
  ];
}

/** 剔除留空的项。 */
export function filterSocialLinks(links: SocialLink[]): SocialLink[] {
  return links.filter((l) => l.href && l.href.trim() !== '');
}

/** http(s) 才算站外链接，才开新标签页 + 带 rel=noopener。 */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//.test(href);
}

export const SOCIAL_LINKS: SocialLink[] = filterSocialLinks(buildSocialLinks(SOCIAL));
