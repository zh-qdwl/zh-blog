// 打字猫的按键（ISSUE-015 P1）：用假事件，只看引擎收到了哪些按下和松开。

import { describe, it, expect, vi, afterEach } from 'vitest';
import { trackKeys } from './keys';

const PAGE = { tagName: 'BODY' };
const INPUT = { tagName: 'INPUT' };
const K = 75;
const CTRL = 17;
const META = 91;
const CAPS = 20;

function boot() {
  const win = new EventTarget();
  vi.stubGlobal('window', win);
  const engine = { held: new Set<number>(), log: [] as string[], onKeyDown(vk: number, repeat: boolean) { this.held.add(vk); this.log.push(`按下 ${vk}${repeat ? ' 重复' : ''}`); }, onKeyUp(vk: number) { this.held.delete(vk); this.log.push(`松开 ${vk}`); } };
  const state = { active: true };
  const keys = trackKeys(engine, (e) => (e as unknown as { vk: number }).vk || null, () => state.active);
  const send = (type: string, vk: number, target: object, extra: object = {}) => {
    const e = Object.assign(new Event(type), { vk, repeat: false, key: '', ...extra });
    Object.defineProperty(e, 'target', { value: target });
    win.dispatchEvent(e);
  };
  return { engine, state, keys, win, down: (vk: number, target: object = PAGE, extra?: object) => send('keydown', vk, target, extra), up: (vk: number, target: object = PAGE, extra?: object) => send('keyup', vk, target, extra) };
}

afterEach(() => vi.unstubAllGlobals());

describe('打字猫的按键', () => {
  it('平时：按下、按住不放、松开，照原样告诉引擎', () => {
    const p = boot();
    p.down(K);
    p.down(K, PAGE, { repeat: true });
    expect([...p.engine.held]).toEqual([K]);
    p.up(K);
    expect(p.engine.log).toEqual(['按下 75', '按下 75 重复', '松开 75']);
  });

  it('按下时在页面上，松开时焦点已经进了输入框：照样松开', () => {
    for (const target of [INPUT, { tagName: 'TEXTAREA' }, { tagName: 'SELECT' }, { tagName: 'DIV', isContentEditable: true }]) {
      const p = boot();
      p.down(CTRL);
      p.down(K);
      p.up(K, target);
      p.up(CTRL, target);
      expect(p.engine.log).toEqual(['按下 17', '按下 75', '松开 75', '松开 17']);
    }
  });

  it('在输入框里打字：按下和松开都不通知引擎', () => {
    for (const target of [INPUT, { tagName: 'TEXTAREA' }, { tagName: 'SELECT' }, { tagName: 'DIV', isContentEditable: true }]) {
      const p = boot();
      p.down(K, target);
      p.up(K, target);
      expect(p.engine.log).toEqual([]);
    }
  });

  it('没记过的键松开，不通知引擎；认不出的键不管', () => {
    const p = boot();
    p.up(K);
    p.down(0);
    p.up(0);
    expect(p.engine.log).toEqual([]);
  });

  it('打字猫没在显示时，按下不通知引擎', () => {
    const p = boot();
    p.state.active = false;
    p.down(K);
    p.up(K);
    expect(p.engine.log).toEqual([]);
  });

  it('窗口失去焦点：按着的键全部松开，每个只松一次', () => {
    const p = boot();
    p.down(CTRL);
    p.down(K);
    p.win.dispatchEvent(new Event('blur'));
    expect(p.engine.log.slice(2)).toEqual(['松开 17', '松开 75']);
    p.win.dispatchEvent(new Event('blur'));
    p.up(K);
    expect(p.engine.log).toHaveLength(4);
  });

  it('松开 Command：跟它一起按的键也松开（macOS 不发那个键的松开）；松开别的键不影响还按着的', () => {
    const p = boot();
    p.down(META, PAGE, { key: 'Meta' });
    p.down(K);
    p.up(META, PAGE, { key: 'Meta' });
    expect([...p.engine.held]).toEqual([]);

    const q = boot();
    q.down(CTRL);
    q.down(K);
    q.up(CTRL, PAGE, { key: 'Control' });
    expect([...q.engine.held]).toEqual([K]);
  });

  it('大写锁定键：按下后马上松开，不等松开事件（macOS 上可能不发）；还按着的别的键不受影响', () => {
    const p = boot();
    p.down(K);
    p.down(CAPS, PAGE, { key: 'CapsLock' });
    expect(p.engine.log).toEqual(['按下 75', '按下 20', '松开 20']);
    expect([...p.engine.held]).toEqual([K]);
    // Windows 上松开事件会来，不重复通知
    p.up(CAPS, PAGE, { key: 'CapsLock' });
    expect(p.engine.log).toHaveLength(3);
  });

  it('releaseAll()：停止打字猫时补上松开；之后再按照常工作', () => {
    const p = boot();
    p.down(K);
    p.state.active = false;
    p.keys.releaseAll();
    expect(p.engine.log).toEqual(['按下 75', '松开 75']);
    p.state.active = true;
    p.down(K);
    p.up(K);
    expect(p.engine.log.slice(2)).toEqual(['按下 75', '松开 75']);
  });
});
