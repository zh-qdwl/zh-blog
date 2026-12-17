import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { composite, contrastRatio, parseColor, relativeLuminance, type Rgba } from '../lib/contrast';

const __dirname = import.meta.dirname;
const SRC_ROOT = join(__dirname, '..');
const TOKENS = join(__dirname, 'tokens.css');

/** 递归收集 dir 下所有 .css / .astro 文件的绝对路径 */
function collectStyleFiles(dir: string): string[] {
  const result: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) result.push(...collectStyleFiles(full));
    else if (entry.endsWith('.css') || entry.endsWith('.astro')) result.push(full);
  }
  return result;
}

/** 从一个 CSS 块里抽出所有 --var: value 声明 */
function parseBlock(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    out[m[1]] = m[2].trim();
  }
  return out;
}

/**
 * 读取 tokens.css，返回亮/暗两套已解析的令牌表。
 * 暗色块只覆盖部分令牌，未覆盖的沿用亮色——所以暗色表是亮色表的合并结果，
 * 不这样处理会漏掉 --brand / --brand-ink 这类只在亮色块声明的变量。
 */
function readThemes(): { light: Record<string, string>; dark: Record<string, string> } {
  const css = readFileSync(TOKENS, 'utf-8');

  const lightMatch = css.match(/:root\s*\{([^}]+)\}/);
  expect(lightMatch, 'tokens.css 应包含 :root 块').not.toBeNull();
  const light = parseBlock(lightMatch![1]);

  const darkMatch = css.match(/:root\[data-theme='dark'\]\s*\{([^}]+)\}/);
  expect(darkMatch, "tokens.css 应包含 :root[data-theme='dark'] 块").not.toBeNull();
  const dark = { ...light, ...parseBlock(darkMatch![1]) };

  return { light, dark };
}

const AA = 4.5;
/** 大字号（≥24px 常规 / ≥18.66px 粗体）的 WCAG AA 阈值，404 的巨型数字按这一档 */
const AA_LARGE = 3;

describe('配色对比度不变量', () => {
  const { light, dark } = readThemes();
  const themes: Array<[string, Record<string, string>]> = [
    ['亮色', light],
    ['暗色', dark],
  ];

  // 这些组合是「正文与链接文字对背景」的全部场景，红线是 4.5:1。
  const pairs: Array<[string, string]> = [
    ['--text', '--bg'],
    ['--text', '--card'],
    ['--text-soft', '--bg'],
    ['--text-soft', '--card'],
    ['--text-soft', '--bg-soft'],
    ['--link', '--bg'],
    ['--link', '--card'],
    ['--link', '--bg-soft'],
    ['--brand-ink', '--brand'],
    ['--brand-ink', '--brand-strong'],
    ['--brand-ink-soft', '--brand'],
    ['--brand-ink-soft', '--brand-strong'],
    ['--text', '--bg-soft'],
  ];

  for (const [themeName, tokens] of themes) {
    for (const [fg, bg] of pairs) {
      it(`${themeName}：${fg} 对 ${bg} 不低于 ${AA}:1`, () => {
        expect(tokens[fg], `${themeName}缺少 ${fg}`).toBeTruthy();
        expect(tokens[bg], `${themeName}缺少 ${bg}`).toBeTruthy();
        const ratio = contrastRatio(tokens[fg], tokens[bg]);
        expect(ratio, `${themeName} ${fg} on ${bg} = ${ratio}:1`).toBeGreaterThanOrEqual(AA);
      });
    }
  }

  it('磨砂卡片上的正文仍满足对比度（按合成后的等效底色计算）', () => {
    for (const [themeName, tokens] of themes) {
      const glass = tokens['--glass-bg'];
      expect(glass, `${themeName}缺少 --glass-bg`).toBeTruthy();
      // 磨砂层叠在页面底色之上，取合成后的不透明等效色
      const effective = composite(parseColor(glass), parseColor(tokens['--bg']));
      for (const fg of ['--text', '--text-soft', '--link']) {
        const ratio = contrastRatio(tokens[fg], effective);
        expect(ratio, `${themeName} ${fg} 在磨砂卡上 = ${ratio}:1`).toBeGreaterThanOrEqual(AA);
      }
    }
  });

  it('--brand-soft 叠在 --card 上的等效色仍满足对比度（.tag / 数字角标 / widget li a:hover / a[aria-current] 的真实场景）', () => {
    for (const [themeName, tokens] of themes) {
      const brandSoft = tokens['--brand-soft'];
      expect(brandSoft, `${themeName}缺少 --brand-soft`).toBeTruthy();
      const effective = composite(parseColor(brandSoft), parseColor(tokens['--card']));
      for (const fg of ['--link', '--text']) {
        const ratio = contrastRatio(tokens[fg], effective);
        expect(ratio, `${themeName} ${fg} 在 --brand-soft 合成底色上 = ${ratio}:1`).toBeGreaterThanOrEqual(AA);
      }
    }
  });
});

describe('整屏 Hero 的遮罩合同', () => {
  // 底图由 HERO_IMAGE 指定、随时可换，所以「当前这张图够暗/够亮」不能作为对比度依据。
  // 唯一在换图后仍然成立的保证是遮罩本身，这里就按各套配色的最坏底图断言。
  //
  // 两套的最坏方向相反，写反了测试会变成一张永远通过的空头支票：
  //   白字压深色遮罩 → 最坏是底图纯白（合成后最亮，与白字最接近）
  //   深字压浅色遮罩 → 最坏是底图纯黑（合成后最暗，与深字最接近）
  const css = readFileSync(TOKENS, 'utf-8');

  const tones: Array<[string, RegExp, string]> = [
    ['暗色底图（默认 :root）', /:root\s*\{([^}]+)\}/, '#ffffff'],
    ["浅色底图（:root[data-hero-tone='light']）", /:root\[data-hero-tone='light'\]\s*\{([^}]+)\}/, '#000000'],
  ];

  for (const [name, blockRe, worstImage] of tones) {
    it(`${name}：底图取最坏值 ${worstImage} 时文字仍不低于 ${AA}:1`, () => {
      const m = css.match(blockRe);
      expect(m, `tokens.css 应包含 ${name} 的令牌块`).not.toBeNull();
      const tokens = parseBlock(m![1]);

      const scrim = tokens['--hero-scrim'];
      expect(scrim, `${name} 缺少 --hero-scrim`).toBeTruthy();
      const worstCase = composite(parseColor(scrim), parseColor(worstImage));

      const fg = '--hero-ink';
      expect(tokens[fg], `${name} 缺少 ${fg}`).toBeTruthy();
      const ratio = contrastRatio(tokens[fg], worstCase);
      expect(
        ratio,
        `${name} ${fg} 压在「${worstImage} 底图 + 遮罩」上 = ${ratio}:1`
      ).toBeGreaterThanOrEqual(AA);
    });
  }

  // 中央遮罩去掉后，打字机文案直接压在底图上，改由每个字自带的一圈实色描边
  // （Hero.astro 里 8 条 0 模糊的 text-shadow）保证可读性。描边不透明，
  // 所以字形边缘的底色恒等于 --hero-halo，这条对比度是可以断言的——
  // 不像 opacity 或模糊光晕那样是浏览器合成出来、令牌系统看不见的颜色。
  for (const [name, blockRe] of [
    ['暗色底图（默认 :root）', /:root\s*\{([^}]+)\}/],
    ["浅色底图（:root[data-hero-tone='light']）", /:root\[data-hero-tone='light'\]\s*\{([^}]+)\}/],
  ] as Array<[string, RegExp]>) {
    it(`${name}：文案描边 --hero-halo 对 --hero-ink 不低于 ${AA}:1`, () => {
      const tokens = parseBlock(readFileSync(TOKENS, 'utf-8').match(blockRe)![1]);
      for (const role of ['--hero-ink', '--hero-halo']) {
        expect(tokens[role], `${name} 缺少 ${role}`).toBeTruthy();
      }
      const ratio = contrastRatio(tokens['--hero-ink'], tokens['--hero-halo']);
      expect(ratio, `${name} --hero-ink 对 --hero-halo = ${ratio}:1`).toBeGreaterThanOrEqual(AA);
    });
  }

  it('两套配色必须成对声明，缺一项就会在切换 HERO_TONE 时静默沿用另一套的值', () => {
    const roles = [
      '--hero-ink',
      '--hero-halo',
      '--hero-scrim',
      '--hero-veil',
      '--hero-veil-line',
      '--hero-veil-line-strong',
      '--hero-fallback',
    ];
    for (const [name, blockRe] of tones) {
      const tokens = parseBlock(css.match(blockRe)![1]);
      for (const role of roles) {
        expect(tokens[role], `${name} 缺少 ${role}`).toBeTruthy();
      }
    }
  });

  // ===== 暗色主题 × 浅色底图：压暗层（tint）与文案底托（ISSUE-002 · S2）=====
  // 设计师定稿口径：tint = rgba(11, 18, 32, 0.60) × multiply；底托 = --hero-halo 68% / blur 4px；
  // 两者都只在 data-theme='dark' × data-hero-tone='light' 下显示（亮色主题零可见变化）。
  const HERO_WRAP_ALPHA = 0.68; // 来源：Hero.astro .hero-type-wrap::before 的 color-mix(… 68%, transparent)，同值同步
  const DARK_THEME_RE = /:root\[data-theme='dark'\]\s*\{([^}]+)\}/;
  const LIGHT_TONE_RE = /:root\[data-hero-tone='light'\]\s*\{([^}]+)\}/;

  /** multiply 混合（带 alpha）：C = Cb*(1-a) + a*(Cb*Cs/255)，逐通道四舍五入 */
  function tintMultiply(base: Rgba, tint: Rgba): Rgba {
    const ch = (cb: number, cs: number) => Math.round(cb * (1 - tint.a) + tint.a * ((cb * cs) / 255));
    return { r: ch(base.r, tint.r), g: ch(base.g, tint.g), b: ch(base.b, tint.b), a: 1 };
  }

  it('① 暗色主题的 tint 令牌与压暗幅度：multiply × rgba(11,18,32,0.60)，纯白底图压暗后相对亮度 ≤ 0.35', () => {
    const darkMatch = css.match(DARK_THEME_RE);
    expect(darkMatch, "tokens.css 应包含 :root[data-theme='dark'] 块").not.toBeNull();
    const dark = parseBlock(darkMatch![1]);
    expect(dark['--hero-image-tint'], '暗色块应声明 --hero-image-tint').toBeTruthy();
    expect(dark['--hero-image-blend'], '暗色块应声明 --hero-image-blend').toBeTruthy();
    expect(dark['--hero-image-blend'].trim(), 'blend 应为 multiply（压暗类）').toBe('multiply');

    const tint = parseColor(dark['--hero-image-tint']);
    // tint 的 RGB 必须等于暗色 --bg（#0b1220 → rgb(11,18,32)），防止两处各自漂移
    const bg = parseColor(dark['--bg']);
    expect([tint.r, tint.g, tint.b], 'tint 的 RGB 应等于暗色 --bg').toEqual([bg.r, bg.g, bg.b]);
    // 设计师定稿 alpha = 0.60（可接受区间 0.56–0.64）
    expect(tint.a, 'tint alpha 应在设计师口径 0.56–0.64 区间').toBeGreaterThanOrEqual(0.56);
    expect(tint.a).toBeLessThanOrEqual(0.64);

    // 纯白（最坏亮图）× tint → rgb(109,113,121) / 相对亮度 0.164
    const blended = tintMultiply(parseColor('#ffffff'), tint);
    expect([blended.r, blended.g, blended.b], '纯白经 tint 后应为 rgb(109,113,121)').toEqual([109, 113, 121]);
    const lum = relativeLuminance(blended);
    expect(lum, `纯白底图压暗后相对亮度 ${lum.toFixed(3)} 应 ≤ 0.35`).toBeLessThanOrEqual(0.35);
    expect(lum, '默认 tint 实测 0.164').toBeCloseTo(0.164, 2);
    expect(contrastRatio(blended, bg), '压暗后的最亮底对暗色 --bg 应为 3.82:1').toBeCloseTo(3.82, 2);

    // 自检：α=0（没有 tint）时纯白亮度回到 1.0，必须被 0.35 阈值判不达标——证明断言不是空头支票
    const noTint = tintMultiply(parseColor('#ffffff'), { ...tint, a: 0 });
    expect(relativeLuminance(noTint), '自检：无 tint 时纯白相对亮度应为 1.0').toBeCloseTo(1, 2);
    expect(relativeLuminance(noTint), '自检：无 tint 时必须判不达标（> 0.35）').toBeGreaterThan(0.35);
  });

  it('② 暗色 × 浅底图：文案底托（--hero-halo 68%）叠在 tint 后的两种极端底图上仍 ≥ 4.5:1', () => {
    // 底托只在 data-theme='dark' × data-hero-tone='light' 显示 → 只对浅底图那套的深墨字断言。
    const dark = parseBlock(css.match(DARK_THEME_RE)![1]);
    const lightTone = parseBlock(css.match(LIGHT_TONE_RE)![1]);
    const tint = parseColor(dark['--hero-image-tint']);
    const halo = parseColor(lightTone['--hero-halo']);
    const ink = lightTone['--hero-ink'];

    // 两种极端原图经 tint：纯白 → rgb(109,113,121)；纯黑 → 仍黑
    const bases: Array<[string, Rgba, number]> = [
      ['纯白经 tint', tintMultiply(parseColor('#ffffff'), tint), 11.76],
      ['纯黑', parseColor('#000000'), 7.94],
    ];
    for (const [label, base, expected] of bases) {
      const wrap = composite({ ...halo, a: halo.a * HERO_WRAP_ALPHA }, base);
      const ratio = contrastRatio(ink, wrap);
      expect(ratio, `浅底图 --hero-ink 对「68% 底托 + ${label}」= ${ratio}:1`).toBeGreaterThanOrEqual(AA);
      expect(ratio, `${label} 的实测对比度应为 ${expected}`).toBeCloseTo(expected, 2);
    }
    // 底托合成结果核对：纯黑 → rgb(173,173,173)，纯白经 tint → rgb(208,210,212)
    const overBlack = composite({ ...halo, a: halo.a * HERO_WRAP_ALPHA }, parseColor('#000000'));
    expect([overBlack.r, overBlack.g, overBlack.b]).toEqual([173, 173, 173]);
    const overTintedWhite = composite({ ...halo, a: halo.a * HERO_WRAP_ALPHA }, bases[0][1]);
    expect([overTintedWhite.r, overTintedWhite.g, overTintedWhite.b]).toEqual([208, 210, 212]);

    // 自检：去掉底托（α=0）时最坏纯黑底只有 1.18:1，必须判不达标
    const bare = contrastRatio(ink, parseColor('#000000'));
    expect(bare, '自检：无底托时深墨字压纯黑底应为 1.18:1').toBeCloseTo(1.18, 2);
    expect(bare, '自检：无底托时必须判不达标（< 4.5:1）').toBeLessThan(AA);
  });

  it('③ 暗色主题的首帧兜底：--hero-fallback 色标亮度 < 0.1，且暗色块位于浅底图块之后（级联覆盖成立）', () => {
    const darkMatch = css.match(DARK_THEME_RE);
    const lightMatch = css.match(LIGHT_TONE_RE);
    expect(darkMatch && lightMatch, 'tokens.css 应同时包含暗色主题块与浅底图块').not.toBeNull();
    expect(darkMatch!.index!, "暗色块应在 :root[data-hero-tone='light'] 块之后").toBeGreaterThan(lightMatch!.index!);

    const dark = parseBlock(darkMatch![1]);
    const fallback = dark['--hero-fallback'];
    expect(fallback, '暗色块应声明 --hero-fallback').toBeTruthy();
    const stops = fallback.match(/#[0-9a-fA-F]{6}/g) ?? [];
    expect(stops.length, '--hero-fallback 应至少有两个 #rrggbb 色标').toBeGreaterThanOrEqual(2);
    for (const c of stops) {
      const lum = relativeLuminance(parseColor(c));
      expect(lum, `暗色 --hero-fallback 色标 ${c} 相对亮度 ${lum.toFixed(3)} 应 < 0.1`).toBeLessThan(0.1);
    }
    // 亮色主题的 fallback 仍是原浅色渐变（不被改掉）
    const lightFallback = parseBlock(lightMatch![1])['--hero-fallback'];
    expect(lightFallback, '浅底图块应声明 --hero-fallback').toBeTruthy();
    // 自检：原浅色兜底色标亮度 ≥ 0.1，必须被「< 0.1」判不达标——证明阈值真的能区分明暗兜底
    const lightStops = lightFallback.match(/#[0-9a-fA-F]{6}/g) ?? [];
    expect(lightStops.length).toBeGreaterThanOrEqual(2);
    for (const c of lightStops) {
      expect(relativeLuminance(parseColor(c)), `自检：浅色兜底色标 ${c} 应判过亮（≥ 0.1）`).toBeGreaterThanOrEqual(0.1);
    }
  });

  it("④ tint 与底托都只在 data-theme=dark × data-hero-tone=light 生效（源扫描 Hero.astro）", () => {
    const hero = readFileSync(join(SRC_ROOT, 'components', 'Hero.astro'), 'utf-8');

    // 模板层序：img → hero-tint（aria-hidden）→ hero-scrim
    const imgAt = hero.search(/<img\b[^>]*class="hero-img"/);
    const tintAt = hero.search(/<div\b[^>]*class="hero-tint"/);
    const scrimAt = hero.search(/<div\b[^>]*class="hero-scrim"/);
    expect(imgAt, '模板应有 .hero-img').toBeGreaterThanOrEqual(0);
    expect(tintAt, '模板应有 .hero-tint 节点').toBeGreaterThan(imgAt);
    expect(scrimAt, '模板应有 .hero-scrim 节点').toBeGreaterThan(tintAt);
    const tintTag = hero.slice(tintAt, hero.indexOf('>', tintAt) + 1);
    expect(tintTag, 'hero-tint 节点应带 aria-hidden="true"').toContain('aria-hidden="true"');

    const styleRaw = (hero.match(/<style>([\s\S]*?)<\/style>/) ?? [])[1] ?? '';
    expect(styleRaw, 'Hero.astro 应有 <style>').not.toBe('');
    // 注释不参与规则解析（否则紧挨规则的注释会被并进选择器文本）
    const style = styleRaw.replace(/\/\*[\s\S]*?\*\//g, '');

    // 不给 LCP 图加 filter
    const imgBody = (style.match(/\.hero-img\s*\{([^}]*)\}/) ?? [])[1] ?? '';
    expect(imgBody, '.hero-img 规则应有内容').not.toBe('');
    expect(imgBody, '.hero-img 不应加 filter（会碰 LCP 图解码渲染路径）').not.toMatch(/filter\s*:/);
    expect(style, '.hero-tint 规则应含 pointer-events: none').toMatch(/pointer-events\s*:\s*none/);

    // 规则表：selector → body
    const rules = [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map(([, sel, body]) => ({ sel: sel.trim(), body }))
      .filter((r) => !r.sel.startsWith('@'));
    const isDarkLight = (sel: string) => sel.includes("data-theme='dark'") && sel.includes("data-hero-tone='light'");
    const hasDisplay = (body: string) => /display\s*:/.test(body);

    // .hero-tint：基础 display:none，限定规则 display:block 并引用两枚 tint 令牌
    const tintBase = rules.find((r) => /^\.hero-tint$/.test(r.sel) && hasDisplay(r.body));
    expect(tintBase, '.hero-tint 应有带 display 的基础规则').toBeTruthy();
    expect(tintBase!.body, '.hero-tint 基础规则应为 display:none').toMatch(/display\s*:\s*none/);
    const tintShow = rules.filter((r) => r.sel.includes('.hero-tint') && r !== tintBase && hasDisplay(r.body));
    expect(tintShow.length, '.hero-tint 应有一条展开规则').toBeGreaterThan(0);
    for (const r of tintShow) {
      expect(isDarkLight(r.sel), `.hero-tint 的展开规则必须同时限定 dark 与 light-tone：${r.sel}`).toBe(true);
      expect(r.body, '.hero-tint 展开规则应为 display:block').toMatch(/display\s*:\s*block/);
    }
    expect(tintShow.some((r) => r.body.includes('var(--hero-image-tint)')), '展开规则应引用 var(--hero-image-tint)').toBe(true);
    expect(tintShow.some((r) => r.body.includes('var(--hero-image-blend)')), '展开规则应引用 var(--hero-image-blend)').toBe(true);

    // 底托 .hero-type-wrap::before：基础 display:none，只有 dark×light 限定规则显示
    const wrapDisplayRules = rules.filter((r) => /^\.hero-type-wrap::before$/.test(r.sel) && hasDisplay(r.body));
    expect(wrapDisplayRules.length, '底托应有带 display 的基础规则（及其限定展开规则）').toBeGreaterThan(0);
    const wrapBase = wrapDisplayRules.find((r) => /display\s*:\s*none/.test(r.body));
    expect(wrapBase, '底托基础规则应为 display:none').toBeTruthy();
    for (const r of wrapDisplayRules) {
      if (r === wrapBase) continue;
      expect(isDarkLight(r.sel), `底托的显示规则必须同时限定 dark 与 light-tone：${r.sel}`).toBe(true);
      expect(r.body, '底托限定规则应为 display:block').toMatch(/display\s*:\s*block/);
    }

    // 68% 与测试常量同值同步（来源 Hero.astro 的 color-mix）
    const mix = style.match(/color-mix\(in srgb,\s*var\(--hero-halo\)\s+(\d+)%,\s*transparent\)/);
    expect(mix, '底托 color-mix 应使用 --hero-halo 百分比').not.toBeNull();
    expect(Number(mix![1]) / 100, 'Hero.astro 底托百分比与 HERO_WRAP_ALPHA 必须同值').toBe(HERO_WRAP_ALPHA);

    // 自检：下面两种违规写法必须被同一套规则判违规（证明断言不是空头支票）
    const violationsOf = (sampleStyle: string): string[] => {
      const bad: string[] = [];
      const rs = [...sampleStyle.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }));
      const b = rs.find((r) => /^\.hero-tint$/.test(r.sel));
      if (!b || !/display\s*:\s*none/.test(b.body)) bad.push('hero-tint 基础规则没有 display:none');
      for (const r of rs) {
        if (r.sel.includes('.hero-tint') && r !== b && (!isDarkLight(r.sel) || !/display\s*:\s*block/.test(r.body))) {
          bad.push(`hero-tint 展开规则不合法：${r.sel}`);
        }
      }
      const w = rs.find((r) => /^\.hero-type-wrap::before$/.test(r.sel) && hasDisplay(r.body));
      if (!w || !/display\s*:\s*none/.test(w.body)) bad.push('底托基础规则没有 display:none');
      for (const r of rs) {
        if (/^\.hero-type-wrap::before$/.test(r.sel) && hasDisplay(r.body) && r !== w && (!isDarkLight(r.sel) || !/display\s*:\s*block/.test(r.body))) {
          bad.push(`底托显示规则不合法：${r.sel}`);
        }
      }
      return bad;
    };
    // 违规写法 1：只写 data-theme='dark'、漏掉 data-hero-tone='light'
    expect(
      violationsOf(`
        .hero-tint { display: none; }
        :global(:root[data-theme='dark']) .hero-tint { display: block; background: var(--hero-image-tint); mix-blend-mode: var(--hero-image-blend); }
      `),
      "自检：漏掉 data-hero-tone='light' 的写法应判违规"
    ).not.toEqual([]);
    // 违规写法 2：底托在亮色也显示（基础规则缺 display:none）
    expect(
      violationsOf(`
        .hero-type-wrap::before { content: ''; background: color-mix(in srgb, var(--hero-halo) 68%, transparent); }
        :global(:root[data-theme='dark'][data-hero-tone='light']) .hero-type-wrap::before { display: block; }
      `),
      '自检：底托在亮色也显示（基础规则缺 display:none）应判违规'
    ).not.toEqual([]);
  });
});

describe('配色角色契约', () => {
  const { light, dark } = readThemes();

  it('亮暗两套都必须声明 --brand / --brand-ink / --link 三个角色', () => {
    for (const [name, tokens] of [['亮色', light], ['暗色', dark]] as const) {
      for (const role of ['--brand', '--brand-ink', '--link']) {
        expect(tokens[role], `${name}缺少角色变量 ${role}`).toBeTruthy();
      }
    }
  });

  it('--brand 亮度过高，不得作为文字色使用（扫描 src 下所有 .css/.astro）', () => {
    // 允许 var(--brand-ink) / var(--brand-soft) / var(--brand-strong)；
    // 负向前瞻排除 border-color / background-color 等复合属性
    const invalid = /(?<![a-z-])color\s*:\s*var\(--brand\)/;
    const files = collectStyleFiles(SRC_ROOT);
    expect(files.length, '应能在 src 下找到样式文件').toBeGreaterThan(0);
    for (const file of files) {
      expect(
        readFileSync(file, 'utf-8'),
        `${relative(SRC_ROOT, file)} 中不应有 color: var(--brand)（对比度过低）`
      ).not.toMatch(invalid);
    }
  });

  /**
   * 算出「不能当文字色」的令牌集合：对 --card 的对比度在亮暗任一主题下低于 4.5:1 的，
   * 放到文字位置上就读不出来（--card 是评论区、卡片、正文区的实际底色）。
   * 刻意算而不是手写一张名单——手写的话，将来新增一个同样过亮的令牌会静默绕过约束。
   * 非颜色值（阴影、尺寸、字体栈）解析不了，跳过。
   */
  function unreadableAsText(): Set<string> {
    const out = new Set<string>();
    for (const tokens of [light, dark]) {
      for (const [name, value] of Object.entries(tokens)) {
        let ratio: number;
        try {
          ratio = contrastRatio(value, tokens['--card']);
        } catch {
          continue;
        }
        if (ratio < AA) out.add(name);
      }
    }
    return out;
  }

  it('不得把「不能当文字」的令牌灌进任何以 -color 结尾的自定义属性（三方 widget 换肤的坑）', () => {
    // 为什么要单独加这一条：上面那条只管 bare `color:`，它的负向前瞻 (?<![a-z-]) 会把
    // `--waline-active-color: var(--brand)` 整个放过——属性名里 color 前面就是个 `-`。
    // 而 waline.css 里 --waline-theme-color / --waline-active-color / --waline-badge-color
    // 全是**前景色**角色（分别驱动 13 / 5 / 2 处 color:），灌进 --brand 就是 2.14:1 的正文，
    // 而且不报错、页面照样渲染，只是读不出来。所以按「属性名以 -color 结尾」再筛一遍。
    const unreadable = unreadableAsText();
    // 守卫自检：万一 tokens.css 的解析坏了，集合会变空，整条约束就成了空头支票
    expect(unreadable.has('--brand'), '自检：--brand（亮色 2.14:1）应被判为不能当文字').toBe(true);
    expect(unreadable.has('--brand-strong'), '自检：--brand-strong（亮色 2.77:1）应被判为不能当文字').toBe(true);
    expect(unreadable.has('--link'), '自检：--link 是本站的文字/链接色，不该被判进来').toBe(false);

    // 例外：属性名自己说明了是背景/边框/阴影角色（bg / background / border / shadow），
    // 亮色令牌本来就该往那里放。--waline-bq-color 也在例外里：名字看不出角色，
    // 但对着 v3 的 waline.css 核过——它只驱动 [data-waline] blockquote 的
    // border-inline-start，是边框色。除此之外一律按前景色对待：
    // 三方变量表里分不清角色时，宁可误报也不要漏掉一处 2.14:1 的正文。
    const nonTextRole = /(^|-)(bg|background|border|shadow)(-|$)|^--waline-bq-color$/;
    const files = collectStyleFiles(SRC_ROOT);
    expect(files.length, '应能在 src 下找到样式文件').toBeGreaterThan(0);
    for (const file of files) {
      const css = readFileSync(file, 'utf-8');
      for (const m of css.matchAll(/(--[\w-]*-color)\s*:\s*var\((--[\w-]+)\)/g)) {
        const [, prop, token] = m;
        if (nonTextRole.test(prop)) continue;
        const ratios = [light, dark]
          .map((t) => (t[token] ? contrastRatio(t[token], t['--card']) : NaN))
          .join(' / ');
        expect(
          unreadable.has(token),
          `${relative(SRC_ROOT, file)} 把 ${token} 灌进了 ${prop}：` +
            `以 -color 结尾的自定义属性按前景色对待，而 ${token} 对 --card 只有 ${ratios}（亮/暗），` +
            `低于 ${AA}:1。文字色请用 --link（链接）或 --text / --text-soft（正文）。`
        ).toBe(false);
      }
    }
  });

  it('不得把 --waline-code-bg-color 映射到任何与 waline.css 硬编码前景 #bbb 凑不够对比度的令牌', () => {
    // 上面那条「-color 结尾」的守卫为什么拦不住这一个案例：--waline-code-bg-color 名字里
    // 带 "bg"，命中 nonTextRole 的例外，被判定成「背景角色，映射什么都行」——这个判断本身
    // 没错，它确实是背景角色。但错在：这个「背景令牌」在 waline.css 里有一个变量系统看不见、
    // 换不掉的硬编码搭档 —— `.wl-content pre code { color: #bbb }`（权重 (0,1,2)，
    // 我们写在 :root/#waline-mount 上的变量表够不到）。
    // 判断它安不安全，不能像别的前景变量那样去量「对 --card 的对比度」——它压根不是给
    // --card 配对的，量出来的数字文不对题。只能直接拿 waline.css 里那个硬编码前景去量。
    //
    // 这也是为什么删掉这条映射（FINDING 2）之后必须单独补一条守卫：不这样做的话，
    // 未来有人为了让代码块跟站点配色统一，把 --waline-code-bg-color 映射回 --code-bg，
    // 会在上面那条「-color 结尾」的守卫和「--brand 亮度过高」那条守卫下都全绿通过——
    // 两条都不检查这个变量与硬编码 #bbb 的搭配，实际效果却是把代码块的文字变不可见。
    const WALINE_HARDCODED_CODE_FG = '#bbbbbb';

    // 自检：不靠下面 for 循环里「扫到 0 条就什么都不断言」来证明守卫有效——
    // 必须独立复现 re-review 量出的 1.80:1 且判定为不达标，否则说明这条断言的计算链路
    // 本身就是坏的，整条约束会在「comments.css 里没人这么写」的当下静默通过，
    // 却在真被写回去的那天照样放行。
    const selfCheckLight = contrastRatio(WALINE_HARDCODED_CODE_FG, light['--code-bg']);
    expect(selfCheckLight, `自检：#bbb 对亮色 --code-bg 应为 1.8:1 左右，实测 ${selfCheckLight}`).toBeCloseTo(
      1.8,
      1
    );
    expect(selfCheckLight, '自检：这个组合本该判定为不达标（<4.5:1）').toBeLessThan(AA);
    const selfCheckWaline = contrastRatio(WALINE_HARDCODED_CODE_FG, '#282c34');
    expect(
      selfCheckWaline,
      `自检：#bbb 对 Waline 自带默认底色 #282c34 应为 7.29:1 左右，实测 ${selfCheckWaline}`
    ).toBeGreaterThanOrEqual(AA);

    const files = collectStyleFiles(SRC_ROOT);
    for (const file of files) {
      const css = readFileSync(file, 'utf-8');
      for (const m of css.matchAll(/--waline-code-bg-color\s*:\s*var\(\s*(--[\w-]+)\s*\)/g)) {
        const [, token] = m;
        for (const [themeName, tokens] of [
          ['亮色', light],
          ['暗色', dark],
        ] as const) {
          const value = tokens[token];
          expect(value, `${themeName}缺少 ${token}`).toBeTruthy();
          const ratio = contrastRatio(WALINE_HARDCODED_CODE_FG, value);
          expect(
            ratio,
            `${relative(SRC_ROOT, file)} 把 --waline-code-bg-color 映射到了 ${token}：` +
              `waline.css 给 .wl-content pre code 硬编码了 color:#bbb（权重 (0,1,2)，本文件的变量表` +
              `覆盖不到这一条），${themeName}下 #bbb 对 ${token}（${value}）只有 ${ratio}:1，` +
              `低于 ${AA}:1，代码块里的文字会读不出来。Waline 自己的默认底色 #282c34 就是照 #bbb ` +
              `配的（7.29:1），那才是能读的那一对——不要覆盖 --waline-code-bg-color，让 Waline 自带的` +
              `深色代码框留着。`
          ).toBeGreaterThanOrEqual(AA);
        }
      }
    }
  });
});

describe('自定义属性引用不能指向不存在的令牌', () => {
  // FINDING B：`--waline-theme-color: var(--lnk)` 这种打字错误——把 --link 少打一个字母——
  // 浏览器不会报错，只会让这条声明**静默失效**：Waline 拿不到这个变量的值，退回它自己内置的
  // 默认前景色。那正是 FINDING 1 修复之前的低对比度状态，重新量过：--waline-theme-color 的
  // 默认值 #27ae60 对亮色 --card 只有 2.87:1，--waline-active-color 默认值 #2ecc71 只有
  // 2.10:1，--waline-badge-color 默认值 #3498db 只有 3.15:1，全部不达标。
  // 现有测试只检查「选对了的值读不读得出来」，从没检查过「引用的令牌到底存不存在」。
  const files = collectStyleFiles(SRC_ROOT);

  /**
   * 把整份文件当纯文本扫一遍「看起来像自定义属性声明」的名字：要求以分号收尾，
   * 排除说明性文字里恰好出现 `--xxx:` 但没有分号收尾的假阳性（中文注释几乎不会
   * 写出这种带分号的片段，实测扫全部 src 下 .css/.astro 也没有一处误命中）。
   *
   * 不局限于 tokens.css 的 :root 块，这样才能同时认出三类「已经有地方定义」的情况：
   *   1. tokens.css 的三个 :root 块——全局设计令牌；
   *   2. comments.css 里 `:root, #waline-mount` 那一整张 Waline 变量表——这些自定义属性
   *      是本文件的**局部定义**，从来就不在 tokens.css 里，但同样不算「未定义」；
   *   3. PostCard.astro 用内联 style 写的 `` `--i:${index};` ``——纯文本正则不关心它是不是
   *      写在 <style> 标签里，一样能抓到。
   */
  function collectDefinedCustomProps(fileList: string[]): Set<string> {
    const out = new Set<string>();
    for (const file of fileList) {
      const css = readFileSync(file, 'utf-8');
      for (const m of css.matchAll(/(--[\w-]+)\s*:\s*[^;]+;/g)) out.add(m[1]);
    }
    // 运行时由脚本写入的自定义属性（例如 src/scripts/card-glow.js 的
    // el.style.setProperty('--mx', …)）：源码里不是 `--x: value;` 形式，
    // 但确实是已定义、会被 CSS 消费的令牌，同样算「有定义」。
    for (const file of collectScriptFiles(SRC_ROOT)) {
      const js = readFileSync(file, 'utf-8');
      for (const m of js.matchAll(/setProperty\(\s*['"](--[\w-]+)['"]/g)) out.add(m[1]);
    }
    return out;
  }

  /** 递归收集 src 下可能给元素写内联自定义属性的脚本文件 */
  function collectScriptFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) out.push(...collectScriptFiles(full));
      else if (/\.(?:js|ts|mjs)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) out.push(full);
    }
    return out;
  }

  const defined = collectDefinedCustomProps(files);

  // 已知的合法例外：Shiki 在构建期给每一段高亮代码内联写
  // style="--shiki-dark:...;--shiki-dark-bg:...;..."（base.css 的 .astro-code 那几条规则消费
  // 它们），这些自定义属性由 Shiki 逐 span 生成在构建产物里，src 下永远找不到「定义」——
  // 这是「确实在别处定义、只是不在本仓库源码里」的合法情形，不是拼写错误。
  // 逐个核对过 base.css 里的消费方（color / background-color / font-style / font-weight /
  // text-decoration 五条）之后才列进白名单，不是图省事筛掉报错。
  const externallyDefined = new Set([
    '--shiki-dark',
    '--shiki-dark-bg',
    '--shiki-dark-font-style',
    '--shiki-dark-font-weight',
    '--shiki-dark-text-decoration',
  ]);

  it('自检：应扫到已知存在的令牌、扫不到瞎编的令牌，否则下面的断言是空头支票', () => {
    for (const known of ['--link', '--card', '--brand', '--waline-theme-color', '--waline-white', '--i', '--mx', '--my']) {
      expect(defined.has(known), `自检：应识别出已定义的 ${known}`).toBe(true);
    }
    expect(
      defined.has('--this-token-does-not-exist'),
      '自检：编造的令牌名不该被判定为已定义'
    ).toBe(false);
  });

  it('每个 var(--x) 引用的自定义属性都能在 src 下找到定义（本站令牌或第三方局部定义均可；带 fallback 的同样要求存在）', () => {
    for (const file of files) {
      const css = readFileSync(file, 'utf-8');
      for (const token of undefinedVarRefs(css)) {
        expect(
          defined.has(token),
          `${relative(SRC_ROOT, file)} 引用了 var(${token})，但这个自定义属性在 src 下找不到任何定义，` +
            `多半是拼写错误。CSS 对此不会报错，只会让消费它的声明静默失效、退回各自的默认值——` +
            `Waline 的三个前景变量一旦这样退回默认值，就是 FINDING 1 修复之前的低对比度状态。` +
            `（写 fallback 也一样：fallback 只保证不静默失效，拼错的令牌名照样会用错回退值）`
        ).toBe(true);
      }
    }
  });

  /**
   * 扫一段样式文本，返回其中「未定义的令牌引用」（var( 后的第一个参数）。
   * 带 fallback 的 var(--x, …) 同样要求 --x 已定义：fallback 只能兜住「变量没值」，
   * 兜不住拼错的令牌名——未定义就是未定义，回退值往往不是本来想要的观感。
   */
  function undefinedVarRefs(css: string): string[] {
    const missing: string[] = [];
    for (const m of css.matchAll(/var\(\s*(--[\w-]+)/g)) {
      const token = m[1];
      if (externallyDefined.has(token)) continue;
      if (!defined.has(token)) missing.push(token);
    }
    return missing;
  }

  it('自检：带 fallback 的 var() 引用指向不存在的令牌时必须判失败', () => {
    expect(undefinedVarRefs('.friend-card a { background: var(--no-such-token, red); }')).toEqual([
      '--no-such-token',
    ]);
    // fallback 里再套一个未定义令牌也要抓到（嵌套 var() 不能漏）
    expect(undefinedVarRefs('.x { background: var(--no-such-token, var(--also-missing)); }')).toEqual([
      '--no-such-token',
      '--also-missing',
    ]);
    // 已定义的令牌带不带 fallback 都不该被误报；externallyDefined（--shiki-*）同样放行
    expect(undefinedVarRefs('.x { background: var(--card); box-shadow: var(--shadow, none); }')).toEqual([]);
    expect(undefinedVarRefs('.x { color: var(--shiki-dark, #000); }')).toEqual([]);
  });
});

describe('background-clip: text 的大号渐变字对比度（404 巨型数字）', () => {
  // 为什么单独一条：上面「--brand 不得当 color:」那条只扫 `color: var(--brand)`，
  // 而 background-clip: text 的写法把渐变颜色放进 background / background-image，
  // 文字本身是 color: transparent——--brand（亮 2.14:1）就这样漏过守卫。
  // 口径：扫出含 background-clip: text（含 -webkit- 前缀）的规则块，取块内
  // background / background-image 里所有 var(--x) 令牌，对亮/暗两套的 --bg 逐个断言 ≥ AA_LARGE。
  const { light, dark } = readThemes();

  /** 找出样式文本里所有含 background-clip: text 的规则块（同一块被 -webkit- 与标准写法各命中一次，按 { 去重） */
  function findClipTextBlocks(css: string): Array<{ selector: string; body: string }> {
    const blocks: Array<{ selector: string; body: string }> = [];
    const seen = new Set<number>();
    for (const m of css.matchAll(/background-clip\s*:\s*text/gi)) {
      const idx = m.index!;
      const open = css.lastIndexOf('{', idx);
      if (open === -1 || seen.has(open)) continue;
      seen.add(open);
      const close = css.indexOf('}', idx);
      if (close === -1) continue;
      const prevBrace = Math.max(css.lastIndexOf('{', open - 1), css.lastIndexOf('}', open - 1));
      const selector = css
        .slice(prevBrace + 1, open)
        .trim()
        .split('\n')
        .pop()!
        .trim();
      blocks.push({ selector, body: css.slice(open + 1, close) });
    }
    return blocks;
  }

  /** 取规则块里 background / background-image 声明中所有 var(--x) 的令牌名 */
  function clipTextTokens(body: string): string[] {
    const tokens: string[] = [];
    for (const decl of body.matchAll(/background(?:-image)?\s*:\s*([^;]+)/gi)) {
      for (const v of decl[1].matchAll(/var\(\s*(--[\w-]+)/g)) tokens.push(v[1]);
    }
    return tokens;
  }

  it(`src 下所有 background-clip: text 规则：渐变里的每个令牌对 --bg 亮暗都 ≥ ${AA_LARGE}:1`, () => {
    const files = collectStyleFiles(SRC_ROOT);
    expect(files.length, '应能在 src 下找到样式文件').toBeGreaterThan(0);
    let checkedBlocks = 0;
    for (const file of files) {
      const css = readFileSync(file, 'utf-8');
      for (const { selector, body } of findClipTextBlocks(css)) {
        checkedBlocks++;
        const tokens = clipTextTokens(body);
        expect(
          tokens.length,
          `${relative(SRC_ROOT, file)} ${selector} 的 background-clip: text 里没找到 var(--x) 颜色令牌，守卫无从校验`
        ).toBeGreaterThan(0);
        for (const [themeName, table] of [
          ['亮色', light],
          ['暗色', dark],
        ] as const) {
          for (const token of tokens) {
            expect(table[token], `${themeName}缺少 ${token}`).toBeTruthy();
            const ratio = contrastRatio(table[token], table['--bg']);
            expect(
              ratio,
              `${relative(SRC_ROOT, file)} ${selector} 用了 ${token}：${themeName}对 --bg 只有 ${ratio.toFixed(2)}:1，` +
                `低于大字号 ${AA_LARGE}:1。background-clip: text 的渐变颜色同样是文字前景色，请用 --link / --text 等文字角色令牌。`
            ).toBeGreaterThanOrEqual(AA_LARGE);
          }
        }
      }
    }
    expect(checkedBlocks, '自检：应至少扫到一处 background-clip: text（当前是 404.astro 的 .code）').toBeGreaterThan(0);
  });

  it('自检：修前的 404 写法（--brand → --brand-strong）被判不达标，--link / --text 通过', () => {
    const legacy = `.code {
      background: linear-gradient(135deg, var(--brand), var(--brand-strong));
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }`;
    const legacyBlocks = findClipTextBlocks(legacy);
    expect(legacyBlocks, '同一块被 -webkit- 与标准写法各命中一次，应按 { 去重成 1 块').toHaveLength(1);
    const legacyTokens = clipTextTokens(legacyBlocks[0].body);
    expect(legacyTokens).toEqual(['--brand', '--brand-strong']);
    expect(legacyTokens.length, '两个前缀写法不应让令牌重复计入').toBe(2);
    for (const token of legacyTokens) {
      const ratio = contrastRatio(light[token], light['--bg']);
      expect(ratio, `自检：亮色 ${token} 对 --bg = ${ratio}:1 应低于大字号阈值 ${AA_LARGE}`).toBeLessThan(
        AA_LARGE
      );
    }

    const fixed = `.code {
      background: linear-gradient(135deg, var(--link), var(--text));
      -webkit-background-clip: text;
      background-clip: text;
    }`;
    const fixedTokens = clipTextTokens(findClipTextBlocks(fixed)[0].body);
    expect(fixedTokens).toEqual(['--link', '--text']);
    for (const [themeName, table] of [
      ['亮色', light],
      ['暗色', dark],
    ] as const) {
      for (const token of fixedTokens) {
        const ratio = contrastRatio(table[token], table['--bg']);
        expect(
          ratio,
          `自检：${themeName} ${token} 对 --bg = ${ratio}:1 应 ≥ ${AA_LARGE}`
        ).toBeGreaterThanOrEqual(AA_LARGE);
      }
    }
  });
});

describe('浮起表面（桌宠面板）令牌合同 · ISSUE-003', () => {
  const css = readFileSync(TOKENS, 'utf-8');
  const lightRoot = parseBlock((css.match(/:root\s*\{([^}]+)\}/) ?? [])[1] ?? '');
  const darkRoot = parseBlock((css.match(/:root\[data-theme='dark'\]\s*\{([^}]+)\}/) ?? [])[1] ?? '');
  const { light, dark } = readThemes();

  it('① 亮暗两块成对声明 --surface-raised / --border-raised；亮色两枚必须等于 --card / --border（亮色像素不变）；--pet-safe 240px', () => {
    for (const [name, block] of [
      ['亮色 :root', lightRoot],
      ['暗色 :root[data-theme=dark]', darkRoot],
    ] as const) {
      expect(block['--surface-raised'], `${name} 应声明 --surface-raised`).toBeTruthy();
      expect(block['--border-raised'], `${name} 应声明 --border-raised`).toBeTruthy();
    }
    expect(lightRoot['--surface-raised'].trim(), '亮色 --surface-raised 应等于 --card').toBe(lightRoot['--card'].trim());
    expect(lightRoot['--border-raised'].trim(), '亮色 --border-raised 应等于 --border').toBe(lightRoot['--border'].trim());
    expect(lightRoot['--pet-safe']?.trim(), '亮色 :root 应声明 --pet-safe: 240px').toBe('240px');
    // 自检：--card 与 --border 本身不同，上面的「等于」比较不是恒真
    expect(lightRoot['--card'].trim() === lightRoot['--border'].trim(), '自检：--card ≠ --border，比较不是恒真').toBe(false);
  });

  it('② 暗色 --border-raised 对 --surface-raised ≥ 1.8 且对 --card ≥ 2.0；自检：旧 --border 对 --card = 1.21 判不达标', () => {
    const r1 = contrastRatio(dark['--border-raised'], dark['--surface-raised']);
    const r2 = contrastRatio(dark['--border-raised'], dark['--card']);
    expect(r1, `暗色 --border-raised 对 --surface-raised = ${r1}:1 应 ≥ 1.8`).toBeGreaterThanOrEqual(1.8);
    expect(r2, `暗色 --border-raised 对 --card = ${r2}:1 应 ≥ 2.0`).toBeGreaterThanOrEqual(2.0);
    expect(r1).toBeCloseTo(1.92, 2);
    expect(r2).toBeCloseTo(2.29, 2);
    // 自检：旧 --border (#1f2a3d) 对暗色 --card 只有 1.21，必须被同阈值判不达标——否则新令牌没有存在意义
    const old = contrastRatio(dark['--border'], dark['--card']);
    expect(old, '自检：旧 --border 对 --card 应为 1.21').toBeCloseTo(1.21, 2);
    expect(old, '自检：旧 --border 必须判不达标（< 1.8）').toBeLessThan(1.8);
  });

  it('③ 亮暗两套 --text-soft 与 --link 对 --surface-raised ≥ 4.5', () => {
    for (const [name, table] of [
      ['亮色', light],
      ['暗色', dark],
    ] as const) {
      for (const fg of ['--text-soft', '--link']) {
        const ratio = contrastRatio(table[fg], table['--surface-raised']);
        expect(ratio, `${name} ${fg} 对 --surface-raised = ${ratio}:1 应 ≥ ${AA}`).toBeGreaterThanOrEqual(AA);
      }
    }
    // 设计师口径数值：暗 5.56 / 6.81，亮 5.45 / 5.93
    expect(contrastRatio(dark['--text-soft'], dark['--surface-raised'])).toBeCloseTo(5.56, 2);
    expect(contrastRatio(dark['--link'], dark['--surface-raised'])).toBeCloseTo(6.81, 2);
    expect(contrastRatio(light['--text-soft'], light['--surface-raised'])).toBeCloseTo(5.45, 2);
    expect(contrastRatio(light['--link'], light['--surface-raised'])).toBeCloseTo(5.93, 2);
  });

  it('④ 选中底 --brand-soft 叠在 --surface-raised 上，--text 与 --link 均 ≥ 4.5（亮暗）', () => {
    for (const [name, table] of [
      ['亮色', light],
      ['暗色', dark],
    ] as const) {
      const effective = composite(parseColor(table['--brand-soft']), parseColor(table['--surface-raised']));
      for (const fg of ['--text', '--link']) {
        const ratio = contrastRatio(table[fg], effective);
        expect(ratio, `${name} ${fg} 在 --brand-soft 合成后的浮起面 = ${ratio}:1 应 ≥ ${AA}`).toBeGreaterThanOrEqual(AA);
      }
    }
    // 暗色合成结果 rgb(30,62,91)：--text 8.99 / --link 5.17
    const darkEff = composite(parseColor(dark['--brand-soft']), parseColor(dark['--surface-raised']));
    expect([darkEff.r, darkEff.g, darkEff.b], '暗色 --brand-soft 叠 --surface-raised 应合成 rgb(30,62,91)').toEqual([30, 62, 91]);
    expect(contrastRatio(dark['--text'], darkEff)).toBeCloseTo(8.99, 2);
    expect(contrastRatio(dark['--link'], darkEff)).toBeCloseTo(5.17, 2);
    // 自检：同一选中底叠在旧卡片面 --card 上合成色不同 → 证明算的是 --surface-raised 而不是写死的值
    const onCard = composite(parseColor(dark['--brand-soft']), parseColor(dark['--card']));
    expect([onCard.r, onCard.g, onCard.b]).not.toEqual([darkEff.r, darkEff.g, darkEff.b]);
  });
});
