// 守卫：Astro 作用域样式不能落到 JS 动态创建的节点上。
//
// 背景（ISSUE-002 · S1）：`<script>` 用 `createElement` 造出来的节点（li / a / span…）
// 没有 Astro 编译期加上的 `data-astro-cid-*` 作用域属性，组件 `<style>` 里普通的
// 作用域选择器（编译成 `.results[data-astro-cid-x] a[data-astro-cid-x]`）全部匹配不到，
// 样式会**静默失效**——构建不报错、测试不红，只有人打开页面才发现。
// 正确写法：落到动态节点上的选择器整段包进 `:global(...)`（仍以静态节点作锚点）。
//
// 本文件纯静态扫描 `src/**/*.astro`（排除 `src/vendor/`）：
// - 动态-only 类名：`<script>` 里 `className = '…'`、innerHTML 模板里的 `class="…"`，
//   减去模板区出现过的类名（`class="…"` 与 `class:list` 里的字符串字面量）；
// - 动态-only 标签：`<script>` 里 `createElement('tag')`，减去模板区出现过的 `<tag`；
// - 二者在 `<style>`（跳过 `is:inline`）的选择器里出现、又不在 `:global(...)` 内 → 失败。
//
// 脚本引用的 `src/scripts/` 文件（桌宠、代码复制等）也算进来，它们造的节点同样没有作用域属性。
//
// 关于 `classList.add / remove / toggle`：**不计入**动态-only 类名。它们改的是页面里
// 已经渲染出来的节点（模板里的静态元素本来就带作用域属性，作用域样式照样命中），
// 例如 ModelWidget 的 `.pet-btn.is-loading`、FriendInfoCode 的 `.is-active`；
// 真正会失配的是「JS 新建、从未经过模板」的节点，其类名来自 `className =` / innerHTML。

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const __dirname = import.meta.dirname;
const SRC_ROOT = join(__dirname, '..');
const VENDOR_DIR = join(SRC_ROOT, 'vendor');
const SCRIPTS_DIR = join(SRC_ROOT, 'scripts');

/** 递归收集 src 下所有 .astro 文件（排除 src/vendor） */
function collectAstroFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (full === VENDOR_DIR) continue;
    if (entry.isDirectory()) out.push(...collectAstroFiles(full));
    else if (entry.name.endsWith('.astro')) out.push(full);
  }
  return out;
}

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/** 去掉所有 `:global(...)` 段（按括号配对，允许内部再套括号），返回只剩 scoped 选择器的样式文本 */
function stripGlobal(css: string): string {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const idx = css.indexOf(':global(', i);
    if (idx === -1) {
      out += css.slice(i);
      break;
    }
    out += css.slice(i, idx);
    let depth = 0;
    let j = idx + ':global'.length; // 指向 '('
    for (; j < css.length; j++) {
      if (css[j] === '(') depth++;
      else if (css[j] === ')') {
        depth--;
        if (depth === 0) {
          j++;
          break;
        }
      }
    }
    i = j;
  }
  return out;
}

/** 抽出 .astro 里指定标签的块内容；type=style 时跳过 is:inline（内联样式不经过作用域处理）；
 *  自闭合的 `<script … />`（如 JSON-LD slot 注入）没有正文，跳过且不吞掉后面的模板。 */
function extractBlocks(src: string, tag: 'style' | 'script'): string[] {
  const out: string[] = [];
  const openRe = new RegExp(`<${tag}\\b`, 'gi');
  let pos = 0;
  while (pos < src.length) {
    openRe.lastIndex = pos;
    const m = openRe.exec(src);
    if (!m) break;
    const start = m.index;
    const gt = src.indexOf('>', start);
    if (gt === -1) break;
    const attrs = src.slice(start + tag.length + 1, gt);
    if (/\/\s*$/.test(attrs)) {
      pos = gt + 1;
      continue;
    }
    if (tag === 'style' && /\bis:inline\b/.test(attrs)) {
      pos = gt + 1;
      continue;
    }
    const closeRe = new RegExp(`</${tag}\\s*>`, 'gi');
    closeRe.lastIndex = gt + 1;
    const cm = closeRe.exec(src);
    if (!cm) break;
    out.push(src.slice(gt + 1, cm.index));
    pos = cm.index + cm[0].length;
  }
  return out;
}

/** 模板区 = 去掉所有 <style>…</style>、<script>…</script> 与自闭合 <script …/> 后剩下的标记 */
function templateOf(src: string): string {
  const out: string[] = [];
  const openRe = /<(style|script)\b/gi;
  let pos = 0;
  while (pos < src.length) {
    openRe.lastIndex = pos;
    const m = openRe.exec(src);
    if (!m) break;
    const start = m.index;
    const tag = m[1].toLowerCase();
    const gt = src.indexOf('>', start);
    if (gt === -1) break;
    out.push(src.slice(pos, start));
    const attrs = src.slice(start + tag.length + 1, gt);
    if (/\/\s*$/.test(attrs)) {
      pos = gt + 1;
      continue;
    }
    const closeRe = new RegExp(`</${tag}\\s*>`, 'gi');
    closeRe.lastIndex = gt + 1;
    const cm = closeRe.exec(src);
    if (!cm) {
      pos = src.length;
      break;
    }
    pos = cm.index + cm[0].length;
  }
  out.push(src.slice(pos));
  return out.join('');
}

function isPlainClassToken(c: string): boolean {
  return /^[A-Za-z_][\w-]*$/.test(c);
}

/** 模板区里静态出现过的类名（class="…" 与 class:list 的字符串字面量） */
function templateClasses(tpl: string): Set<string> {
  const out = new Set<string>();
  const add = (text: string) => {
    for (const c of text.split(/\s+/)) if (isPlainClassToken(c)) out.add(c);
  };
  for (const m of tpl.matchAll(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) add(m[1] ?? m[2] ?? '');
  for (const m of tpl.matchAll(/class:list\s*=\s*\{([\s\S]*?)\}/g)) {
    for (const s of m[1].matchAll(/(['"])([^'"]*)\1/g)) add(s[2]);
  }
  return out;
}

/** 动态-only 类名：脚本新建节点的 className 赋值 / innerHTML 模板里的 class="…" 减去模板静态类名 */
function dynamicClasses(scripts: string[], tpl: string): Set<string> {
  const found = new Set<string>();
  const add = (text: string) => {
    for (const c of text.split(/\s+/)) if (isPlainClassToken(c)) found.add(c);
  };
  for (const s of scripts) {
    for (const m of s.matchAll(/\.className\s*=\s*(['"`])([^'"`]*)\1/g)) add(m[2]);
    for (const m of s.matchAll(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) add(m[1] ?? m[2] ?? '');
  }
  for (const c of templateClasses(tpl)) found.delete(c);
  return found;
}

/** 动态-only 标签：createElement('tag') 减去模板里出现过的 <tag */
function dynamicTags(scripts: string[], tpl: string): Set<string> {
  const found = new Set<string>();
  for (const s of scripts) {
    for (const m of s.matchAll(/createElement\(\s*['"]([a-zA-Z][\w-]*)['"]\s*\)/g)) {
      found.add(m[1].toLowerCase());
    }
  }
  for (const tag of [...found]) {
    if (new RegExp(`<${tag}(?=[\\s>/])`, 'i').test(tpl)) found.delete(tag);
  }
  return found;
}

/** 抽样式块里的选择器（去掉 :global(...) 与注释后，按规则块的 `{` 前文本切） */
function scopedSelectors(styleCss: string): string[] {
  const css = stripGlobal(stripComments(styleCss));
  const out: string[] = [];
  for (const m of css.matchAll(/([^{}]+)\{/g)) {
    const sel = m[1].trim();
    if (!sel || sel.startsWith('@')) continue;
    out.push(sel);
  }
  return out;
}

type Violation = { selector: string; kind: 'class' | 'tag'; name: string };

/** 在给定样式里找「动态-only 类名 / 标签」出现在非 :global 选择器里的违规 */
function findViolations(styleCss: string, dynClasses: Set<string>, dynTags: Set<string>): Violation[] {
  const out: Violation[] = [];
  for (const sel of scopedSelectors(styleCss)) {
    for (const part of sel.split(',')) {
      for (const compound of part.trim().split(/\s*[>+~]\s*|\s+/)) {
        if (!compound) continue;
        for (const m of compound.matchAll(/\.([A-Za-z_][\w-]*)/g)) {
          if (dynClasses.has(m[1])) out.push({ selector: sel, kind: 'class', name: m[1] });
        }
        const tag = /^([a-zA-Z][a-zA-Z0-9-]*)/.exec(compound);
        if (tag && dynTags.has(tag[1].toLowerCase())) out.push({ selector: sel, kind: 'tag', name: tag[1].toLowerCase() });
      }
    }
  }
  return out;
}

/** 顺着 import 找出这些脚本用到的 src/scripts/ 文件，返回它们的路径 */
function importedScripts(codes: string[], fromDir: string, seen = new Set<string>()): Set<string> {
  for (const code of codes) {
    for (const m of code.matchAll(/\b(?:import|from)\s*\(?\s*(['"])(\.[^'"]+)\1/g)) {
      const base = join(fromDir, m[2]);
      const file = ['', '.ts', '.js'].map((ext) => base + ext).find((f) => /\.(ts|js)$/.test(f) && existsSync(f));
      if (!file || !file.startsWith(SCRIPTS_DIR) || seen.has(file)) continue;
      seen.add(file);
      importedScripts([readFileSync(file, 'utf-8')], dirname(file), seen);
    }
  }
  return seen;
}

/** 分析一个真实的 .astro 文件，连同它的脚本引用的 src/scripts/ 文件 */
function analyzeFile(file: string) {
  const src = readFileSync(file, 'utf-8');
  const imported = importedScripts(extractBlocks(src, 'script'), dirname(file));
  return { imported, ...analyzeSource(src, [...imported].map((f) => readFileSync(f, 'utf-8'))) };
}

/** 对一个 .astro 源文件跑完整分析；importedCode 是它的脚本引用的文件内容 */
function analyzeSource(src: string, importedCode: string[] = []): {
  dynClasses: Set<string>;
  dynTags: Set<string>;
  violations: Violation[];
} {
  const styles = extractBlocks(src, 'style');
  const scripts = [...extractBlocks(src, 'script'), ...importedCode];
  const tpl = templateOf(src);
  const dynClasses = dynamicClasses(scripts, tpl);
  const dynTags = dynamicTags(scripts, tpl);
  const violations: Violation[] = [];
  for (const css of styles) violations.push(...findViolations(css, dynClasses, dynTags));
  return { dynClasses, dynTags, violations };
}

const LEGACY_SAMPLE = `---
---
<ul class="results"></ul>
<style>
  .results { padding: 6px; }
  .results a { display: block; }
  .results .t { font-weight: 600; }
</style>
<script>
  const a = document.createElement('a');
  const t = document.createElement('span');
  t.className = 't';
</script>
`;

const FIXED_SAMPLE = `---
---
<ul class="results"></ul>
<style>
  .results { padding: 6px; }
  .results :global(a) { display: block; }
  .results :global(.t) { font-weight: 600; }
</style>
<script>
  const a = document.createElement('a');
  const t = document.createElement('span');
  t.className = 't';
</script>
`;

describe('Astro 作用域样式不能落到动态创建的节点上', () => {
  it('自检：旧写法 .results a{} / .results .t{} 必须判违规，:global(...) 写法通过', () => {
    const legacy = analyzeSource(LEGACY_SAMPLE);
    expect(legacy.dynClasses.has('t'), '自检：应识别动态-only 类名 .t').toBe(true);
    expect(legacy.dynTags.has('a'), '自检：应识别动态-only 标签 a').toBe(true);
    // 模板里的静态类 .results 不能被当成动态类
    expect(legacy.dynClasses.has('results')).toBe(false);
    const legacyHits = legacy.violations.map((v) => `${v.kind}:${v.name}`);
    expect(legacyHits, '自检：旧写法 .results a{} 应命中动态标签 a').toContain('tag:a');
    expect(legacyHits, '自检：旧写法 .results .t{} 应命中动态类 .t').toContain('class:t');

    const fixed = analyzeSource(FIXED_SAMPLE);
    expect(fixed.dynClasses.has('t')).toBe(true);
    expect(fixed.dynTags.has('a')).toBe(true);
    expect(fixed.violations, '自检：:global(...) 包住的写法不该报违规').toEqual([]);
  });

  it('自检：:global() 里嵌套括号也不会漏剥（.results :global(a:not(.x)) 后不能残留动态选择器）', () => {
    const sample = `.results :global(a:not(.x)) { display: block; }\n.results .d { color: red; }`;
    const hits = findViolations(sample, new Set(['d']), new Set(['a']));
    expect(hits.map((v) => `${v.kind}:${v.name}`)).toEqual(['class:d']);
  });

  it('自检：SearchPanel.astro 的动态节点特征仍被守卫看见（否则守卫是空头支票）', () => {
    const src = readFileSync(join(SRC_ROOT, 'components', 'SearchPanel.astro'), 'utf-8');
    const { dynClasses, dynTags } = analyzeSource(src);
    for (const c of ['t', 'd']) expect(dynClasses.has(c), `应识别动态-only 类 .${c}`).toBe(true);
    for (const t of ['a', 'li', 'span']) expect(dynTags.has(t), `应识别动态-only 标签 ${t}`).toBe(true);
  });

  it('自检：脚本搬到别的文件里，造的节点照样要查；桌宠的六个文件都读到了', () => {
    const moved = LEGACY_SAMPLE.replace(/<script>[\s\S]*<\/script>/, "<script>import '../scripts/x';</script>");
    expect(analyzeSource(moved).violations).toEqual([]);
    const hits = analyzeSource(moved, extractBlocks(LEGACY_SAMPLE, 'script')).violations.map((v) => `${v.kind}:${v.name}`);
    expect(hits).toEqual(['tag:a', 'class:t']);

    const pet = analyzeFile(join(SRC_ROOT, 'components', 'ModelWidget.astro'));
    const names = [...pet.imported].map((f) => relative(SCRIPTS_DIR, f).replaceAll('\\', '/')).sort();
    expect(names).toEqual(['pet/keys.ts', 'pet/kuro.ts', 'pet/live2d.ts', 'pet/mouse.ts', 'pet/panel.ts', 'pet/widget.ts']);
  });

  it('src/**/*.astro（排除 vendor）里，动态节点没有落入非 :global(...) 的作用域选择器', () => {
    const files = collectAstroFiles(SRC_ROOT);
    expect(files.length, '应能扫到 .astro 文件').toBeGreaterThan(0);
    expect(files.some((f) => f.endsWith('SearchPanel.astro')), '扫描集应包含 SearchPanel.astro').toBe(true);

    for (const file of files) {
      const { violations } = analyzeFile(file);
      const detail = violations.map((v) => `${v.kind}:${v.name}（选择器：${v.selector}）`).join('；');
      expect(
        violations,
        `${relative(SRC_ROOT, file)} 有作用域样式落到 JS 动态创建的节点上（这些节点没有 data-astro-cid-* 接口，样式会静默失效）：` +
          `${detail}。请把该选择器整段包进 :global(...)，仍以静态元素作锚点。`
      ).toEqual([]);
    }
  });
});
