// 桌宠控制面板的展开和收起。全局只有这里写 #pet-widget 的 data-panel。

import { PET_OPEN_DELAY_MS, PET_CLOSE_DELAY_MS } from '../../lib/pet-panel';

/** dock 是 #pet-widget。reset() 立即收起并清掉计时，收起桌宠时用 */
export function initPetPanel(dock: HTMLElement | null): { reset(): void } {
  /* 展开只认两件事：指针 hover（进入延迟 PET_OPEN_DELAY_MS 展开 / 离开延迟 PET_CLOSE_DELAY_MS 收起）
     与键盘可见焦点（focusin 立即展开 / focusout 立即收起，不套延迟）。
     鼠标点击后残留的按钮焦点不算键盘聚焦（modality 还是 pointer），不会把面板钉在展开。
     CSS 只用 [data-panel='open'] 做展开条件，不再用 :hover / :focus-within。 */
  let modality: 'pointer' | 'keyboard' = 'pointer';
  let hoverOpen = false;
  let keyboardFocus = false;
  let openTimer = 0;
  let closeTimer = 0;

  function syncPanel() {
    if (dock) dock.dataset.panel = hoverOpen || keyboardFocus ? 'open' : 'closed';
  }
  function clearOpenTimer() {
    if (openTimer) window.clearTimeout(openTimer);
    openTimer = 0;
  }
  function clearCloseTimer() {
    if (closeTimer) window.clearTimeout(closeTimer);
    closeTimer = 0;
  }
  function reset() {
    clearOpenTimer();
    clearCloseTimer();
    hoverOpen = false;
    keyboardFocus = false;
    syncPanel();
  }

  // 输入模态：指针按下 = 鼠标模态（同时撤掉键盘焦点保持）；键盘按键 = 键盘模态
  document.addEventListener('pointerdown', () => {
    modality = 'pointer';
    if (keyboardFocus) {
      keyboardFocus = false;
      syncPanel();
    }
  }, true);
  document.addEventListener('keydown', () => {
    modality = 'keyboard';
  }, true);

  dock?.addEventListener('pointerenter', () => {
    clearCloseTimer();
    if (hoverOpen || openTimer) return;
    openTimer = window.setTimeout(() => {
      openTimer = 0;
      hoverOpen = true;
      syncPanel();
    }, PET_OPEN_DELAY_MS);
  });
  dock?.addEventListener('pointerleave', () => {
    clearOpenTimer();
    if (!hoverOpen) return;
    clearCloseTimer();
    closeTimer = window.setTimeout(() => {
      closeTimer = 0;
      hoverOpen = false;
      syncPanel();
    }, PET_CLOSE_DELAY_MS);
  });
  dock?.addEventListener('focusin', () => {
    // 只有键盘模态下的焦点进入才立即展开；鼠标点击留下的焦点不设 keyboardFocus
    if (modality !== 'keyboard') return;
    keyboardFocus = true;
    syncPanel();
  });
  dock?.addEventListener('focusout', (e) => {
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (next && dock.contains(next)) return; // 焦点还在 dock 内移动，保持展开
    if (!keyboardFocus) return;
    keyboardFocus = false;
    syncPanel();
  });

  return { reset };
}
