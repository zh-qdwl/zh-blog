// ISSUE-009 守卫：文章页两栏居中、侧栏给桌宠留位、页脚居中。
//
// I2：文章和目录原来分在版面两端，中间空 200px；现在按各自的宽度排成一组再居中，栏距 32px。
// I1：桌宠改为始终显示后会压到页面左下角的内容，所以
//     - 页脚内容居中，避开左下角；
//     - 侧栏最后一张卡片下面留 80px 给桌宠站，只在会挡到的窗口宽度、且桌宠没收起时才留。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Rule = { media: string | null; selector: string; body: string };

/** 极简 CSS 解析：只认普通规则和 @media 里的规则，够扫本站的 layout.css */
function parseCss(css: string): Rule[] {
  const out: Rule[] = [];
  const walk = (text: string, media: string | null) => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      if (open === -1) break;
      const head = text.slice(i, open).trim().replace(/\s+/g, ' ');
      let depth = 1;
      let j = open + 1;
      for (; j < text.length && depth > 0; j++) {
        if (text[j] === '{') depth++;
        else if (text[j] === '}') depth--;
      }
      const inner = text.slice(open + 1, j - 1);
      if (head.startsWith('@media')) walk(inner, head.replace(/^@media\s*/, ''));
      else if (!head.startsWith('@')) for (const s of head.split(',')) out.push({ media, selector: s.trim(), body: inner });
      i = j;
    }
  };
  walk(css.replace(/\/\*[\s\S]*?\*\//g, ''), null);
  return out;
}

/** 取某条规则里某个属性的值（同一选择器写了多次取最后一次）；没有就是 undefined */
function valueOf(rules: Rule[], media: string | null, selector: string, prop: string): string | undefined {
  let found: string | undefined;
  for (const r of rules) {
    if (r.media !== media || r.selector !== selector) continue;
    for (const d of r.body.split(';')) {
      const at = d.indexOf(':');
      if (at !== -1 && d.slice(0, at).trim() === prop) found = d.slice(at + 1).trim().replace(/\s+/g, ' ');
    }
  }
  return found;
}

const rules = parseCss(readFileSync(join(import.meta.dirname, 'layout.css'), 'utf-8'));
const get = (media: string | null, selector: string, prop: string) => valueOf(rules, media, selector, prop);

describe('layout.css 解析自检', () => {
  it('分得清媒体查询内外、逗号选择器和注释', () => {
    const sample = parseCss(`
      /* .a { gap: 99px; } */
      .a, .b { gap: 1px; color: red; }
      @media (max-width: 960px) { .a { gap: 2px; } }
      @keyframes spin { from { gap: 3px; } }
    `);
    expect(valueOf(sample, null, '.a', 'gap')).toBe('1px');
    expect(valueOf(sample, null, '.b', 'gap')).toBe('1px');
    expect(valueOf(sample, '(max-width: 960px)', '.a', 'gap')).toBe('2px');
    expect(valueOf(sample, null, '.a', 'padding')).toBeUndefined();
    expect(sample.some((r) => r.selector === 'from')).toBe(false);
  });
});

describe('文章和目录作为一组居中（ISSUE-009 I2）', () => {
  it('两栏按文章宽度和目录宽度排，整组居中', () => {
    expect(get(null, '.layout-toc', 'grid-template-columns')).toBe('minmax(0, var(--maxw-prose)) var(--toc-w)');
    expect(get(null, '.layout-toc', 'justify-content')).toBe('center');
  });

  it('1100px 及以下目录隐藏，剩下的文章单列仍按文章宽度居中', () => {
    expect(get('(max-width: 1100px)', '.layout-toc', 'grid-template-columns')).toBe('minmax(0, var(--maxw-prose))');
  });
});

describe('侧栏给桌宠留 80px（ISSUE-009 I1）', () => {
  const HOVER = 'and (hover: hover)';
  const sidebarOf = (pet: string) => `body:has(#pet-widget[data-pet='${pet}'][data-mode='2d']) .sidebar`;

  it('看板娘：961–1439px', () => {
    expect(get(`(min-width: 961px) and (max-width: 1439px) ${HOVER}`, sidebarOf('live2d'), 'padding-bottom')).toBe('80px');
  });

  it('打字猫外框更宽：961–1549px', () => {
    expect(get(`(min-width: 961px) and (max-width: 1549px) ${HOVER}`, sidebarOf('kuro'), 'padding-bottom')).toBe('80px');
  });

  it('只有这两条规则给侧栏留底部空白（收起、触屏、更宽的窗口都不留）', () => {
    const padded = rules.filter((r) => /\.sidebar$/.test(r.selector) && /padding(-bottom)?\s*:/.test(r.body));
    expect(padded.map((r) => r.selector).sort()).toEqual([sidebarOf('kuro'), sidebarOf('live2d')]);
  });
});

describe('页脚内容居中，避开左下角的桌宠（ISSUE-009 I1）', () => {
  it('961px 及以上排一行，三组居中、间距 28px', () => {
    expect(get(null, '.footer-inner', 'justify-content')).toBe('center');
    expect(get(null, '.footer-inner', 'gap')).toBe('28px');
  });

  it('960px 及以下上下排成三行，行距 8px', () => {
    expect(get('(max-width: 960px)', '.footer-inner', 'flex-direction')).toBe('column');
    expect(get('(max-width: 960px)', '.footer-inner', 'gap')).toBe('8px');
  });

  it('640px 及以下保持原样：行距补回 12px，仍靠左', () => {
    expect(get('(max-width: 640px)', '.footer-inner', 'gap')).toBe('12px');
    expect(get('(max-width: 640px)', '.footer-inner', 'align-items')).toBe('flex-start');
  });
});

describe('手机页头的三个按钮靠右（ISSUE-013 E4）', () => {
  it('640px 及以下由 .nav-actions 自己推到右边（.nav-links 在这里是隐藏的）', () => {
    expect(get('(max-width: 640px)', '.nav-links', 'display')).toBe('none');
    expect(get('(max-width: 640px)', '.nav-actions', 'margin-left')).toBe('auto');
  });

  it('只写在这个断点里：写到外面，641px 以上会和导航链接平分空隙', () => {
    const others = rules.filter((r) => r.selector === '.nav-actions' && r.media !== '(max-width: 640px)' && /margin(-left)?\s*:/.test(r.body));
    expect(others).toEqual([]);
    expect(get(null, '.nav-links', 'margin-left')).toBe('auto');
  });
});

describe('系列标记和分类之间有间距（ISSUE-013 E7）', () => {
  const src = readFileSync(join(import.meta.dirname, '..', 'pages', 'blog', '[...slug].astro'), 'utf-8');
  const style = parseCss(src.match(/<style>([\s\S]*?)<\/style>/)![1]);

  it('系列标记右边留 12px', () => {
    expect(valueOf(style, null, '.series-banner', 'margin')).toBe('0 12px 10px 0');
  });

  it('分类不拆行：只加间距的话，窄屏上「教程」两个字会被拆到两行', () => {
    expect(valueOf(style, null, '.category', 'white-space')).toBe('nowrap');
  });
});
