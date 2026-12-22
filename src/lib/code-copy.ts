// REQ-003 · SPEC-3 §3.1：代码一键复制的文案、可读名称与复位时长（脚本与单测共用）。

import { SHARE_RESET_MS } from './article-share';

export type CodeCopyState = 'idle' | 'success' | 'error';

/** 按钮上看得见的字 */
export const CODE_COPY_LABEL: Record<CodeCopyState, string> = {
  idle: '复制',
  success: '已复制',
  error: '重试',
};

/** 失败时插在代码块下方的提示 */
export const CODE_COPY_HINT = '复制失败，请手动选中上面的代码复制';

/** 「已复制」多久后回到「复制」（ms），与「分享本文」同一个值 */
export const CODE_COPY_RESET_MS = SHARE_RESET_MS;

/** 按钮的可读名称。一页有多段代码，带上序号读屏才分得清 */
export function codeCopyAriaLabel(state: CodeCopyState, n: number): string {
  const prefix = { idle: '', success: '已', error: '重试，' }[state];
  return `${prefix}复制第 ${n} 段代码`;
}

/** 点击后给读屏播报的话 */
export function codeCopyAnnouncement(state: 'success' | 'error', n: number): string {
  return state === 'success' ? `第 ${n} 段代码已复制` : CODE_COPY_HINT;
}
