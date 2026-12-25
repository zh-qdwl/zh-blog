// 打字猫的启动和停止（ISSUE-015）：引擎换成假的，只记下它收到了什么。按键本身的各种情况在 keys.test.ts。

import { describe, it, expect, vi, afterEach } from 'vitest';
import { createKuro } from './kuro';

const log: string[] = [];
vi.mock('../../vendor/kurocat/engine/catEngine', () => ({
  KuroCatEngine: class {
    start() { log.push('启动'); }
    stop() { log.push('停止'); }
    onKeyDown(vk: number) { log.push(`按下 ${vk}`); }
    onKeyUp(vk: number) { log.push(`松开 ${vk}`); }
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
    'kuro-stage': new EventTarget(),
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', { documentElement: {}, getElementById: (id: string) => els[id] ?? null });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  return { kuro: createKuro(() => {}), press: () => win.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyA', key: 'a', repeat: false })) };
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
});
