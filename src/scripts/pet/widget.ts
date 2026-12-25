// 左下角桌宠的入口：两种桌宠的切换、按钮、初始化。
// 看板娘在 live2d.ts，打字猫在 kuro.ts（键盘在 keys.ts，鼠标按键在 mouse.ts），控制面板的展开和收起在 panel.ts，
// 界面和样式在 src/components/ModelWidget.astro。

import { isKeyboardActivation } from '../../lib/pet-panel';
import { createKuro } from './kuro';
import { createLive2d } from './live2d';
import { initPetPanel } from './panel';

// (hover: none) 的触屏（手机 / 平板）：与手机同策隐藏（CSS 同步 display:none），
// 整段初始化直接跳过——不挂载 Live2D/KuroCat、不加载 /live2d.min.js 或引擎 chunk、
// 不注册任何监听、不写 localStorage（纯 no-op）。
if (!window.matchMedia('(hover: none)').matches) {
  initPetWidget();
}

function initPetWidget(): void {
  const KEY_MODE = 'kanban-mode';       // 2d / off（沿用旧 key，兼容已有访客的选择）
  const KEY_KIND = 'pet-kind';          // live2d / kuro

  const widget = () => document.getElementById('pet-widget');

  const live2d = createLive2d(updateCurrent);
  const kuro = createKuro(updateCurrent);

  /* ---------- 模式 / 桌宠切换 ---------- */
  function setPetKind(kind: 'live2d' | 'kuro') {
    const w = widget();
    if (!w || w.dataset.pet === kind) return;
    w.dataset.pet = kind;
    localStorage.setItem(KEY_KIND, kind);
    syncTabs();
    updateCurrent();
    if (w.dataset.mode !== '2d') return;
    if (kind === 'kuro') {
      kuro.stop();
      void kuro.boot();
    } else {
      kuro.stop();
      live2d.start();
    }
  }

  // 只切状态、不挂载（初始化时用；真正的挂载交给 startWhenIdle）
  function applyModeState(mode: '2d' | 'off') {
    const w = widget();
    if (!w) return;
    w.dataset.mode = mode;
    localStorage.setItem(KEY_MODE, mode);
  }

  function setMode(mode: '2d' | 'off') {
    applyModeState(mode);
    const w = widget();
    if (!w) return;
    if (mode === 'off') { kuro.stop(); return; }
    if (w.dataset.pet === 'kuro') { kuro.stop(); void kuro.boot(); }
    else live2d.start();
  }

  function syncTabs() {
    const pet = widget()?.dataset.pet;
    for (const [id, active] of [['pet-live2d', pet === 'live2d'], ['pet-kuro', pet === 'kuro']] as const) {
      const b = document.getElementById(id);
      b?.setAttribute('aria-pressed', String(active));
    }
  }

  // 面板顶部标题行显示当前类型 + 模型 / 猫名（aria-live 播报），同时把当前值写进换装 / 换猫按钮的 title
  function updateCurrent() {
    const pet = widget()?.dataset.pet ?? 'live2d';
    const current = document.getElementById('pet-current');
    if (pet === 'kuro') {
      const catName = kuro.name();
      if (current) current.textContent = `桌宠 · ${catName}`;
      const btn = document.getElementById('kuro-skin');
      if (btn) btn.title = `换一只猫（当前：${catName}）`;
    } else {
      const model = live2d.name();
      if (current) current.textContent = `桌宠 · ${model}`;
      const btn = document.getElementById('ms-skin');
      if (btn) btn.title = `换装（当前：${model}）`;
    }
  }

  /* ---------- 按钮 ---------- */
  const panel = initPetPanel(widget());

  document.getElementById('pet-live2d')?.addEventListener('click', () => setPetKind('live2d'));
  document.getElementById('pet-kuro')?.addEventListener('click', () => setPetKind('kuro'));
  document.getElementById('ms-toggle')?.addEventListener('click', () => {
    const w = widget();
    if (!w) return;
    const next = w.dataset.mode === 'off' ? '2d' : 'off';
    setMode(next);
    if (next === 'off') {
      // 收起态面板隐藏：重置面板状态（清计时器、data-panel='closed'），焦点落到恢复胶囊
      panel.reset();
      document.getElementById('pet-restore')?.focus();
    }
  });
  // 收起态左下角的恢复胶囊：点回桌宠；只有键盘激活（Enter/Space，detail===0）才把焦点
  // 交给面板首项「看板娘」（focusin + 键盘模态 → 面板立即展开）；鼠标激活不抢焦点。
  document.getElementById('pet-restore')?.addEventListener('click', (e) => {
    const byKeyboard = isKeyboardActivation((e as MouseEvent).detail);
    setMode('2d');
    if (byKeyboard) document.getElementById('pet-live2d')?.focus();
  });
  document.getElementById('kuro-sound')?.addEventListener('click', () => kuro.toggleSound());
  document.getElementById('kuro-skin')?.addEventListener('click', () => kuro.cycleSkin());

  function setLoading(on: boolean) {
    document.getElementById('ms-refresh')?.classList.toggle('is-loading', on);
    document.getElementById('ms-skin')?.classList.toggle('is-loading', on);
  }
  // 刷新和换装共用一个计时：最后一次点击后 1.2 秒，两个按钮一起停，不等人物下载好。
  let loadingTimer = 0;
  function spin() {
    setLoading(true);
    window.clearTimeout(loadingTimer);
    loadingTimer = window.setTimeout(() => setLoading(false), 1200);
  }
  document.getElementById('ms-refresh')?.addEventListener('click', () => { live2d.refresh(); spin(); });
  document.getElementById('ms-skin')?.addEventListener('click', () => { live2d.nextSkin(); spin(); });

  /* ---------- 初始化 ---------- */
  const w = widget();
  if (w) {
    kuro.restore();
    const urlMode = new URLSearchParams(location.search).get('kanban');
    const savedMode = urlMode ?? (localStorage.getItem(KEY_MODE) ?? '2d');
    const savedKind = localStorage.getItem(KEY_KIND);
    w.dataset.pet = savedKind === 'kuro' ? 'kuro' : 'live2d';
    applyModeState(savedMode === 'off' ? 'off' : '2d');
    syncTabs();
    updateCurrent();

    // 等页面 load 再挂载：首屏带宽让给 Hero 图和正文。
    if (savedMode !== 'off') {
      const startWhenIdle = (boot: () => void) => {
        if (document.readyState === 'complete') requestAnimationFrame(() => setTimeout(boot, 120));
        else window.addEventListener('load', () => setTimeout(boot, 120), { once: true });
      };
      if (w.dataset.pet === 'kuro') startWhenIdle(() => void kuro.boot());
      else startWhenIdle(() => live2d.start());
    }
  }

  // 页面不可见时停当前活跃的引擎，回来再续上
  document.addEventListener('visibilitychange', () => {
    if (!widget()) return;
    if (document.hidden) kuro.stop();
    else if (widget()!.dataset.pet === 'kuro' && widget()!.dataset.mode === '2d') void kuro.boot();
  });
}
