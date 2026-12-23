// REQ-005 · SPEC-6：友链卡片用到的三样小东西。
//
// - firstGlyph：头像没填或取不到时显示名称的第一个字，必须是完整的一个字。
// - hueFor：首字母的颜色由名称算出，同一个站点每次都是同一个颜色。
// - 首字母的配色：任何色相下，字和底的对比度都要够（WCAG AA，4.5:1）。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { firstGlyph, hueFor, TWO_COLUMNS_FROM } from './friends';
import { contrastRatio, type Rgba } from './contrast';

describe('firstGlyph：名称的第一个完整的字', () => {
  it.each([
    ['普通汉字', '土豆小宅', '土'],
    ['英文', 'Alice 的博客', 'A'],
    ['前面有空格', '  土豆小宅', '土'],
    ['前面有全角空格和换行', '\u3000\n土豆小宅', '土'],
    ['一家三口的表情（由 5 个码位拼成）', '👨‍👩‍👧 一家人', '👨‍👩‍👧'],
    ['国旗（由 2 个码位拼成）', '🇨🇳 中文博客', '🇨🇳'],
    ['生僻字（UTF-16 里占 2 个单位）', '𠮷野家', '𠮷'],
    ['带声调符号的字母', 'e\u0301cole', 'e\u0301'],
    ['空字符串', '', ''],
    ['只有空格', '   ', ''],
  ])('%s', (_name, input, expected) => {
    expect(firstGlyph(input)).toBe(expected);
  });

  it('不是简单地取第一个 UTF-16 单位（那样表情和生僻字会变成乱码）', () => {
    expect(firstGlyph('𠮷野家')).not.toBe('𠮷野家'.slice(0, 1));
    expect(firstGlyph('👨‍👩‍👧')).not.toBe('👨‍👩‍👧'.charAt(0));
  });
});

describe('hueFor：名称决定色相', () => {
  it('算法不变：「土豆小宅」是 149', () => {
    expect(hueFor('土豆小宅')).toBe(149);
  });

  it('结果总在 0–359 之间，同一个名称每次相同', () => {
    for (const name of ['', 'a', '土豆小宅', '👨‍👩‍👧', 'A very long site name that goes on and on']) {
      const h = hueFor(name);
      expect(Number.isInteger(h) && h >= 0 && h < 360).toBe(true);
      expect(hueFor(name)).toBe(h);
    }
  });
});

describe('几条起排两列', () => {
  it('4 条起（1–3 条每条占一整行，3 条排两列会空出半行）', () => {
    expect(TWO_COLUMNS_FROM).toBe(4);
  });
});

// ---------- 首字母的对比度 ----------

type Tone = { s: number; l: number }; // 百分数
type Pair = { fg: Tone; bg: Tone };

function hslToRgba(h: number, s: number, l: number): Rgba {
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return { r: f(0), g: f(8), b: f(4), a: 1 };
}

/** 从样式里取出亮色、暗色两套首字母配色（都是 hsl(var(--hue) S% L%) 的写法） */
function avatarPairs(css: string): { light: Pair; dark: Pair } {
  const tone = (body: string, prop: string): Tone => {
    const m = body.match(new RegExp(`(?:^|[;{\\s])${prop}\\s*:\\s*hsl\\(var\\(--hue\\)\\s+(\\d+)%\\s+(\\d+)%\\)`));
    if (!m) throw new Error(`样式里没有找到 ${prop}: hsl(var(--hue) …)`);
    return { s: Number(m[1]), l: Number(m[2]) };
  };
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map((m) => ({ selector: m[1].trim(), body: m[2] }))
    .filter((r) => /hsl\(var\(--hue\)/.test(r.body));
  const light = rules.find((r) => !r.selector.includes('dark'));
  const dark = rules.find((r) => r.selector.includes('dark'));
  if (!light || !dark) throw new Error('没有找到亮色和暗色两条首字母配色规则');
  return {
    light: { fg: tone(light.body, 'color'), bg: tone(light.body, 'background') },
    dark: { fg: tone(dark.body, 'color'), bg: tone(dark.body, 'background') },
  };
}

/** 0–359 每个色相都算一遍，返回最低的对比度和它所在的色相 */
function worstContrast({ fg, bg }: Pair): { ratio: number; hue: number } {
  let worst = { ratio: Infinity, hue: -1 };
  for (let hue = 0; hue < 360; hue++) {
    const ratio = contrastRatio(hslToRgba(hue, fg.s, fg.l), hslToRgba(hue, bg.s, bg.l));
    if (ratio < worst.ratio) worst = { ratio, hue };
  }
  return worst;
}

describe('首字母的对比度（REQ-005）', () => {
  it('自检：换算没错；旧的亮度 42% 在偏黄的色相下不合格', () => {
    expect(hslToRgba(0, 100, 50)).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(hslToRgba(120, 100, 25)).toEqual({ r: 0, g: 128, b: 0, a: 1 });
    expect(hslToRgba(210, 0, 100)).toEqual({ r: 255, g: 255, b: 255, a: 1 });

    const old = worstContrast({ fg: { s: 60, l: 42 }, bg: { s: 70, l: 92 } });
    expect(old.ratio).toBeLessThan(4.5);
    expect(old.ratio).toBeGreaterThan(2);

    const sample = avatarPairs(`
      .f-avatar { color: hsl(var(--hue) 60% 28%); background: hsl(var(--hue) 70% 92%); }
      :global([data-theme='dark']) .f-avatar { color: hsl(var(--hue) 60% 78%); background: hsl(var(--hue) 40% 22%); }
    `);
    expect(sample).toEqual({
      light: { fg: { s: 60, l: 28 }, bg: { s: 70, l: 92 } },
      dark: { fg: { s: 60, l: 78 }, bg: { s: 40, l: 22 } },
    });
  });

  it('FriendAvatar.astro：亮色、暗色两套，任何色相都不低于 4.5:1', () => {
    const src = readFileSync(join(import.meta.dirname, '..', 'components', 'FriendAvatar.astro'), 'utf-8');
    const style = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    const pairs = avatarPairs(style);
    for (const [theme, pair] of Object.entries(pairs)) {
      const worst = worstContrast(pair);
      expect(worst.ratio, `${theme} 下色相 ${worst.hue} 的对比度只有 ${worst.ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
