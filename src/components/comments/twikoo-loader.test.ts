// ISSUE-013 E2：评论脚本取不到时要有提示，能重试，而且评论只初始化一次。
//
// 加载逻辑在 CommentsTwikoo.astro 的 is:inline 脚本里，这里取出来放进假的页面里跑，只看行为。

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const CDN = 'https://cdn.example.com/twikoo.min.js';
const HINT = '提示的第一句';
const SRC = readFileSync(join(import.meta.dirname, 'CommentsTwikoo.astro'), 'utf-8');

type FakeScript = { src: string; onload?: () => void; onerror?: () => void };
class FakeEl {
  hidden = false;
  textContent = '';
  focused = 0;
  clicks: (() => void)[] = [];
  constructor(private children: Record<string, FakeEl> = {}) {}
  addEventListener(type: string, fn: () => void) {
    if (type === 'click') this.clicks.push(fn);
  }
  querySelector(sel: string): FakeEl | null {
    return this.children[sel] ?? null;
  }
  focus() {
    this.focused++;
  }
  click() {
    this.clicks.forEach((fn) => fn());
  }
}

/** 搭一个假页面并执行脚本。dots=false 模拟留言页：没有点阵 */
function boot({ dots = true } = {}) {
  const m = SRC.match(/<script is:inline define:vars=\{\{[^}]*\}\}>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('CommentsTwikoo.astro 里没有找到加载脚本');
  const retry = new FakeEl();
  const hint = new FakeEl(); // 提示里的第一句
  hint.textContent = HINT;
  const status = new FakeEl(); // 给读屏播报用，平时是空的
  const fail = new FakeEl({ '[data-comments-retry]': retry, '.comments-hint': hint });
  fail.hidden = true; // 模板里写着 hidden
  const host = new FakeEl();
  const section = new FakeEl({
    '[data-comments-fail]': fail,
    '[data-comments-retry]': retry,
    '[data-comments-status]': status,
  });
  const scripts: FakeScript[] = [];
  const init = vi.fn();
  const loader = { shown: 0, destroyed: 0 };
  const win: Record<string, unknown> = {
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
    clearTimeout: (id: number) => clearTimeout(id),
    twikoo: undefined,
  };
  if (dots) win.__createDotLoader = () => (loader.shown++, { destroy: () => void loader.destroyed++ });
  const doc = {
    getElementById: (id: string) => ({ comments: section, 'twikoo-mount': host })[id] ?? null,
    createElement: () => ({ src: '' }) as FakeScript,
    head: { appendChild: (s: FakeScript) => void scripts.push(s) },
    body: {},
  };
  class Observer {
    observe() {}
    disconnect() {}
  }
  new Function('window', 'document', 'location', 'MutationObserver', 'cdn', 'envId', 'region', 'path', 'lazy', m[1])(
    win, doc, { hash: '' }, Observer, CDN, 'https://env.example.com', '', '/guestbook/', false
  );
  return {
    host, section, fail, retry, status, scripts, init, loader,
    /** 第 n 个脚本取到了（好的内容会挂上 window.twikoo） */
    arrive(n: number) {
      win.twikoo = { init };
      scripts[n].onload?.();
    },
    /** 第 n 个脚本取回来的内容不对 */
    garbage(n: number) {
      scripts[n].onload?.();
    },
    error(n: number) {
      scripts[n].onerror?.();
    },
    shows: () => (fail.hidden ? (host.hidden ? '什么都没有' : '评论区') : host.hidden ? '提示' : '两个都在'),
  };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('评论脚本加载（ISSUE-013 E2）', () => {
  it('正常取到：初始化一次，不出提示', () => {
    const p = boot();
    expect(p.scripts.map((s) => s.src)).toEqual([CDN]);
    p.arrive(0);
    vi.advanceTimersByTime(20000);
    expect(p.init).toHaveBeenCalledTimes(1);
    expect(p.init.mock.calls[0][0]).toMatchObject({ el: '#twikoo-mount', path: '/guestbook/' });
    expect(p.shows()).toBe('评论区');
  });

  it('脚本报错：点阵至少显示 600ms，然后出提示', () => {
    const p = boot();
    vi.advanceTimersByTime(100);
    p.error(0);
    vi.advanceTimersByTime(499);
    expect(p.shows()).toBe('评论区');
    vi.advanceTimersByTime(1);
    expect(p.shows()).toBe('提示');
    expect(p.loader).toEqual({ shown: 1, destroyed: 1 });
  });

  it('取回来的内容不对（window.twikoo 不存在）：出提示，不初始化', () => {
    const p = boot();
    vi.advanceTimersByTime(1000);
    p.garbage(0);
    vi.advanceTimersByTime(600);
    expect(p.shows()).toBe('提示');
    expect(p.init).not.toHaveBeenCalled();
  });

  it('一直没有结果：满 15 秒出提示', () => {
    const p = boot();
    vi.advanceTimersByTime(14999);
    expect(p.shows()).toBe('评论区');
    vi.advanceTimersByTime(1);
    expect(p.shows()).toBe('提示');
  });

  it('留言页没有点阵，报错和 15 秒没结果同样出提示', () => {
    const a = boot({ dots: false });
    a.error(0);
    vi.advanceTimersByTime(0);
    expect(a.shows()).toBe('提示');
    const b = boot({ dots: false });
    vi.advanceTimersByTime(15000);
    expect(b.shows()).toBe('提示');
  });

  it('点「重新加载」：换一个网址再取，提示收起，点阵重新出现，焦点移到评论区', () => {
    const p = boot();
    p.error(0);
    vi.advanceTimersByTime(600);
    p.retry.click();
    expect(p.shows()).toBe('评论区');
    expect(p.loader.shown).toBe(2);
    expect(p.section.focused).toBe(1);
    expect(p.scripts).toHaveLength(2);
    expect(p.scripts[1].src).not.toBe(CDN);
    expect(p.scripts[1].src.startsWith(CDN)).toBe(true);
    p.arrive(1);
    vi.advanceTimersByTime(20000);
    expect(p.init).toHaveBeenCalledTimes(1);
    expect(p.shows()).toBe('评论区');
  });

  it('重试又失败：提示再次出现；每次重试的网址都不同', () => {
    const p = boot();
    for (let i = 0; i < 3; i++) {
      p.error(i);
      vi.advanceTimersByTime(600);
      expect(p.shows()).toBe('提示');
      if (i < 2) p.retry.click();
    }
    expect(new Set(p.scripts.map((s) => s.src)).size).toBe(3);
  });

  it('旧脚本和重试的脚本先后都到：只初始化一次', () => {
    const p = boot();
    vi.advanceTimersByTime(15000);
    p.retry.click();
    p.arrive(0);
    p.arrive(1);
    vi.advanceTimersByTime(20000);
    expect(p.init).toHaveBeenCalledTimes(1);
    expect(p.shows()).toBe('评论区');
  });

  it('旧脚本后来才报错：不影响正在进行的重试', () => {
    const p = boot();
    vi.advanceTimersByTime(15000);
    p.retry.click();
    vi.advanceTimersByTime(1000);
    p.error(0);
    vi.advanceTimersByTime(5000);
    expect(p.shows()).toBe('评论区');
    p.arrive(1);
    expect(p.init).toHaveBeenCalledTimes(1);
  });

  it('提示已经出来，脚本才迟到：收起提示，照常显示评论', () => {
    const p = boot();
    vi.advanceTimersByTime(15000);
    expect(p.shows()).toBe('提示');
    p.arrive(0);
    expect(p.shows()).toBe('评论区');
    expect(p.init).toHaveBeenCalledTimes(1);
  });

  it('读屏播报：失败写入提示第一句，重试清空，再失败又写入，成功后为空', () => {
    const p = boot();
    expect(p.status.textContent).toBe('');
    p.error(0);
    expect(p.status.textContent).toBe(''); // 点阵还在，提示没出来就不念
    vi.advanceTimersByTime(600);
    expect(p.status.textContent).toBe(HINT);
    p.retry.click();
    expect(p.status.textContent).toBe('');
    p.error(1);
    vi.advanceTimersByTime(600);
    expect(p.status.textContent).toBe(HINT);
    p.retry.click();
    p.arrive(2);
    vi.advanceTimersByTime(20000);
    expect(p.status.textContent).toBe('');
  });

  it('读屏播报：一次就取到时一直是空的；提示出来后脚本才迟到，也会清空', () => {
    const a = boot();
    a.arrive(0);
    vi.advanceTimersByTime(20000);
    expect(a.status.textContent).toBe('');
    const b = boot();
    vi.advanceTimersByTime(15000);
    expect(b.status.textContent).toBe(HINT);
    b.arrive(0);
    expect(b.status.textContent).toBe('');
  });

  it('读屏播报的元素平时就在、是空的，放在 hidden 的提示外面；提示自己不带 role', () => {
    const html = SRC.slice(SRC.indexOf('<section'), SRC.indexOf('</section>'));
    expect(html).toContain('<p class="sr-only" role="status" data-comments-status></p>');
    const failBox = html.slice(html.indexOf('<div class="comments-fail"'), html.indexOf('</div>', html.indexOf('<div class="comments-fail"')));
    expect(failBox).toContain('data-comments-retry');
    expect(failBox).not.toMatch(/role=|aria-live|data-comments-status/);
  });

  it('报错后、提示出来前脚本到了：不再出提示', () => {
    const p = boot();
    p.error(0);
    vi.advanceTimersByTime(100);
    p.arrive(0);
    vi.advanceTimersByTime(20000);
    expect(p.shows()).toBe('评论区');
  });
});
