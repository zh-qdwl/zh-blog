// REQ-003 · SPEC-3 §3.1：代码一键复制的文案、可读名称与复位时长。

import { describe, it, expect } from 'vitest';
import {
  CODE_COPY_LABEL,
  CODE_COPY_HINT,
  CODE_COPY_RESET_MS,
  codeCopyAriaLabel,
  codeCopyAnnouncement,
} from './code-copy';
import { SHARE_RESET_MS } from './article-share';

describe('代码复制的文案与时长', () => {
  it('三种状态的按钮文字', () => {
    expect(CODE_COPY_LABEL).toEqual({ idle: '复制', success: '已复制', error: '重试' });
  });

  it('可读名称带第几段，三种状态各不相同', () => {
    expect(codeCopyAriaLabel('idle', 3)).toBe('复制第 3 段代码');
    expect(codeCopyAriaLabel('success', 3)).toBe('已复制第 3 段代码');
    expect(codeCopyAriaLabel('error', 3)).toBe('重试，复制第 3 段代码');
  });

  it('可读名称包含按钮上看得见的字（语音控制按看到的字喊得到）', () => {
    for (const state of ['idle', 'success', 'error'] as const) {
      expect(codeCopyAriaLabel(state, 1)).toContain(CODE_COPY_LABEL[state]);
    }
  });

  it('读屏播报：成功说第几段，失败说怎么办', () => {
    expect(codeCopyAnnouncement('success', 2)).toBe('第 2 段代码已复制');
    expect(codeCopyAnnouncement('error', 2)).toBe(CODE_COPY_HINT);
  });

  it('失败提示告诉读者可以手动选中复制', () => {
    expect(CODE_COPY_HINT).toBe('复制失败，请手动选中上面的代码复制');
  });

  it('复位时长与「分享本文」一致', () => {
    expect(CODE_COPY_RESET_MS).toBe(SHARE_RESET_MS);
  });
});
