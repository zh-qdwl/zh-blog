// 打字猫的按键：把页面上的按下和松开告诉引擎。
//
// 按下时焦点在页面上，松开时不一定还能收到：焦点可能进了输入框（Ctrl+K 打开搜索）、别的窗口或 iframe，
// macOS 按着 Command 时别的键松开也不发事件，大写锁定键可能只发按下。所以自己记住哪些键还按着，收不到松开时补上，
// 否则猫会一直停在按键的样子（ISSUE-015）。

type KeyEngine = { onKeyDown(vk: number, repeat: boolean): void; onKeyUp(vk: number): void };

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName ?? '') || !!el?.isContentEditable;
}

/** toVk：把事件换成引擎认的键码；isActive：打字猫现在有没有在显示。releaseAll() 松开所有还按着的键 */
export function trackKeys(
  engine: KeyEngine,
  toVk: (e: KeyboardEvent) => number | null,
  isActive: () => boolean,
): { releaseAll(): void } {
  /** 已经告诉引擎按下、还没松开的键 */
  const held = new Set<number>();

  function release(vk: number) {
    if (held.delete(vk)) engine.onKeyUp(vk);
  }
  function releaseAll() {
    for (const vk of [...held]) release(vk);
  }

  window.addEventListener('keydown', (e) => {
    if (isTyping(e.target) || !isActive()) return; // 在输入框里打字，猫不跟着动
    const vk = toVk(e);
    if (vk === null) return;
    held.add(vk);
    engine.onKeyDown(vk, e.repeat);
    if (e.key === 'CapsLock') release(vk); // 不等松开事件，macOS 上可能不发
  });
  // 松开时不看焦点在哪，只看有没有记过
  window.addEventListener('keyup', (e) => {
    const vk = toVk(e);
    if (vk !== null) release(vk);
    if (e.key === 'Meta') releaseAll();
  });
  window.addEventListener('blur', releaseAll);

  return { releaseAll };
}
