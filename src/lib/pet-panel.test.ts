// 守卫：桌宠面板展开状态机（ISSUE-003 · P1-a / P2-2）。
//
// 为什么不能再用 CSS `:focus-within` 当展开条件：鼠标点完面板按钮后焦点会残留
// （不是键盘可见焦点），`:focus-within` 仍成立 → 鼠标移出面板也不收起，面板一直盖正文。
// 现在由 JS 输入模态 + 计时状态机写 `#pet-widget[data-panel='open'|'closed']`：
//   - 指针 hover：进入延迟 PET_OPEN_DELAY_MS 展开、离开延迟 PET_CLOSE_DELAY_MS 收起；
//   - 键盘可见焦点：focusin 立即展开 / focusout 立即收起（不套延迟）；
//   - 鼠标点击留下的焦点不算键盘聚焦，不钉住面板；
//   - 叫回桌宠只有键盘激活（click detail === 0）才把焦点交给面板首项。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  PET_OPEN_DELAY_MS,
  PET_CLOSE_DELAY_MS,
  isKeyboardActivation,
} from './pet-panel';

const WIDGET_PATH = join(import.meta.dirname, '..', 'components', 'ModelWidget.astro');

/** 自检可用的合法延迟范围（设计师口径：展开延迟 100–150ms、收起 160ms） */
function isPlausibleOpenDelay(ms: number): boolean {
  return ms >= 100 && ms <= 150;
}
function isPlausibleCloseDelay(ms: number): boolean {
  return ms === 160;
}

function extractBlocks(src: string, tag: 'style' | 'script'): string[] {
  const out: string[] = [];
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  for (const m of src.matchAll(re)) out.push(m[1]);
  return out;
}

/** 模板区 = 去掉所有 <style> / <script> 块后剩下的标记 */
function templateOf(src: string): string {
  return src
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

/** 对一个 .astro 源文件跑状态机守卫，返回违规说明列表（空 = 合规） */
function checkWidgetSource(src: string): string[] {
  const v: string[] = [];
  const styles = extractBlocks(src, 'style');
  const scripts = extractBlocks(src, 'script');
  const style = styles.join('\n').replace(/\/\*[\s\S]*?\*\//g, ''); // 注释不参与规则检查
  const script = scripts.join('\n');
  const template = templateOf(src);

  // ① 展开条件只能看 data-panel；不许再出现 :focus-within / 旧 .pet-widget:is(:hover ...) 写法
  if (/:focus-within/.test(style)) {
    v.push('style 里仍有 :focus-within（鼠标点击残留的焦点会把面板钉在展开态）');
  }
  if (/\.pet-widget:is\(:hover/.test(style) || /\.pet-widget:hover\s+\.pet-panel/.test(style)) {
    v.push('style 里仍用 .pet-widget:hover 直接展开面板（应改由 data-panel 状态机控制）');
  }
  // ② 展开规则：.pet-widget[data-panel='open'] .pet-panel 同时给 opacity:1 + pointer-events:auto
  const openRule = /\.pet-widget\[data-panel='open'\]\s+\.pet-panel\s*\{([^}]*)\}/.exec(style);
  if (!openRule) {
    v.push("style 缺少展开规则 .pet-widget[data-panel='open'] .pet-panel");
  } else {
    if (!/opacity\s*:\s*1\b/.test(openRule[1])) v.push("data-panel='open' 规则缺 opacity: 1");
    if (!/pointer-events\s*:\s*auto\b/.test(openRule[1])) v.push("data-panel='open' 规则缺 pointer-events: auto");
  }
  // ③ 模板初始状态 data-panel="closed"
  if (!/data-panel="closed"/.test(template)) {
    v.push('模板 #pet-widget 缺少初始 data-panel="closed"');
  }
  // ④ 脚本状态机要素：两枚延迟常量、四个指针/焦点事件、输入模态、键盘激活判断
  if (!/PET_OPEN_DELAY_MS/.test(script)) v.push('脚本没用 PET_OPEN_DELAY_MS（缺指针进入延迟展开）');
  if (!/PET_CLOSE_DELAY_MS/.test(script)) v.push('脚本没用 PET_CLOSE_DELAY_MS（缺指针离开延迟收起）');
  for (const ev of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
    if (!new RegExp(`['"]${ev}['"]`).test(script)) v.push(`脚本缺 ${ev} 监听`);
  }
  if (!/modality/.test(script)) v.push('脚本缺 modality（不区分鼠标/键盘输入模态）');
  if (!/\.dataset\.panel\s*=/.test(script)) v.push('脚本没有写 #pet-widget 的 data-panel');
  if (!/isKeyboardActivation\s*\(/.test(script)) {
    v.push('脚本没用 isKeyboardActivation（叫回桌宠的焦点转移没按键盘激活判断）');
  }
  // ⑤ 叫回桌宠：只有键盘激活才 focus 面板首项，鼠标激活不许抢焦点
  const restoreIdx = script.search(/getElementById\(['"]pet-restore['"]\)\??\.addEventListener\(\s*['"]click['"]/);
  if (restoreIdx === -1) {
    v.push('脚本缺 #pet-restore click 监听');
  } else {
    const tail = script.slice(restoreIdx, restoreIdx + 420);
    if (!/isKeyboardActivation\s*\(/.test(tail)) {
      v.push('#pet-restore click 没按 isKeyboardActivation 区分键盘 / 鼠标激活');
    }
    if (/\.focus\(\)/.test(tail) && !/if\s*\(\s*byKeyboard\s*\)/.test(tail)) {
      v.push('#pet-restore 无条件 focus 面板按钮（鼠标激活也会抢焦点）');
    }
  }
  return v;
}

const VALID_SAMPLE = `
<div id="pet-widget" data-panel="closed"></div>
<style>
  .pet-widget[data-panel='open'] .pet-panel { opacity: 1; pointer-events: auto; }
</style>
<script>
  import { PET_OPEN_DELAY_MS, PET_CLOSE_DELAY_MS, isKeyboardActivation } from '../lib/pet-panel';
  let modality = 'pointer';
  dock.addEventListener('pointerenter', () => { setTimeout(() => {}, PET_OPEN_DELAY_MS); });
  dock.addEventListener('pointerleave', () => { setTimeout(() => {}, PET_CLOSE_DELAY_MS); });
  dock.addEventListener('focusin', () => { if (modality === 'keyboard') {} });
  dock.addEventListener('focusout', () => {});
  w.dataset.panel = 'closed';
  document.getElementById('pet-restore')?.addEventListener('click', (e) => {
    const byKeyboard = isKeyboardActivation(e.detail);
    setMode('2d');
    if (byKeyboard) document.getElementById('pet-live2d')?.focus();
  });
</script>
`;

describe('pet-panel 状态机常量与键盘激活判断', () => {
  it('展开延迟 120ms 落在 100–150ms，收起延迟 160ms；自检：0ms / 500ms 伪值必须判不达标', () => {
    expect(isPlausibleOpenDelay(PET_OPEN_DELAY_MS), `PET_OPEN_DELAY_MS=${PET_OPEN_DELAY_MS} 应在 100–150ms`).toBe(true);
    expect(isPlausibleCloseDelay(PET_CLOSE_DELAY_MS), `PET_CLOSE_DELAY_MS=${PET_CLOSE_DELAY_MS} 应为 160`).toBe(true);
    expect(PET_OPEN_DELAY_MS).toBe(120);
    expect(PET_CLOSE_DELAY_MS).toBe(160);
    // 自检：把「立刻展开 / 完全不延迟」的 0ms 与过长 500ms 喂进同一判据必须不达标
    expect(isPlausibleOpenDelay(0), '自检：0ms（无延迟）应判不达标').toBe(false);
    expect(isPlausibleOpenDelay(500), '自检：500ms（过长）应判不达标').toBe(false);
    expect(isPlausibleCloseDelay(0), '自检：收起 0ms 应判不达标').toBe(false);
  });

  it('isKeyboardActivation：detail === 0 才算键盘激活（Enter/Space），指针点击 > 0 不算', () => {
    expect(isKeyboardActivation(0), '键盘 Enter/Space 的 click detail=0').toBe(true);
    expect(isKeyboardActivation(1), '鼠标左键 click detail=1 不是键盘激活').toBe(false);
    expect(isKeyboardActivation(2), '双击 detail=2 也不是键盘激活').toBe(false);
    // 自检：恒 true 的伪实现（detail 一律当键盘）过不了「detail=1 必须 false」
    const fakeAlwaysKeyboard = (_detail: number) => true;
    expect(fakeAlwaysKeyboard(1), '自检：恒 true 伪实现在 detail=1 上必须给出 true').toBe(true);
    expect(isKeyboardActivation(1), '真实实现必须判 false').toBe(false);
  });
});

describe('ModelWidget 面板状态机守卫（源扫描）', () => {
  it('自检：合规样例无违规；旧写法（:focus-within / 无延迟 / 无条件 focus）必须判违规', () => {
    expect(checkWidgetSource(VALID_SAMPLE), '自检：合规样例不该误报').toEqual([]);

    const legacyFocusWithin = VALID_SAMPLE.replace(
      ".pet-widget[data-panel='open'] .pet-panel { opacity: 1; pointer-events: auto; }",
      ".pet-widget:is(:hover, :focus-within) .pet-panel { opacity: 1; pointer-events: auto; }"
    );
    const hits1 = checkWidgetSource(legacyFocusWithin);
    expect(hits1.length, '自检：旧 :focus-within 写法必须判违规').toBeGreaterThan(0);
    expect(hits1.some((m) => m.includes(':focus-within'))).toBe(true);

    const noDelay = VALID_SAMPLE
      .replaceAll('PET_OPEN_DELAY_MS', '0')
      .replaceAll('PET_CLOSE_DELAY_MS', '0');
    const hits2 = checkWidgetSource(noDelay);
    expect(hits2.some((m) => m.includes('PET_OPEN_DELAY_MS'))).toBe(true);
    expect(hits2.some((m) => m.includes('PET_CLOSE_DELAY_MS'))).toBe(true);

    const oldRestore = VALID_SAMPLE.replace(
      "    const byKeyboard = isKeyboardActivation(e.detail);\n    setMode('2d');\n    if (byKeyboard) document.getElementById('pet-live2d')?.focus();",
      "    setMode('2d');\n    document.getElementById('pet-live2d')?.focus();"
    );
    expect(oldRestore).not.toBe(VALID_SAMPLE);
    const hits3 = checkWidgetSource(oldRestore);
    expect(hits3.length, '自检：叫回桌宠无条件 focus 必须判违规').toBeGreaterThan(0);
  });

  it('src/components/ModelWidget.astro 通过状态机守卫（无 :focus-within / 用 data-panel / 有延迟与模态）', () => {
    const src = readFileSync(WIDGET_PATH, 'utf-8');
    const violations = checkWidgetSource(src);
    expect(violations, `ModelWidget.astro 未通过面板状态机守卫：\n- ${violations.join('\n- ')}`).toEqual([]);
    // 正向确认守卫真正看到了脚本里的状态机要素（防空扫）
    expect(src).toContain('PET_OPEN_DELAY_MS');
    expect(src).toContain('PET_CLOSE_DELAY_MS');
    expect(src).toContain('isKeyboardActivation');
  });
});

// ===== ISSUE-006 I2：页脚临近时桌宠让位（IntersectionObserver + .is-yielding + inert）=====

/** 返回桌宠让位实现的违规说明（空 = 合规）；可喂合成片段自检 */
function petYieldViolations(script: string, style: string): string[] {
  const bad: string[] = [];
  const cleanStyle = style.replace(/\/\*[\s\S]*?\*\//g, '');

  if (!/IntersectionObserver/.test(script)) bad.push('脚本缺少 IntersectionObserver（观察 .site-footer）');
  if (!/rootMargin\s*:\s*['"]0px 0px 240px 0px['"]/.test(script)) bad.push("rootMargin 应为 '0px 0px 240px 0px'");
  if (!/threshold\s*:\s*0\b/.test(script)) bad.push('threshold 应为 0');
  if (!/['"`]\.site-footer['"`]/.test(script)) bad.push('应观察 .site-footer');
  if (!/is-yielding/.test(script)) bad.push('脚本缺少 is-yielding 切换');
  if (!/setAttribute\(\s*['"]inert['"]/.test(script)) bad.push('脚本缺少 inert 设置（让桌宠不可聚焦/不可点）');
  if (!/removeAttribute\(\s*['"]inert['"]/.test(script)) bad.push('脚本缺少 inert 移除（离开页脚恢复）');
  if (!/\.blur\(\)/.test(script)) bad.push('让位前应先 blur 桌宠内焦点');

  const yieldRule = cleanStyle.match(/\.pet-widget\.is-yielding\s*\{([^}]*)\}/);
  if (!yieldRule) {
    bad.push('样式缺少 .pet-widget.is-yielding 规则');
  } else {
    if (!/opacity\s*:\s*0\s*;/.test(yieldRule[1])) bad.push('.pet-widget.is-yielding 应 opacity: 0');
    if (!/translate\s*:\s*0\s+10px\s*;/.test(yieldRule[1])) bad.push('.pet-widget.is-yielding 应 translate: 0 10px');
    if (!/pointer-events\s*:\s*none\s*;/.test(yieldRule[1])) bad.push('.pet-widget.is-yielding 应 pointer-events: none');
  }
  if (!/\.pet-widget\.is-yielding\s*>\s*\*\s*\{[^}]*pointer-events\s*:\s*none/.test(cleanStyle)) {
    bad.push('样式缺少 .pet-widget.is-yielding > * { pointer-events: none }（子节点兜底）');
  }
  const rootRule = cleanStyle.match(/\.pet-widget\s*\{([^}]*)\}/);
  if (!rootRule || !/transition\s*:[^;]*opacity[^;]*translate/.test(rootRule[1])) {
    bad.push('.pet-widget 应声明 opacity/translate 过渡');
  }
  const reduced = cleanStyle.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([^}]*)\}/);
  if (!reduced || !/\.pet-widget\b/.test(reduced[1]) || !/transition\s*:\s*none/.test(reduced[1])) {
    bad.push('reduced-motion 块应包含 .pet-widget { transition: none }');
  }
  return bad;
}

describe('ISSUE-006 I2 桌宠页脚让位守卫（源扫描 + 自检）', () => {
  const VALID_YIELD_SCRIPT = `
    const footer = document.querySelector('.site-footer');
    const io = new IntersectionObserver((entries) => {
      const pet = widget();
      if (hit) { if (document.activeElement) (document.activeElement as HTMLElement).blur(); pet.classList.add('is-yielding'); pet.setAttribute('inert', ''); }
      else { pet.classList.remove('is-yielding'); pet.removeAttribute('inert'); }
    }, { rootMargin: '0px 0px 240px 0px', threshold: 0 });
  `;
  const VALID_YIELD_STYLE = `
    .pet-widget { transition: opacity var(--dur) var(--ease), translate var(--dur) var(--ease); }
    .pet-widget.is-yielding { opacity: 0; translate: 0 10px; pointer-events: none; }
    .pet-widget.is-yielding > * { pointer-events: none !important; }
    @media (prefers-reduced-motion: reduce) { .pet-widget { transition: none; } }
  `;

  it('自检：合规样例无违规；旧片段（无 observer / 无 inert / 无 is-yielding 规则 / 无 reduced-motion）必判违规', () => {
    expect(petYieldViolations(VALID_YIELD_SCRIPT, VALID_YIELD_STYLE)).toEqual([]);

    const noObserver = petYieldViolations(VALID_YIELD_SCRIPT.replaceAll('IntersectionObserver', 'ResizeObserver'), VALID_YIELD_STYLE);
    expect(noObserver.some((m) => m.includes('IntersectionObserver'))).toBe(true);

    const noInert = petYieldViolations(VALID_YIELD_SCRIPT.replaceAll("setAttribute('inert', '')", ''), VALID_YIELD_STYLE);
    expect(noInert.some((m) => m.includes('inert'))).toBe(true);

    const noYieldRule = petYieldViolations(VALID_YIELD_SCRIPT, VALID_YIELD_STYLE.replace(/\.pet-widget\.is-yielding\s*\{[^}]*\}/, ''));
    expect(noYieldRule.some((m) => m.includes('.pet-widget.is-yielding 规则'))).toBe(true);

    const noReduced = petYieldViolations(VALID_YIELD_SCRIPT, VALID_YIELD_STYLE.replace(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\}/, ''));
    expect(noReduced.some((m) => m.includes('reduced-motion'))).toBe(true);
  });

  it('src/components/ModelWidget.astro 实现让位（IO 240px 缓冲 + inert/blur + is-yielding 样式）', () => {
    const src = readFileSync(WIDGET_PATH, 'utf-8');
    const script = extractBlocks(src, 'script').join('\n');
    const style = extractBlocks(src, 'style').join('\n');
    const violations = petYieldViolations(script, style);
    expect(violations, `ModelWidget.astro 未通过页脚让位守卫：\n- ${violations.join('\n- ')}`).toEqual([]);
    expect(script).toContain('is-yielding');
    expect(style).toContain('.pet-widget.is-yielding');
  });
});
