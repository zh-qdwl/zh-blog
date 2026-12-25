// 打字猫的启动和停止（ISSUE-015、ISSUE-016）：引擎换成假的，只记下它收到了什么。
// 按键和鼠标本身的各种情况在 keys.test.ts、mouse.test.ts。

import { describe, it, expect, vi, afterEach } from 'vitest';
import { createKuro } from './kuro';

const log: string[] = [];
vi.mock('../../vendor/kurocat/engine/catEngine', () => ({
  KuroCatEngine: class {
    start() { log.push('启动'); }
    stop() { log.push('停止'); }
    onKeyDown(vk: number) { log.push(`按下 ${vk}`); }
    onKeyUp(vk: number) { log.push(`松开 ${vk}`); }
    onMouseDown(b: string) { log.push(`按下 ${b}`); }
    onMouseUp(b: string) { log.push(`松开 ${b}`); }
    onCatTapAtClientPoint() { log.push('摸猫'); return 'head'; }
    setCatAppearance() {}
    setRenderScale() {}
    setEyeGazeMode() {}
  },
}));
vi.mock('../../vendor/kurocat/engine/audio', () => ({ catAudio: { setEnabled() {}, setMuted() {} } }));

function setup() {
  const win = new EventTarget();
  const els: Record<string, object> = {
    'pet-widget': { dataset: { pet: 'kuro', mode: '2d' } },
    'kuro-canvas': {},
    'kuro-stage': Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, right: 100, top: 0, bottom: 100 }) }),
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', { documentElement: {}, getElementById: (id: string) => els[id] ?? null });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  const send = (type: string, extra: object) => win.dispatchEvent(Object.assign(new Event(type), extra));
  return {
    kuro: createKuro(() => {}),
    press: () => send('keydown', { code: 'KeyA', key: 'a', repeat: false }),
    /** x 小于 100 是点在猫身上 */
    mouse: (type: 'pointerdown' | 'pointerup', button: number, x = 500) => send(type, { button, clientX: x, clientY: 50 }),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  log.length = 0;
});

describe('打字猫的启动和停止', () => {
  it('引擎下载前就有中文名', () => {
    expect(setup().kuro.name()).toBe('小黑猫');
  });

  it('按着键停止：先松键，再停引擎', async () => {
    const { kuro, press } = setup();
    await kuro.boot();
    press();
    kuro.stop();
    expect(log).toEqual(['启动', '按下 65', '松开 65', '停止']);
  });

  it('按着鼠标停止：先松开，再停引擎', async () => {
    const { kuro, mouse } = setup();
    await kuro.boot();
    mouse('pointerdown', 0);
    kuro.stop();
    expect(log).toEqual(['启动', '按下 left', '松开 left', '停止']);
  });

  it('点页面：右键算右键，其余都算左键，松开的是同一个；点在猫身上是摸猫，不算按下', async () => {
    const { kuro, mouse } = setup();
    await kuro.boot();
    for (const button of [0, 1, 2]) {
      mouse('pointerdown', button);
      mouse('pointerup', button);
    }
    mouse('pointerdown', 0, 50);
    mouse('pointerup', 0, 50);
    expect(log.slice(1)).toEqual(['按下 left', '松开 left', '按下 left', '松开 left', '按下 right', '松开 right', '摸猫']);
  });
});
