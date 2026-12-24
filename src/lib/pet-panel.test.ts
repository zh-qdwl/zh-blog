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
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  PET_OPEN_DELAY_MS,
  PET_CLOSE_DELAY_MS,
  isKeyboardActivation,
} from './pet-panel';

const WIDGET_PATH = join(import.meta.dirname, '..', 'components', 'ModelWidget.astro');
const PET_DIR = join(import.meta.dirname, '..', 'scripts', 'pet');
const PET_FILES = readdirSync(PET_DIR).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));

/** 桌宠的全部源码：组件，加上 src/scripts/pet/ 里的脚本（当成组件里的一段 <script> 接在后面） */
function readWidgetSource(): string {
  const scripts = PET_FILES.map((f) => readFileSync(join(PET_DIR, f), 'utf-8')).join('\n');
  return `${readFileSync(WIDGET_PATH, 'utf-8')}\n<script>\n${scripts}\n</script>\n`;
}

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

  it('防空扫：组件引用了 src/scripts/pet/widget，三个脚本文件都读到了', () => {
    expect(readFileSync(WIDGET_PATH, 'utf-8')).toContain("import '../scripts/pet/widget'");
    expect(PET_FILES).toEqual(expect.arrayContaining(['kuro.ts', 'panel.ts', 'widget.ts']));
  });

  it('桌宠的组件和脚本通过状态机守卫（无 :focus-within / 用 data-panel / 有延迟与模态）', () => {
    const src = readWidgetSource();
    const violations = checkWidgetSource(src);
    expect(violations, `ModelWidget.astro 或 src/scripts/pet/ 未通过面板状态机守卫：\n- ${violations.join('\n- ')}`).toEqual([]);
    // 正向确认守卫真正看到了脚本里的状态机要素（防空扫）
    expect(src).toContain('PET_OPEN_DELAY_MS');
    expect(src).toContain('PET_CLOSE_DELAY_MS');
    expect(src).toContain('isKeyboardActivation');
  });
});

// ===== ISSUE-009 I1：桌宠始终显示，不许再有「页脚临近时让位」=====
//
// ISSUE-006 曾让桌宠在页脚进入视口底 240px 时淡出并加 inert，结果滚到底就看不见，
// 页面短的时候一打开就不出现。负责人定了「始终显示」，让位整段删掉。
// 这组守卫防止它以后被加回来。

/** 去掉注释，只留真正生效的代码（注释里提到历史不算残留） */
function stripWidgetComments(src: string): string {
  return src
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
}

/** 返回让位残留的说明（空 = 没有残留）；可喂合成片段自检 */
function petYieldLeftovers(src: string): string[] {
  const code = stripWidgetComments(src);
  const bad: string[] = [];
  if (/is-yielding/.test(code)) bad.push('不应再有 is-yielding（让位用的类名）');
  if (/\binert\b/.test(code)) bad.push('不应再给桌宠加 inert（滚到底也要能点、能聚焦）');
  if (/\.site-footer/.test(code)) bad.push('桌宠不应再盯着 .site-footer');
  return bad;
}

describe('ISSUE-009 I1 桌宠始终显示守卫（源扫描 + 自检）', () => {
  const OLD_YIELD_SCRIPT = `
    const footer = document.querySelector('.site-footer');
    const io = new IntersectionObserver((entries) => {
      const pet = widget();
      if (hit) { pet.classList.add('is-yielding'); pet.setAttribute('inert', ''); }
      else { pet.classList.remove('is-yielding'); pet.removeAttribute('inert'); }
    }, { rootMargin: '0px 0px 240px 0px', threshold: 0 });
  `;
  const OLD_YIELD_STYLE = `
    .pet-widget.is-yielding { opacity: 0; translate: 0 10px; pointer-events: none; }
    .pet-widget.is-yielding > * { pointer-events: none !important; }
  `;

  it('自检：旧的让位脚本和样式必判违规；只在注释里提到不算；干净的代码无违规', () => {
    const script = petYieldLeftovers(OLD_YIELD_SCRIPT);
    expect(script.some((m) => m.includes('is-yielding'))).toBe(true);
    expect(script.some((m) => m.includes('inert'))).toBe(true);
    expect(script.some((m) => m.includes('.site-footer'))).toBe(true);
    expect(petYieldLeftovers(OLD_YIELD_STYLE).some((m) => m.includes('is-yielding'))).toBe(true);

    expect(petYieldLeftovers("pet.setAttribute('inert', '');")).toHaveLength(1);
    expect(petYieldLeftovers("io.observe(document.querySelector('.site-footer'));")).toHaveLength(1);

    const onlyComments = `
      // ISSUE-006 曾在 .site-footer 临近时加 is-yielding 和 inert
      /* .pet-widget.is-yielding 已删除 */
      <!-- inert -->
      .pet-widget { position: fixed; }
    `;
    expect(petYieldLeftovers(onlyComments)).toEqual([]);
  });

  it('桌宠的组件和脚本里没有让位的残留', () => {
    const src = readWidgetSource();
    const leftovers = petYieldLeftovers(src);
    expect(leftovers, `ModelWidget.astro 或 src/scripts/pet/ 又出现了让位代码：\n- ${leftovers.join('\n- ')}`).toEqual([]);
    // 防空扫：确实读到了桌宠组件
    expect(src).toContain('id="pet-widget"');
  });
});
