// ISSUE-010 · SPEC-4：上线切换时样式取不到，页面自动刷新恢复。
//
// 每次上线，新版本要过一会儿才传到 Cloudflare 的各个节点。页面和样式是两次请求，
// 可能碰到新旧两个版本，对不上样式就是 404，整页没有样式。BaseLayout.astro 的 <head> 里
// 有一段内联脚本：本站的样式加载失败时自动刷新，同一个文件最多 3 次。
//
// 这里把那段脚本从 BaseLayout.astro 里取出来，放进假的 window 里跑，只看行为。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const LAYOUT = readFileSync(join(import.meta.dirname, 'BaseLayout.astro'), 'utf-8');
const ORIGIN = 'https://blog.example.com';
const CSS = `${ORIGIN}/_astro/about.B-xQX555.css`;

/** 取出负责重试的那段内联脚本。只认 is:inline：打包成外部文件的脚本自己也可能 404 */
function retryScript(source: string): string | undefined {
  return [...source.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((code) => code.includes('css-retry:'));
}

type Store = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** 在假的浏览器环境里执行脚本，返回触发错误事件和观察结果的把手 */
function boot(opts: { store?: Store } = {}) {
  const listeners: { type: string; fn: (e: unknown) => void; capture: unknown }[] = [];
  const timers: { fn: () => void; ms: number }[] = [];
  const data = new Map<string, string>();
  const state = { reloads: 0 };
  const sessionStorage: Store = opts.store ?? {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
  const location = { origin: ORIGIN, reload: () => void state.reloads++ };
  const setTimeout = (fn: () => void, ms: number) => timers.push({ fn, ms });
  const window = { addEventListener: (type: string, fn: (e: unknown) => void, capture: unknown) => void listeners.push({ type, fn, capture }), location, sessionStorage, setTimeout };

  const code = retryScript(LAYOUT);
  if (!code) throw new Error('BaseLayout.astro 里没有找到带 css-retry 的 is:inline 脚本');
  new Function('window', 'location', 'sessionStorage', 'setTimeout', code)(window, location, sessionStorage, setTimeout);

  return {
    listeners,
    timers,
    data,
    state,
    /** 模拟某个元素加载失败 */
    fail(target: unknown) {
      for (const l of listeners) if (l.type === 'error') l.fn({ target });
    },
    /** 让已排上的刷新都执行 */
    flush() {
      for (const t of timers.splice(0)) t.fn();
    },
  };
}

const link = (href: string, rel = 'stylesheet') => ({ tagName: 'LINK', rel, href });

describe('样式取不到时自动刷新（ISSUE-010）', () => {
  it('在捕获阶段监听 error：加载失败的事件不冒泡，第三个参数必须是 true', () => {
    const env = boot();
    expect(env.listeners).toHaveLength(1);
    expect(env.listeners[0].type).toBe('error');
    expect(env.listeners[0].capture).toBe(true);
  });

  it('本站样式第一次失败：记 1 次，立刻刷新', () => {
    const env = boot();
    env.fail(link(CSS));
    expect(env.data.get('css-retry:/_astro/about.B-xQX555.css')).toBe('1');
    expect(env.timers.map((t) => t.ms)).toEqual([0]);
    expect(env.state.reloads).toBe(0);
    env.flush();
    expect(env.state.reloads).toBe(1);
  });

  it('同一个文件接着失败：等 3 秒、再等 8 秒，第 4 次不再刷新', () => {
    const env = boot();
    const delays: number[] = [];
    for (let i = 0; i < 4; i++) {
      env.fail(link(CSS));
      delays.push(...env.timers.map((t) => t.ms));
      env.flush();
    }
    expect(delays).toEqual([0, 3000, 8000]);
    expect(env.state.reloads).toBe(3);
    expect(env.data.get('css-retry:/_astro/about.B-xQX555.css')).toBe('3');
  });

  it('按文件分别计次：旧样式刷满 3 次后，另一个样式仍从头算', () => {
    const env = boot();
    for (let i = 0; i < 4; i++) env.fail(link(CSS));
    env.flush();
    env.fail(link(`${ORIGIN}/_astro/_slug_.D3eNsb5C.css`));
    expect(env.timers.map((t) => t.ms)).toEqual([0]);
    expect(env.data.get('css-retry:/_astro/_slug_.D3eNsb5C.css')).toBe('1');
  });

  it('存下来的次数不是数字时按 0 算', () => {
    const env = boot();
    env.data.set('css-retry:/_astro/about.B-xQX555.css', 'abc');
    env.fail(link(CSS));
    expect(env.timers.map((t) => t.ms)).toEqual([0]);
  });

  it.each([
    ['本站的脚本', { tagName: 'SCRIPT', src: `${ORIGIN}/_astro/page.js` }],
    ['本站的图片', { tagName: 'IMG', src: `${ORIGIN}/_astro/cover.webp` }],
    ['不是样式的 link（预加载）', link(CSS, 'preload')],
    ['外部网站的样式', link('https://cdn.example.net/_astro/about.B-xQX555.css')],
    ['本站 /_astro/ 以外的样式', link(`${ORIGIN}/styles/extra.css`)],
    ['路径只是包含 /_astro/', link(`${ORIGIN}/x/_astro/about.css`)],
    ['脚本运行时报错（target 是 window）', { addEventListener() {} }],
    ['没有 target', null],
  ])('别的东西坏了不刷新：%s', (_name, target) => {
    const env = boot();
    env.fail(target);
    expect(env.timers).toEqual([]);
    expect(env.data.size).toBe(0);
  });

  it('读不了 sessionStorage 时不刷新（记不住次数就会一直刷）', () => {
    const env = boot({
      store: {
        getItem() {
          throw new Error('SecurityError');
        },
        setItem() {},
      },
    });
    expect(() => env.fail(link(CSS))).not.toThrow();
    expect(env.timers).toEqual([]);
  });

  it('写不了 sessionStorage 时不刷新', () => {
    const env = boot({
      store: {
        getItem: () => null,
        setItem() {
          throw new Error('QuotaExceededError');
        },
      },
    });
    expect(() => env.fail(link(CSS))).not.toThrow();
    expect(env.timers).toEqual([]);
  });
});
