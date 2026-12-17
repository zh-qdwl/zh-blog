// ISSUE-004 T1 守卫：comments.css 的 Twikoo 段 posture + 令牌化 + 回归断言。
//
// Twikoo 的样式表（连同内嵌 element-ui）是运行时注入 <head> 的，排在本站样式表之后：
// 同权重时后来者胜，所以 Twikoo 段**每条声明都必须带 !important**；每条选择器都要钉在
// .twikoo 之下（类名对不上时规则哑火，而不是漏到页面别处）。
// 同时 Twikoo 段不该出现裸色值（#hex / rgb()）——颜色一律走 tokens.css 的令牌（HC-1）。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const COMMENTS_CSS = join(import.meta.dirname, 'comments.css');

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/** 取 comments.css 的 `/* ===== Twikoo` 段到文件尾 */
function twikooSection(css: string): string {
  const i = css.indexOf('/* ===== Twikoo');
  return i === -1 ? '' : css.slice(i);
}

type Rule = { selectors: string[]; decls: string[] };

function parseRules(cssNoComments: string): Rule[] {
  const out: Rule[] = [];
  for (const m of cssNoComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    out.push({
      selectors: m[1]
        .split(',')
        .map((s) => s.trim().replace(/\s+/g, ' '))
        .filter(Boolean),
      decls: m[2]
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean),
    });
  }
  return out;
}

/** Twikoo posture + 裸色值守卫：返回违规说明列表（空 = 合规） */
function twikooViolations(rawTwikoo: string): string[] {
  const css = stripComments(rawTwikoo);
  const bad: string[] = [];
  for (const r of parseRules(css)) {
    for (const sel of r.selectors) {
      if (!sel.startsWith('.twikoo')) bad.push(`选择器未锚定在 .twikoo 下：${sel}`);
    }
    for (const d of r.decls) {
      if (!/!important\s*$/.test(d)) bad.push(`声明缺 !important：${d}`);
    }
  }
  if (/#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/.test(css)) {
    bad.push('Twikoo 段出现裸色值（#hex / rgb()）');
  }
  return bad;
}

function ruleBySelector(rules: Rule[], selector: string): Rule | undefined {
  return rules.find((r) => r.selectors.includes(selector));
}
function hasDecl(rule: Rule | undefined, decl: string): boolean {
  return !!rule && rule.decls.some((d) => d === decl || d.startsWith(decl + ' ') || d.startsWith(decl));
}

describe('Twikoo 段 posture 守卫（每条声明 !important、选择器锚定 .twikoo）', () => {
  it('自检：旧写法（漏 !important / 未锚定 / 裸 #999999）必须判违规，合规样本通过', () => {
    expect(twikooViolations('.twikoo .x { color: var(--text); }')).toEqual([
      expect.stringContaining('!important'),
    ]);
    const unanchored = twikooViolations('.elsewhere .x { color: var(--text) !important; }');
    expect(unanchored.length).toBeGreaterThan(0);
    expect(unanchored.some((m) => m.includes('未锚定'))).toBe(true);
    const legacyColor = twikooViolations('.twikoo .tk-footer { color: #999999 !important; }');
    expect(legacyColor.some((m) => m.includes('裸色值'))).toBe(true);
    expect(twikooViolations('.twikoo .tk-footer { color: var(--text-soft) !important; }')).toEqual([]);
  });

  it('comments.css 的 Twikoo 段全段合规（带 !important、锚定 .twikoo、无裸色值）', () => {
    const css = readFileSync(COMMENTS_CSS, 'utf-8');
    const section = twikooSection(css);
    expect(section.length, 'comments.css 应包含 /* ===== Twikoo 段').toBeGreaterThan(0);
    const violations = twikooViolations(section);
    expect(violations, `Twikoo 段 posture 违规：\n- ${violations.join('\n- ')}`).toEqual([]);
    // 去注释后不得再出现旧 Twikoo 自带色值
    const stripped = stripComments(section);
    expect(stripped).not.toMatch(/#999|#F5F7FA|#DCDFE6/i);
  });
});

describe('Twikoo 段新规则（ISSUE-004 T1）', () => {
  const css = stripComments(twikooSection(readFileSync(COMMENTS_CSS, 'utf-8')));
  const rules = parseRules(css);

  it('前置标签与输入框：左右两端拼成整颗 --radius 圆角（令牌底/边/字）', () => {
    const prepend = ruleBySelector(rules, '.twikoo .el-input-group__prepend');
    expect(prepend, '应有 .twikoo .el-input-group__prepend 规则').toBeTruthy();
    expect(hasDecl(prepend, 'background: var(--bg-soft) !important'), '标签底走 --bg-soft').toBe(true);
    expect(hasDecl(prepend, 'border-color: var(--border) !important'), '标签边走 --border').toBe(true);
    expect(hasDecl(prepend, 'color: var(--text-soft) !important'), '标签字走 --text-soft').toBe(true);
    expect(
      hasDecl(prepend, 'border-radius: var(--radius) 0 0 var(--radius) !important'),
      '标签左端要用 --radius'
    ).toBe(true);

    const adjacent = ruleBySelector(rules, '.twikoo .el-input-group__prepend + .el-input__inner');
    expect(adjacent, '应有相邻输入框的右圆角规则').toBeTruthy();
    expect(
      hasDecl(adjacent, 'border-radius: 0 var(--radius) var(--radius) 0 !important'),
      '相邻输入框只保留右端 --radius'
    ).toBe(true);
  });

  it('预览按钮与发送按钮统一 999px 胶囊（ISSUE-005 起走 var(--radius-pill)）+ 令牌；发送/禁用态规则保留', () => {
    const preview = ruleBySelector(rules, '.twikoo .tk-preview');
    expect(preview, '应有 .twikoo .tk-preview 规则').toBeTruthy();
    expect(hasDecl(preview, 'border-radius: var(--radius-pill) !important')).toBe(true);
    expect(hasDecl(preview, 'background: var(--bg-soft) !important')).toBe(true);
    expect(hasDecl(preview, 'border-color: var(--border) !important')).toBe(true);
    expect(hasDecl(preview, 'color: var(--text) !important')).toBe(true);
    const hover = ruleBySelector(rules, '.twikoo .tk-preview:hover');
    expect(hover, '应有 .tk-preview:hover 规则').toBeTruthy();
    expect(hasDecl(hover, 'border-color: var(--brand) !important')).toBe(true);

    // 不动 .tk-send 及禁用态
    const send = ruleBySelector(rules, '.twikoo .tk-send');
    expect(send, '原有 .tk-send 规则应保留').toBeTruthy();
    expect(hasDecl(send, 'border-radius: var(--radius-pill) !important')).toBe(true);
    const disabled = ruleBySelector(rules, '.twikoo .tk-send.is-disabled');
    expect(disabled, '原有 .tk-send.is-disabled 规则应保留').toBeTruthy();
  });

  it('页脚文字走 --text-soft（替换 Twikoo 自带 #999999）', () => {
    const footer = ruleBySelector(rules, '.twikoo .tk-footer');
    expect(footer, '应有 .twikoo .tk-footer 规则').toBeTruthy();
    expect(hasDecl(footer, 'color: var(--text-soft) !important')).toBe(true);
  });
});
