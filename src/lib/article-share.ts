// REQ-002 · SPEC-2 §3.3 / ISSUE-006：文章分享的文案常量与 URL 拼接（组件与测试共用）。
// 仅保留分享三态文案、复位时长与原文 URL（旧版权区块已随 ISSUE-006 移除）。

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

/** 文章分享用的原文 URL：/blog/<postId>/（带尾斜杠，与 canonical 同源） */
export function buildArticleUrl(site: URL | string, postId: string): string {
  return new URL(`/blog/${postId}/`, site).toString();
}
