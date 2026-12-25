// 打字猫的鼠标按键（ISSUE-016 Q2）：用假事件，只看引擎收到了哪些按下和松开。

import { describe, it, expect, vi, afterEach } from 'vitest';
import { trackMouse } from './mouse';

function boot() {
  const win = new EventTarget();
  vi.stubGlobal('window', win);
  const log: string[] = [];
  const mouse = trackMouse({ onMouseDown: (b) => log.push(`按下 ${b}`), onMouseUp: (b) => log.push(`松开 ${b}`) });
  return { log, mouse, send: (type: string, extra: object = {}) => win.dispatchEvent(Object.assign(new Event(type), extra)) };
}

afterEach(() => vi.unstubAllGlobals());

describe('打字猫的鼠标按键', () => {
  it('平时：按下哪个就松开哪个，右键也一样', () => {
    for (const [button, code] of [['left', 0], ['right', 2]] as const) {
      const p = boot();
      p.mouse.press(button);
      p.send('pointerup', { button: code });
      expect(p.log).toEqual([`按下 ${button}`, `松开 ${button}`]);
    }
  });

  it('两个键一起按：浏览器只在最后松手时发一次松开，带的是另一个键，也要松开', () => {
    const p = boot();
    p.mouse.press('right');
    p.send('pointerup', { button: 0 });
    expect(p.log).toEqual(['按下 right', '松开 right']);
  });

  for (const [type, why] of [
    ['pointercancel', '拖页面上的链接，浏览器改成拖拽，不发松开'],
    ['contextmenu', 'macOS 上菜单在按下时弹出，之后可能没有松开'],
    ['blur', '按着时切到别的标签页或窗口'],
  ]) {
    it(`${type}：${why}，照样松开`, () => {
      const p = boot();
      p.mouse.press('left');
      p.mouse.press('right');
      p.send(type);
      expect(p.log.slice(2)).toEqual(['松开 left', '松开 right']);
    });
  }

  it('releaseAll()：停止打字猫时补上松开；每个只松一次，之后再按照常工作', () => {
    const p = boot();
    p.mouse.press('left');
    p.mouse.releaseAll();
    p.send('pointerup', { button: 0 });
    expect(p.log).toEqual(['按下 left', '松开 left']);
    p.mouse.press('left');
    p.send('pointerup', { button: 0 });
    expect(p.log.slice(2)).toEqual(['按下 left', '松开 left']);
  });

  it('没告诉过引擎按下，松开时也不通知（例如点在猫身上）', () => {
    const p = boot();
    p.send('pointerup', { button: 0 });
    expect(p.log).toEqual([]);
  });
});
