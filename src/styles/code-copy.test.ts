// ISSUE-008 I1 守卫：窄屏上「复制」按钮要给右下角的悬浮按钮让出位置。
//
// 悬浮按钮（返回顶部、直达评论）固定在屏幕右下角，「复制」原本贴着代码块右上角，
// 800px 以下两者横向重叠：代码块滚到屏幕底部附近时「复制」被盖住一截，
// 点到右边缘会误触「返回顶部」。所以窄屏下把「复制」往左挪，横向错开。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(import.meta.dirname, 'base.css'), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('复制按钮避开悬浮按钮（ISSUE-008）', () => {
  it('800px 及以下 margin-right 为 16px（比默认的 -6px 左移 22px）', () => {
    expect(css).toMatch(/@media \(max-width: 800px\)\s*\{\s*\.code-copy\s*\{[^}]*margin-right:\s*16px\s*;/);
  });

  it('默认位置不变：基础规则的右外边距仍是 -6px', () => {
    expect(css).toMatch(/(?:^|\})\s*\.code-copy\s*\{[^}]*margin:\s*-4px -6px -2px 12px\s*;/);
  });
});
