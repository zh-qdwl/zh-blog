// REQ-002 · SPEC-2 §3.3：文章底部分享 + 版权声明的常量与 URL 拼接（组件与测试共用）。

export type ShareStateKey = 'idle' | 'success' | 'error';
export type ShareText = { label: string; status: string };

/** 分享按钮三态文案（与 SPEC-2 §3.3 逐字一致；原型里的示意字样已去掉） */
export const SHARE_TEXT: Record<ShareStateKey, ShareText> = {
  idle: { label: '复制链接', status: '把链接发给朋友' },
  success: { label: '已复制', status: '链接已复制，可以去分享了' },
  error: { label: '复制链接', status: '复制失败，请手动复制下方链接' },
};

/** success 态多久后自动回到 idle（ms） */
export const SHARE_RESET_MS = 2600;

/** 版权声明默认转载约定句（待负责人最终定稿；集中在这里便于上线前替换） */
export const COPYRIGHT_REPOST_NOTE = '欢迎非商业转载，请注明作者与原文链接；未经授权请勿用于商业用途。';

/** 文章分享/版权用的原文 URL：/blog/<postId>/（带尾斜杠，与 canonical 同源） */
export function buildArticleUrl(site: URL | string, postId: string): string {
  return new URL(`/blog/${postId}/`, site).toString();
}

/** 版权声明的发布日期文案：YYYY 年 M 月 D 日（UTC，与 FormattedDate 同一天） */
export function formatCopyrightDate(date: Date): string {
  return `${date.getUTCFullYear()} 年 ${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`;
}

/** 版权声明 <time datetime> 用的日期：YYYY-MM-DD（UTC） */
export function formatCopyrightISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}
