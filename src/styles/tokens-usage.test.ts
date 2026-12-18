// ISSUE-005 P3-5 / P3-6 守卫：
//  P3-5 时长与圆角全部走 tokens.css 的令牌（设计师口径）：
//       --dur-fast 150 / --dur 220 / --dur-slow 320
//       --radius-xs 4 / --radius-sm 8 / --radius-md 10 / --radius 12 / --radius-card 16 / --radius-pill 999
//       transition/transition-duration 不得写裸时长；border-radius 不得写裸 px
//       （prefers-reduced-motion 覆盖块里的 0.01ms 不算）。
//  P3-6 skip link：BaseLayout 的跳过链接在 <Header> 之前、指向带 tabindex="-1" 的 #content；base.css 有样式。

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const __dirname = import.meta.dirname;
const SRC_ROOT = join(__dirname, '..');
const VENDOR_DIR = join(SRC_ROOT, 'vendor');
const TOKENS_CSS = join(__dirname, 'tokens.css');

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/** 去掉 @media (prefers-reduced-motion: reduce) { ... } 整块（按括号配对）——里面的 0.01ms 覆盖不在守卫范围 */
function stripReducedMotionBlocks(css: string): string {
  let out = '';
  let i = 0;
  const re = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/g;
  while (i < css.length) {
    re.lastIndex = i;
    const m = re.exec(css);
    if (!m) {
      out += css.slice(i);
      break;
    }
    out += css.slice(i, m.index);
    let depth = 0;
    let j = m.index + m[0].length - 1; // 指向 '{'
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') {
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

function parseBlock(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

/** 递归收集 src 下 .css / .astro 文件（排除 src/vendor） */
function collectStyleFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (full === VENDOR_DIR) continue;
    if (entry.isDirectory()) out.push(...collectStyleFiles(full));
    else if (entry.name.endsWith('.css') || entry.name.endsWith('.astro')) out.push(full);
  }
  return out;
}

/** 返回写死时长 / 圆角的违规说明（已去注释、去掉 reduced-motion 块） */
function bannedLiteralViolations(rawCss: string): string[] {
  const css = stripReducedMotionBlocks(stripComments(rawCss));
  const bad: string[] = [];
  // transition / transition-duration 里不得出现裸时长（ms / s）
  for (const m of css.matchAll(/(?:^|[;{\s])(transition(?:-duration)?)\s*:\s*([^;{}]+)/g)) {
    const value = m[2].trim();
    if (/\d+(?:\.\d+)?m?s\b/.test(value)) {
      bad.push(`写死时长（${m[1]}: ${value.replace(/\s+/g, ' ')}）——应走 var(--dur) / var(--dur-fast) / var(--dur-slow)`);
    }
  }
  // border-radius 值里不得出现裸 px（999px 也要用 --radius-pill）
  for (const m of css.matchAll(/border-radius\s*:\s*([^;{}]+)/g)) {
    const value = m[1].trim();
    if (/\d+px\b/.test(value)) {
      bad.push(`写死圆角（border-radius: ${value.replace(/\s+/g, ' ')}）——应走 var(--radius-xs/sm/md/--radius/card/pill)`);
    }
  }
  return bad;
}

describe('P3-5 时长 / 圆角令牌定义（设计师口径）', () => {
  const css = readFileSync(TOKENS_CSS, 'utf-8');
  const root = parseBlock((css.match(/:root\s*\{([^}]+)\}/) ?? [])[1] ?? '');

  it('tokens.css :root 定义全套时长/圆角令牌', () => {
    expect(root['--dur-fast'], '应定义 --dur-fast: 150ms').toBe('150ms');
    expect(root['--dur'], '--dur: 220ms 保留').toBe('220ms');
    expect(root['--dur-slow'], '应定义 --dur-slow: 320ms').toBe('320ms');
    expect(root['--radius-xs'], '应定义 --radius-xs: 4px').toBe('4px');
    expect(root['--radius-sm'], '应定义 --radius-sm: 8px').toBe('8px');
    expect(root['--radius-md'], '应定义 --radius-md: 10px').toBe('10px');
    expect(root['--radius'], '--radius: 12px 保留').toBe('12px');
    expect(root['--radius-card'], '--radius-card: 16px 保留').toBe('16px');
    expect(root['--radius-pill'], '应定义 --radius-pill: 999px').toBe('999px');
    expect(root['--ease'], '--ease 保留').toBeTruthy();
  });
});

describe('P3-5 transition / border-radius 不得写裸值（去注释、排除 reduced-motion 块）', () => {
  const files = collectStyleFiles(SRC_ROOT).filter((f) => f !== TOKENS_CSS);

  it('自检：旧写法样本（0.15s / border-radius 10px / 999px）判违规，令牌写法与 reduced-motion 0.01ms 通过', () => {
    const legacy =
      '.x { transition: color 0.15s ease; } .y { border-radius: 10px; } .z { border-radius: 999px; }';
    const hits = bannedLiteralViolations(legacy);
    expect(hits.some((h) => h.includes('0.15s'))).toBe(true);
    expect(hits.some((h) => h.includes('border-radius: 10px'))).toBe(true);
    expect(hits.some((h) => h.includes('border-radius: 999px'))).toBe(true);

    const fixed =
      '.x { transition: color var(--dur-fast) var(--ease); border-radius: var(--radius-sm); } .y { border-radius: var(--radius-pill); } .z { border-radius: 50%; } .w { border-radius: 0; }';
    expect(bannedLiteralViolations(fixed)).toEqual([]);

    // reduced-motion 块里的 0.01ms 覆盖不算违规；块外同样写法才算
    const reduced = '@media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }';
    expect(bannedLiteralViolations(reduced)).toEqual([]);
    expect(bannedLiteralViolations('.a { transition-duration: 0.01ms; }').length).toBeGreaterThan(0);
  });

  it('src/**/*.{css,astro}（排除 vendor 与 tokens.css）无写死时长/圆角', () => {
    expect(files.length, '应扫到样式文件').toBeGreaterThan(0);
    for (const file of files) {
      const hits = bannedLiteralViolations(readFileSync(file, 'utf-8'));
      expect(hits, `${relative(SRC_ROOT, file)} 有写死的时长/圆角：\n- ${hits.join('\n- ')}`).toEqual([]);
    }
  });

  it('新令牌都有真实引用（防死令牌）', () => {
    const all = files.map((f) => stripComments(readFileSync(f, 'utf-8'))).join('\n');
    for (const token of [
      'var(--dur-fast)',
      'var(--dur-slow)',
      'var(--radius-xs)',
      'var(--radius-sm)',
      'var(--radius-md)',
      'var(--radius-pill)',
    ]) {
      expect(all.includes(token), `${token} 应至少被引用一次`).toBe(true);
    }
  });
});

describe('P3-6 skip link 源扫描守卫', () => {
  const layout = readFileSync(join(SRC_ROOT, 'layouts', 'BaseLayout.astro'), 'utf-8');
  const base = readFileSync(join(__dirname, 'base.css'), 'utf-8');

  /** 检查 skip-link 源码契约：返回违规说明（空 = 合规） */
  function skipLinkViolations(src: string): string[] {
    const bad: string[] = [];
    const skipAt = src.search(/<a\b[^>]*class="skip-link"[^>]*>/);
    const headerAt = src.search(/<Header\b/);
    if (skipAt === -1) bad.push('缺少 <a class="skip-link"> 跳过链接');
    if (headerAt === -1) bad.push('缺少 <Header>');
    if (skipAt !== -1 && headerAt !== -1 && skipAt > headerAt) bad.push('skip-link 必须在 <Header> 之前');
    if (skipAt !== -1) {
      const tag = src.slice(skipAt, src.indexOf('>', skipAt) + 1);
      if (!/href="#content"/.test(tag)) bad.push('skip-link 的 href 应为 #content');
      if (!/>\s*跳到正文\s*</.test(src.slice(skipAt, src.indexOf('</a>', skipAt) + 4))) bad.push('skip-link 文案应为「跳到正文」');
    }
    // #content 目标要带 tabindex="-1"（激活后能收到焦点）
    const content = src.match(/<div\b[^>]*id="content"[^>]*>/);
    if (!content) bad.push('缺少正文锚点 id="content"');
    else if (!/tabindex="-1"/.test(content[0])) bad.push('#content 应带 tabindex="-1"');
    return bad;
  }

  it('自检：没有 skip-link / 放在 <Header> 之后 / #content 缺 tabindex 必须判违规', () => {
    expect(skipLinkViolations('<body><Header /><div id="content" tabindex="-1"></div></body>').length).toBeGreaterThan(0);
    expect(
      skipLinkViolations('<body><Header /><a class="skip-link" href="#content">跳到正文</a><div id="content" tabindex="-1"></div></body>')
        .length
    ).toBeGreaterThan(0);
    expect(
      skipLinkViolations('<body><a class="skip-link" href="#content">跳到正文</a><Header /><div id="content"></div></body>')
        .some((m) => m.includes('tabindex'))
    ).toBe(true);
    expect(
      skipLinkViolations('<body><a class="skip-link" href="#content">跳到正文</a><Header /><div id="content" tabindex="-1"></div></body>')
    ).toEqual([]);
  });

  it('BaseLayout.astro：skip-link 是 <body> 首个子元素、在 <Header> 前、href="#content"；#content 带 tabindex="-1"', () => {
    expect(skipLinkViolations(layout)).toEqual([]);
    const bodyAt = layout.indexOf('<body>');
    expect(bodyAt).toBeGreaterThan(-1);
    const afterBody = layout.slice(bodyAt + '<body>'.length).replace(/<!--[\s\S]*?-->/g, '').trimStart();
    expect(afterBody.startsWith('<a class="skip-link" href="#content">跳到正文</a>'), 'skip-link 应是 <body> 里第一个元素').toBe(true);
    // 确认 layout 中同时出现 skip-link 与为 -1 的 #content
    expect(layout).toMatch(/<div class="page" id="content" tabindex="-1">/);
  });

  /** 检查 base.css 的 skip-link 聚焦规则：返回违规说明（空 = 合规）。
     聚焦态必须自己声明胶囊圆角（(0,2,0) 压过全局 :focus-visible (0,1,0) 的 var(--radius-xs)），否则聚焦时变 4px。 */
  function skipFocusRuleViolations(css: string): string[] {
    const clean = stripComments(css);
    const rule = clean.match(/\.skip-link:focus(?:\s*,\s*\.skip-link:focus-visible)?\s*\{([^}]*)\}/);
    if (!rule) return ['缺少 .skip-link:focus 规则'];
    const bad: string[] = [];
    if (!/transform\s*:\s*translateY\(0\)/.test(rule[1])) bad.push('.skip-link:focus 应含 transform: translateY(0)');
    if (!/border-radius\s*:\s*var\(--radius-pill\)/.test(rule[1])) {
      bad.push('.skip-link:focus 应声明 border-radius: var(--radius-pill)（防被全局 :focus-visible 的 --radius-xs 覆盖）');
    }
    return bad;
  }

  it('自检：聚焦规则缺 pill 圆角 / 只有 .skip-link 基础规则时必须判违规', () => {
    expect(skipFocusRuleViolations('.skip-link:focus { transform: translateY(0); }').some((m) => m.includes('border-radius'))).toBe(true);
    expect(skipFocusRuleViolations('.skip-link { border-radius: var(--radius-pill); }').length).toBeGreaterThan(0);
    expect(skipFocusRuleViolations('.skip-link:focus, .skip-link:focus-visible { transform: translateY(0); border-radius: var(--radius-pill); }')).toEqual([]);
  });

  it('base.css：.skip-link 默认移出视口、:focus 时滑入为胶囊；z-index 130、--radius-pill；#content:focus 无整页轮廓', () => {
    const css = stripComments(base);
    const rule = css.match(/\.skip-link\s*\{([^}]*)\}/);
    expect(rule, 'base.css 应有 .skip-link 规则').toBeTruthy();
    expect(rule![1]).toMatch(/position\s*:\s*fixed/);
    expect(rule![1]).toMatch(/z-index\s*:\s*130/);
    expect(rule![1]).toMatch(/transform\s*:\s*translateY\(-200%\)/);
    expect(rule![1]).toMatch(/transition\s*:\s*transform\s+var\(--dur-fast\)\s+var\(--ease\)/);
    expect(rule![1]).toMatch(/border-radius\s*:\s*var\(--radius-pill\)/);
    const focus = css.match(/\.skip-link:focus(?:\s*,\s*\.skip-link:focus-visible)?\s*\{([^}]*)\}/);
    expect(focus, 'base.css 应有 .skip-link:focus 规则').toBeTruthy();
    expect(focus![1]).toMatch(/transform\s*:\s*translateY\(0\)/);
    expect(focus![1]).toMatch(/border-radius\s*:\s*var\(--radius-pill\)/);
    expect(skipFocusRuleViolations(base), 'skip-link 聚焦态必须保住胶囊圆角（P3-6）').toEqual([]);
    expect(css, '应有 #content:focus { outline: none; }').toMatch(/#content:focus\s*\{[^}]*outline\s*:\s*none/);
  });
});

// ===== ISSUE-006 I2：去掉 --pet-safe 240px 页脚安全区，页脚 padding 统一 32px 0 =====

function footerPaddingViolations(layoutCss: string, tokensCss: string): string[] {
  const bad: string[] = [];
  if (/--pet-safe/.test(stripComments(tokensCss))) bad.push('tokens.css 不应再声明 --pet-safe');
  const layout = stripComments(layoutCss);
  if (/--pet-safe/.test(layout)) bad.push('layout.css 不应再引用 --pet-safe');
  const footer = layout.match(/\.site-footer\s*\{([^}]*)\}/);
  if (!footer) {
    bad.push('layout.css 缺少 .site-footer 规则');
  } else {
    if (!/padding\s*:\s*32px\s+0\s*;/.test(footer[1])) bad.push('.site-footer 应为 padding: 32px 0');
  }
  // 任何 .site-footer 规则都不该再单独写底部 padding（如媒体查询里恢复 32px 的旧覆盖）
  if (/\.site-footer\s*\{[^}]*padding-bottom/.test(layout)) bad.push('.site-footer 不应再写 padding-bottom（旧底部安全区覆盖）');
  return bad;
}

describe('ISSUE-006 I2：页脚无 --pet-safe 安全区（源扫描 + 自检）', () => {
  const layoutCss = readFileSync(join(__dirname, 'layout.css'), 'utf-8');
  const tokensCss = readFileSync(TOKENS_CSS, 'utf-8');

  it('自检：旧写法（padding: 32px 0 var(--pet-safe) / 声明 --pet-safe / padding-bottom 覆盖）必须判违规', () => {
    const hits = footerPaddingViolations('.site-footer { padding: 32px 0 var(--pet-safe); }', ':root { --pet-safe: 240px; }');
    expect(hits.some((m) => m.includes('不应再声明 --pet-safe'))).toBe(true);
    expect(hits.some((m) => m.includes('不应再引用 --pet-safe'))).toBe(true);
    expect(hits.some((m) => m.includes('padding: 32px 0'))).toBe(true);

    expect(footerPaddingViolations('.site-footer { padding: 32px 0; } @media (max-width: 640px) { .site-footer { padding-bottom: 32px; } }', ':root { --x: 1px; }').some((m) => m.includes('padding-bottom'))).toBe(true);
    expect(footerPaddingViolations('.site-footer { padding: 32px 0; }', ':root { --x: 1px; }')).toEqual([]);
  });

  it('layout.css / tokens.css：无 --pet-safe，.site-footer 为 padding: 32px 0', () => {
    const hits = footerPaddingViolations(layoutCss, tokensCss);
    expect(hits, `I2 页脚守卫未通过：\n- ${hits.join('\n- ')}`).toEqual([]);
    expect(layoutCss).not.toContain('--pet-safe');
    expect(tokensCss).not.toContain('--pet-safe');
  });
});
