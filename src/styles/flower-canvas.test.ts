// ISSUE-007 守卫：选区开花的画布必须脱离文档流。
//
// 画布是 .prose 的直接子元素，`.prose.has-flower-canvas > *`（0,2,0）会给它 position: relative。
// 画布自己的规则若写成单独的 `.flower-canvas`（0,1,0）就会被盖掉，画布留在文档流里：
// 正文后多出一段和正文等高的空白、花画在空白里、窗口变窄后整页横向溢出。
// 所以选择器必须写成 `.prose.has-flower-canvas > .flower-canvas`（0,3,0），不能「简化」。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const CANVAS_SELECTOR = '.prose.has-flower-canvas > .flower-canvas';

type Rule = { selectors: string[]; body: string };

function parseRules(css: string): Rule[] {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...noComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selectors: m[1].split(',').map((s) => s.trim().replace(/\s+/g, ' ')),
    body: m[2],
  }));
}

describe('选区开花画布的定位（ISSUE-007）', () => {
  const rules = parseRules(readFileSync(join(import.meta.dirname, 'base.css'), 'utf-8'));

  it('position: absolute 与 z-index: 0 写在权重够高的选择器上', () => {
    const rule = rules.find((r) => r.selectors.includes(CANVAS_SELECTOR));
    expect(rule, `base.css 缺少 ${CANVAS_SELECTOR} 规则`).toBeDefined();
    expect(rule!.body).toMatch(/(?:^|[;\s])position:\s*absolute\s*;/);
    expect(rule!.body).toMatch(/(?:^|[;\s])z-index:\s*0\s*;/);
  });

  it('没有单独的 .flower-canvas 规则（权重不够，会被 > * 盖掉）', () => {
    expect(rules.filter((r) => r.selectors.includes('.flower-canvas'))).toEqual([]);
  });
});
