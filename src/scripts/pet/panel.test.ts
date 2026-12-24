// 桌宠面板的展开和收起（ISSUE-014 · SPEC-7 V10）：用假的计时器和事件，只看 data-panel 怎么变。
// 样式和模板的守卫在 src/lib/pet-panel.test.ts。

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PET_CLOSE_DELAY_MS, PET_OPEN_DELAY_MS } from '../../lib/pet-panel';
import { initPetPanel } from './panel';

/** 够用就行的假元素：能收事件，有 dataset，知道哪些东西在自己里面 */
class FakeDock extends EventTarget {
  dataset: Record<string, string> = { panel: 'closed' };
  inside = new Set<unknown>();
  contains(node: unknown) {
    return this.inside.has(node);
  }
}

function boot() {
  const doc = new EventTarget();
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', { setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms), clearTimeout: (id: number) => clearTimeout(id) });
  const dock = new FakeDock();
  const panel = initPetPanel(dock as unknown as HTMLElement);
  const focusEvent = (type: string, relatedTarget: unknown) => Object.assign(new Event(type), { relatedTarget });
  return {
    panel,
    state: () => dock.dataset.panel,
    enter: () => dock.dispatchEvent(new Event('pointerenter')),
    leave: () => dock.dispatchEvent(new Event('pointerleave')),
    /** 键盘把焦点移进来 */
    tabIn() {
      doc.dispatchEvent(new Event('keydown'));
      dock.dispatchEvent(focusEvent('focusin', null));
    },
    /** 鼠标按下按钮，按钮得到焦点 */
    clickIn() {
      doc.dispatchEvent(new Event('pointerdown'));
      dock.dispatchEvent(focusEvent('focusin', null));
    },
    /** 焦点离开；还在面板里面移动时 to 传 'inside' */
    blur(to: 'inside' | 'outside') {
      const next = {};
      if (to === 'inside') dock.inside.add(next);
      dock.dispatchEvent(focusEvent('focusout', to === 'inside' ? next : null));
    },
  };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('桌宠面板的展开和收起', () => {
  it('鼠标移入 120ms 后展开，移出 160ms 后收起', () => {
    const p = boot();
    p.enter();
    vi.advanceTimersByTime(PET_OPEN_DELAY_MS - 1);
    expect(p.state()).toBe('closed');
    vi.advanceTimersByTime(1);
    expect(p.state()).toBe('open');
    p.leave();
    vi.advanceTimersByTime(PET_CLOSE_DELAY_MS - 1);
    expect(p.state()).toBe('open');
    vi.advanceTimersByTime(1);
    expect(p.state()).toBe('closed');
  });

  it('120ms 内移走就不展开；160ms 内移回来就不收起', () => {
    const p = boot();
    p.enter();
    vi.advanceTimersByTime(PET_OPEN_DELAY_MS - 1);
    p.leave();
    vi.advanceTimersByTime(5000);
    expect(p.state()).toBe('closed');

    p.enter();
    vi.advanceTimersByTime(PET_OPEN_DELAY_MS);
    p.leave();
    vi.advanceTimersByTime(PET_CLOSE_DELAY_MS - 1);
    p.enter();
    vi.advanceTimersByTime(5000);
    expect(p.state()).toBe('open');
  });

  it('键盘焦点进入立即展开，离开立即收起，不等计时', () => {
    const p = boot();
    p.tabIn();
    expect(p.state()).toBe('open');
    p.blur('outside');
    expect(p.state()).toBe('closed');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('焦点在面板内移动时不收起', () => {
    const p = boot();
    p.tabIn();
    p.blur('inside');
    expect(p.state()).toBe('open');
  });

  it('鼠标点过留下的焦点，不会让面板一直开着', () => {
    const p = boot();
    p.enter();
    vi.advanceTimersByTime(PET_OPEN_DELAY_MS);
    p.clickIn();
    p.leave();
    vi.advanceTimersByTime(PET_CLOSE_DELAY_MS);
    expect(p.state()).toBe('closed');
  });

  it('键盘展开后按下鼠标：不再靠焦点保持展开', () => {
    const p = boot();
    p.tabIn();
    p.clickIn();
    expect(p.state()).toBe('closed');
  });

  it('reset() 后是收起状态，也没有残留的计时', () => {
    const hovering = boot();
    hovering.enter();
    vi.advanceTimersByTime(PET_OPEN_DELAY_MS);
    hovering.leave(); // 收起的计时还在走
    hovering.panel.reset();
    expect(hovering.state()).toBe('closed');
    expect(vi.getTimerCount()).toBe(0);

    const opening = boot();
    opening.enter(); // 展开的计时还在走
    opening.panel.reset();
    vi.advanceTimersByTime(5000);
    expect(opening.state()).toBe('closed');

    const focused = boot();
    focused.tabIn();
    focused.panel.reset();
    expect(focused.state()).toBe('closed');
  });
});
