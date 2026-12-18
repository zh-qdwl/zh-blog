// REQ-002 · SPEC-2 §3.3：文章分享/版权常量与 URL 拼接单测。

import { describe, it, expect } from 'vitest';
import {
  SHARE_TEXT,
  SHARE_RESET_MS,
  COPYRIGHT_ORIGINAL_NOTE,
  COPYRIGHT_REPOST_NOTE,
  buildArticleUrl,
  formatCopyrightDate,
  formatCopyrightISO,
} from './article-share';

describe('buildArticleUrl：/blog/<postId>/ 带尾斜杠，与 canonical 同源', () => {
  it('字符串 origin 与 URL 对象都能拼出带尾斜杠的原文地址', () => {
    expect(buildArticleUrl('https://blog.zhgyx.dpdns.org', 'hello-world')).toBe(
      'https://blog.zhgyx.dpdns.org/blog/hello-world/'
    );
    expect(buildArticleUrl(new URL('https://blog.zhgyx.dpdns.org'), 'tmux-guide')).toBe(
      'https://blog.zhgyx.dpdns.org/blog/tmux-guide/'
    );
  });

  it('尾斜杠只加一次（不会出现 // 或缺少 /）', () => {
    const url = buildArticleUrl('https://blog.zhgyx.dpdns.org', 'hello-world');
    expect(url.endsWith('/blog/hello-world/')).toBe(true);
    expect(url).not.toContain('/blog/hello-world//');
    expect(url.endsWith('/')).toBe(true);
  });

  it('自检：canonical 形状的 URL 必须与 new URL(path, site) 结果一致', () => {
    const site = new URL('https://blog.zhgyx.dpdns.org');
    expect(buildArticleUrl(site, 'abc')).toBe(new URL('/blog/abc/', site).toString());
  });
});

describe('SHARE_TEXT：三态文案与 SPEC-2 §3.3 逐字一致', () => {
  it('idle / success / error 的 label 与 status', () => {
    expect(SHARE_TEXT.idle).toEqual({ label: '复制链接', status: '把链接发给朋友' });
    expect(SHARE_TEXT.success).toEqual({ label: '已复制', status: '链接已复制，可以去分享了' });
    expect(SHARE_TEXT.error).toEqual({ label: '复制链接', status: '复制失败，请手动复制下方链接' });
  });

  it('文案里不带原型/示意字样；success 自动复位时长为 2600ms', () => {
    for (const state of ['idle', 'success', 'error'] as const) {
      expect(SHARE_TEXT[state].label).not.toContain('示意');
      expect(SHARE_TEXT[state].status).not.toContain('示意');
      expect(SHARE_TEXT[state].status).not.toContain('原型');
      expect(SHARE_TEXT[state].label.length).toBeGreaterThan(0);
      expect(SHARE_TEXT[state].status.length).toBeGreaterThan(0);
    }
    expect(SHARE_RESET_MS).toBe(2600);
    // 自检：error 态 label 与 idle 相同（回退到「复制链接」），status 必须不同
    expect(SHARE_TEXT.error.label).toBe(SHARE_TEXT.idle.label);
    expect(SHARE_TEXT.error.status).not.toBe(SHARE_TEXT.idle.status);
  });
});

describe('版权声明日期与转载约定（默认草案）', () => {
  it('YYYY 年 M 月 D 日 / YYYY-MM-DD 一律按 UTC 取', () => {
    const d = new Date('2026-08-11T00:00:00Z');
    expect(formatCopyrightDate(d)).toBe('2026 年 8 月 11 日');
    expect(formatCopyrightISO(d)).toBe('2026-08-11');
    expect(formatCopyrightDate(new Date('2026-12-31T23:30:00Z'))).toBe('2026 年 12 月 31 日');
    expect(formatCopyrightISO(new Date('2026-01-05T00:00:00Z'))).toBe('2026-01-05');
  });

  it('版权声明两句固定文案为 2026-12-18 负责人定稿（方案 B）逐字一致', () => {
    expect(COPYRIGHT_ORIGINAL_NOTE).toBe('文中如有引用或转载的内容，会单独注明来源。');
    expect(COPYRIGHT_REPOST_NOTE).toBe(
      '想转载？欢迎注明作者「昊」和原文链接后非商业分享；商用或整站搬运请先联系我。'
    );
    // 自检：定稿文案里不该残留旧草案字样，也不带占位符
    expect(COPYRIGHT_ORIGINAL_NOTE).not.toContain('{');
    expect(COPYRIGHT_REPOST_NOTE).not.toContain('{');
    expect(COPYRIGHT_REPOST_NOTE).not.toContain('未经授权');
  });
});
