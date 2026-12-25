// 打字猫的鼠标按键：记住告诉过引擎按下的键，保证最后都松开。
//
// 按下以后不一定收得到松开：拖链接时浏览器只发 pointercancel，macOS 点右键可能只发按下，也可能切到了别的窗口。
// 两个键一起按时，浏览器只在最后松手时发一次 pointerup，带的是最后那个键。
// 所以不看松开的是哪个键，遇到下面几种事件就把记着的全部松开，否则猫会一直像按着鼠标（ISSUE-016）。

type MouseButton = 'left' | 'right';
type MouseEngine = { onMouseDown(button: string): void; onMouseUp(button: string): void };

/** press() 告诉引擎按下；releaseAll() 松开所有还按着的键 */
export function trackMouse(engine: MouseEngine): { press(button: MouseButton): void; releaseAll(): void } {
  /** 已经告诉引擎按下、还没松开的键 */
  const held = new Set<MouseButton>();

  function press(button: MouseButton) {
    held.add(button);
    engine.onMouseDown(button);
  }
  function releaseAll() {
    for (const button of held) engine.onMouseUp(button);
    held.clear();
  }

  for (const type of ['pointerup', 'pointercancel', 'contextmenu', 'blur']) window.addEventListener(type, releaseAll);

  return { press, releaseAll };
}
