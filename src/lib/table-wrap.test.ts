// ISSUE-004 T2：表格横向滚动容器 rehype 插件（src/lib/table-wrap.ts）单测 + 配置/样式源扫描。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { wrapTables, rehypeTableWrap, type HastNode } from './table-wrap';

const SRC_ROOT = join(import.meta.dirname, '..');

function el(tagName: string, children: HastNode[] = [], properties: Record<string, unknown> = {}): HastNode {
  return { type: 'element', tagName, properties, children };
}
function text(value: string): HastNode {
  return { type: 'text', value };
}

/** 最小文章 hast 树：p(前) → table(thead>tr>th>A / tbody) → p(后) */
function articleTree(): HastNode {
  const table = el('table', [
    el('thead', [el('tr', [el('th', [text('能力')], {})])]),
    el('tbody', [el('tr', [el('td', [text('OCR 图片转文字')], {})])]),
  ]);
  return { type: 'root', children: [el('p', [text('前')]), table, el('p', [text('后')])] };
}

function walk(node: HastNode, out: HastNode[] = []): HastNode[] {
  out.push(node);
  for (const c of node.children ?? []) walk(c, out);
  return out;
}
function tablesIn(tree: HastNode): HastNode[] {
  return walk(tree).filter((n) => n.type === 'element' && n.tagName === 'table');
}
function wrapsIn(tree: HastNode): HastNode[] {
  return walk(tree).filter((n) => {
    if (n.type !== 'element' || n.tagName !== 'div') return false;
    const cls = n.properties?.className;
    return Array.isArray(cls) ? cls.includes('table-scroll') : cls === 'table-scroll';
  });
}
/** 检查函数：每张 table 都必须正好是某个 .table-scroll 的直接子节点 */
function everyTableWrapped(tree: HastNode): boolean {
  const tabs = tablesIn(tree);
  const wraps = wrapsIn(tree);
  return tabs.length > 0 && tabs.every((t) => wraps.some((w) => (w.children ?? []).includes(t)));
}

describe('wrapTables：把 table 包进 .table-scroll 横向滚动容器', () => {
  it('table 被 div.table-scroll 包住（tabindex=0 / role=region / aria-label 非空），内容原样保留', () => {
    const tree = articleTree();
    wrapTables(tree);
    expect(everyTableWrapped(tree), 'table 应正好是 .table-scroll 的直接子节点').toBe(true);
    const wraps = wrapsIn(tree);
    expect(wraps).toHaveLength(1);
    const w = wraps[0];
    expect(w.properties?.className).toEqual(['table-scroll']);
    expect(w.properties?.tabIndex).toBe(0);
    expect(w.properties?.role).toBe('region');
    expect(typeof w.properties?.ariaLabel).toBe('string');
    expect((w.properties?.ariaLabel as string).length).toBeGreaterThan(0);
    // 根节点结构：前 p / 包装 div / 后 p，顺序不变
    expect(tree.children).toHaveLength(3);
    expect(tree.children![1]).toBe(w);
    expect(w.children).toHaveLength(1);
    // 表格内部内容不被改动
    const table = w.children![0];
    expect(table.tagName).toBe('table');
    const th = walk(table).find((n) => n.tagName === 'th')!;
    expect(th.children![0]).toEqual({ type: 'text', value: '能力' });
    const td = walk(table).find((n) => n.tagName === 'td')!;
    expect(td.children![0]).toEqual({ type: 'text', value: 'OCR 图片转文字' });
    // 前后正文段落原样
    expect(tree.children![0].children![0]).toEqual({ type: 'text', value: '前' });
    expect(tree.children![2].children![0]).toEqual({ type: 'text', value: '后' });
  });

  it('幂等：已包过的树再跑一次不重复嵌套', () => {
    const tree = articleTree();
    wrapTables(tree);
    wrapTables(tree);
    wrapTables(tree);
    expect(wrapsIn(tree)).toHaveLength(1);
    expect(tablesIn(tree)).toHaveLength(1);
    expect(everyTableWrapped(tree)).toBe(true);
  });

  it('递归进其它容器（blockquote / div 里的表格也包），非 table 元素/文本原样', () => {
    const inner = el('table', [el('tbody', [el('tr', [el('td', [text('x')])])])]);
    const tree: HastNode = {
      type: 'root',
      children: [
        { type: 'text', value: '文本' },
        el('blockquote', [el('p', [text('quote')]), inner]),
        el('div', [el('table', [])]),
      ],
    };
    wrapTables(tree);
    expect(tablesIn(tree)).toHaveLength(2);
    expect(wrapsIn(tree)).toHaveLength(2);
    expect(everyTableWrapped(tree)).toBe(true);
    expect(tree.children![0]).toEqual({ type: 'text', value: '文本' });
  });

  it('自检：未包的原始树必须判「没全包」，包好的树才通过（检查函数不是空头支票）', () => {
    const raw = articleTree();
    expect(everyTableWrapped(raw)).toBe(false);
    wrapTables(raw);
    expect(everyTableWrapped(raw)).toBe(true);
    // 没有表格的树不算「全包」（tables.length > 0 才 true）
    expect(everyTableWrapped({ type: 'root', children: [el('p', [])] })).toBe(false);
  });

  it('rehypeTableWrap 插件入口返回的 transformer 就地包表', () => {
    const tree = articleTree();
    const transformer = rehypeTableWrap();
    transformer(tree);
    expect(everyTableWrapped(tree)).toBe(true);
  });
});

describe('配置 / 样式源扫描（T2）', () => {
  it('astro.config.mjs 的 markdown 挂了 rehypePlugins: [rehypeTableWrap]', () => {
    const cfg = readFileSync(join(SRC_ROOT, '..', 'astro.config.mjs'), 'utf-8');
    expect(cfg).toMatch(/import\s*\{[^}]*rehypeTableWrap[^}]*\}\s*from\s*'\.\/src\/lib\/table-wrap'/);
    expect(cfg).toMatch(/rehypePlugins:\s*\[[^\]]*rehypeTableWrap/);
  });

  it('base.css 有 .table-scroll 横向滚动样式 + ≤640 表格 min-width: 520px', () => {
    const css = readFileSync(join(SRC_ROOT, 'styles', 'base.css'), 'utf-8');
    expect(css).toMatch(/\.prose \.table-scroll\s*\{[^}]*overflow-x:\s*auto/);
    expect(css).toMatch(/\.prose \.table-scroll\s*\{[^}]*max-width:\s*100%/);
    expect(css).toMatch(/\.prose \.table-scroll\s*\{[^}]*overscroll-behavior-x:\s*contain/);
    expect(css).toMatch(/\.prose \.table-scroll\s*>\s*table\s*\{[^}]*margin:\s*0/);
    expect(css).toMatch(
      /@media \(max-width: 640px\)\s*\{\s*\.prose \.table-scroll > table\s*\{[^}]*min-width:\s*520px/
    );
    // 首列保底 150px（ISSUE-004 测试第 1 轮 T2-2：auto 布局下首列被挤到 135px）
    expect(css).toMatch(
      /\.prose \.table-scroll > table th:first-child,\s*\.prose \.table-scroll > table td:first-child\s*\{[^}]*min-width:\s*150px/
    );
  });
});
