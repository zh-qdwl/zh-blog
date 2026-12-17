// 桌宠面板展开状态机的纯常量 / 纯函数（不碰 DOM，可被 Vitest 直接测）。
//
// 为什么要状态机：REQ-001 用 CSS `:focus-within` 当展开条件，但鼠标点完面板按钮后
// 焦点会残留（不是键盘可见焦点），`:focus-within` 仍成立 → 鼠标移出面板也不收起。
// 现在展开只认两件事：指针 hover（带延迟）与键盘可见焦点（立即，不套延迟）。

/** 指针进入 dock → 延迟开始展开（防鼠标划过左下角时面板闪出遮字；设计师可接受 100–150ms） */
export const PET_OPEN_DELAY_MS = 120;

/** 指针离开 dock → 延迟开始收起（比展开略长，容忍擦边；设计师定稿 160ms） */
export const PET_CLOSE_DELAY_MS = 160;

/**
 * 判断一次 click 是否来自键盘激活（Enter / Space 触发 click 时 MouseEvent.detail 为 0，
 * 指针点击为 1+）。「叫回桌宠」只有键盘激活才把焦点移给面板首项。
 */
export function isKeyboardActivation(detail: number): boolean {
  return detail === 0;
}
