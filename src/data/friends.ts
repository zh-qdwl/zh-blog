// 加一条友链：照下面的样子加一项，填 name、href、desc、avatar。页面代码不用动。
//   - 头像可以不填；没填或取不到时，卡片显示名称的第一个字。
//   - 外站地址不稳定的话，把图放进 public/，avatar 写本站路径，例如 '/friend-tudou.webp'。
// 删友链就删掉那一项。一条都没有时，友链页显示引导语，不会留一块空白。
//
// 本站给别人用的换链信息在下面的 FRIEND_LINK_INFO。

export const FRIEND_LINKS: FriendLink[] = [
  // 示例（填上即生效）：
  // { name: '某某的博客', desc: '前端 / 随笔', href: 'https://example.com', avatar: '/friend-avatar.webp' },
  {
    name: '土豆小宅',
    desc: '十年程序员，写技术、AI 和生活',
    href: 'https://blog.fhf.dpdns.org',
    avatar: '/friend-tudou.webp',
  },
];

/**
 * 本站提供给别人的换链信息。只有友链页在用（FriendInfoCode.astro），三种格式都取自这里。
 * 它的简介和 src/consts.ts 的 SITE_DESCRIPTION 是两回事，改一个不影响另一个。
 */
export const FRIEND_LINK_INFO = {
  name: '昊的博客',
  href: 'https://blog.zhgyx.dpdns.org/',
  desc: 'Welcome to Howard blog',
  avatar: 'https://blog.zhgyx.dpdns.org/touxiang.webp',
};

export type FriendLink = {
  name: string;
  desc: string;
  href: string;
  avatar?: string;
};
