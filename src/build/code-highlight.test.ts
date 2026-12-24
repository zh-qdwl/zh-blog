// ISSUE-013 E3 / E7：代码块的文字颜色和层级图。
//
// 对比度查的是整个主题，不是现有几篇文章：以后文章里出现新的语言，也在范围内。
// shiki 是 Astro 自带的依赖，只在单测里引用。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bundledThemes, type BundledTheme } from 'shiki';
import { contrastRatio } from '../lib/contrast';
import { codeTransformers, isTreeDiagram, themedStyle } from './code-highlight';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...p: string[]) => readFileSync(join(ROOT, ...p), 'utf-8');

/** tokens.css 里某个主题下的令牌值（暗色没写的沿用亮色） */
function tokens(theme: 'light' | 'dark'): Record<string, string> {
  const css = read('src', 'styles', 'tokens.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const block = (sel: string) => css.match(new RegExp(`(?:^|\\})\\s*${sel}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  const parse = (body: string) => Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const light = parse(block(':root'));
  return theme === 'light' ? light : { ...light, ...parse(block(":root\\[data-theme='dark'\\]")) };
}

/** #fff → #ffffff：主题里有 3 位的写法，contrast.ts 只认 6 位 */
const hex6 = (c: string) => c.toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, '#$1$1$2$2$3$3');

/** astro.config.mjs 里用的主题名 */
function themeName(theme: 'light' | 'dark'): BundledTheme {
  const m = read('astro.config.mjs').match(new RegExp(`${theme}:\\s*'([\\w-]+)'`));
  if (!m) throw new Error(`astro.config.mjs 里没有找到 ${theme} 主题`);
  return m[1] as BundledTheme;
}

/** 主题里压在代码块底色上的全部文字颜色（自带底色的那几条不算） */
async function themeColors(theme: 'light' | 'dark') {
  const t = (await bundledThemes[themeName(theme)]()).default;
  const rules = t.settings ?? t.tokenColors ?? [];
  const fgs = rules.filter((r) => !r.settings?.background).map((r) => r.settings?.foreground);
  const bg = hex6(t.colors!['editor.background']);
  return { bg, fgs: [...new Set([...fgs, t.colors!['editor.foreground']].filter((c): c is string => Boolean(c)).map(hex6))] };
}

/** 低于 4.5:1 的颜色。replace=false 时用主题原色 */
async function tooLight(theme: 'light' | 'dark', replace: boolean): Promise<string[]> {
  const { bg, fgs } = await themeColors(theme);
  const vars = tokens(theme);
  return fgs.filter((fg) => {
    const out = replace ? themedStyle(`color:${fg}`).slice('color:'.length) : fg;
    const v = out.match(/^var\((--[\w-]+)\)$/);
    const color = v ? vars[v[1]] : out;
    if (!color) throw new Error(`tokens.css 里没有 ${out}（${theme}）`);
    return contrastRatio(color, bg) < 4.5;
  });
}

describe('代码文字的对比度（ISSUE-013 E3）', () => {
  it('自检：不做替换时，亮色报出 #e36209，暗色报出 #6a737d', async () => {
    expect(await tooLight('light', false)).toContain('#e36209');
    expect(await tooLight('dark', false)).toContain('#6a737d');
    expect((await themeColors('light')).fgs.length).toBeGreaterThan(5);
    expect((await themeColors('dark')).fgs.length).toBeGreaterThan(5);
  });

  it.each(['light', 'dark'] as const)('%s 主题里每一种文字颜色，替换后都不低于 4.5:1', async (theme) => {
    expect(await tooLight(theme, true)).toEqual([]);
  });

  it('只换点名的几种颜色，大小写都认，其余原样', () => {
    expect(themedStyle('color:#6A737D;--shiki-dark:#6A737D')).toBe('color:var(--code-comment);--shiki-dark:var(--code-comment)');
    expect(themedStyle('color:#E36209;--shiki-dark:#FFAB70')).toBe('color:var(--code-variable);--shiki-dark:var(--code-variable)');
    expect(themedStyle('color:#D73A49;--shiki-dark:#F97583')).toBe('color:#D73A49;--shiki-dark:#F97583');
  });
});

describe('层级图（ISSUE-013 E7）', () => {
  it('带 ├── 或 └── 的算，普通命令、表格线不算', () => {
    expect(isTreeDiagram('tmux server\n└── session 会话')).toBe(true);
    expect(isTreeDiagram('src\n├── lib\n└── pages')).toBe(true);
    expect(isTreeDiagram('tmux new -s myproject')).toBe(false);
    expect(isTreeDiagram('git log --oneline -- src')).toBe(false);
    expect(isTreeDiagram('│ a │ b │\n───────')).toBe(false);
  });

  it('转换器：给层级图的 <pre> 加 data-tree，别的不加；astro.config.mjs 用上了它们', () => {
    const run = (source: string) => {
      const node = { type: 'element' as const, tagName: 'pre', properties: {} as Record<string, unknown>, children: [] };
      for (const t of codeTransformers) t.pre?.call({ source } as never, node as never);
      return node.properties;
    };
    expect(run('a\n└── b')).toHaveProperty('data-tree');
    expect(run('npm test')).not.toHaveProperty('data-tree');
    expect(read('astro.config.mjs')).toMatch(/transformers:\s*codeTransformers/);
  });

  it('base.css：层级图不折行；手机上「复制」单独占一行', () => {
    const css = read('src', 'styles', 'base.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.prose pre\[data-tree\]\s*\{[^}]*white-space:\s*pre\s*!important/);
    expect(css).toMatch(/@media \(max-width: 640px\)\s*\{\s*\.prose pre\[data-tree\] \.code-copy\s*\{[^}]*float:\s*none/);
  });
});
