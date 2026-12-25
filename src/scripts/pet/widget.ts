// 左下角桌宠的入口：看板娘、两种桌宠的切换、按钮、初始化。
// 打字猫在 kuro.ts，它的按键在 keys.ts，控制面板的展开和收起在 panel.ts，界面和样式在 src/components/ModelWidget.astro。

import { isKeyboardActivation } from '../../lib/pet-panel';
import { createKuro } from './kuro';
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
  const KEY_SKIN = 'kanban-skin';
  // 桌宠模型清单只此一份，加模型改这里
  const MODELS = ['koharu', 'shizuku', 'miku', 'z16', 'haruto', 'tororo', 'izumi', 'tsumiki', 'nico', 'chitose'];
  const CDN = (m: string) => 'https://cdn.jsdelivr.net/npm/live2d-widget-model-' + m + '@1.0.5/assets/' + m + '.model.json';

  const widget = () => document.getElementById('pet-widget');
  const stage = () => document.getElementById('live2d-container') as HTMLCanvasElement | null;
  const skinBtn = () => document.getElementById('ms-skin');

  let currentSkin: string | null = null;
  let skinIndex = 0;

  /* ---------- Live2D 加载 ---------- */
  let l2dLoading = false;
  let l2dMounted = false;

  function ensureLib(cb: () => void) {
    if (window.loadlive2d) { cb(); return; }
    if (l2dLoading) return; // onload 后由挂载逻辑接管
    l2dLoading = true;
    const s = document.createElement('script');
    // 本地托管，不走 CDN：上游 master 随时会改 loadlive2d 用法，
    // 无版本号引用等于把线上稳定性押在别人一次 push 上；也少一个跨域往返。
    s.src = '/live2d.min.js';
    s.onload = () => { l2dLoading = false; cb(); };
    s.onerror = () => { l2dLoading = false; };
    document.head.appendChild(s);
  }

  // 换模型过渡期，库的旧 mousemove 闭包会读一次已清空的模型数据抛 TypeError。
  // 新模型挂载后一切正常，精确静默这个良性错误，避免控制台噪音。
  window.addEventListener('error', (ev: ErrorEvent) => {
    const st = (ev.error && ev.error.stack) || '';
    if (st.includes('hitTestSimpleCustom') || st.includes('live2d.min.js')) ev.preventDefault();
  });

  function mount(skin: string) {
    const old = stage();
    if (!old || !window.loadlive2d) return;
    currentSkin = skin;
    skinIndex = Math.max(0, MODELS.indexOf(skin));
    localStorage.setItem(KEY_SKIN, skin);
    // 整体替换 canvas：旧动画循环持有旧元素引用，替换后自然作废。
    const fresh = document.createElement('canvas');
    fresh.id = 'live2d-container';
    fresh.className = 'model-stage is-visible';
    fresh.width = 300;
    fresh.height = 400;
    old.replaceWith(fresh);
    window.loadlive2d('live2d-container', CDN(skin));
    l2dMounted = true;
    updateCurrent();
  }

  function mountLive2D() {
    if (l2dMounted) return;
    ensureLib(() => mount(currentSkin ?? getSavedSkin()));
  }

  /* ---------- 打字猫 ---------- */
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
      mountLive2D();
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
    else mountLive2D();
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
      const model = currentSkin ?? getSavedSkin();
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
    skinBtn()?.classList.toggle('is-loading', on);
  }
  // 刷新和换装共用一个计时：最后一次点击处理完，再过 1.2 秒两个按钮一起停。
  // 不等库下载好；换模型会占用约 0.1 秒，所以先换再计时。
  let loadingTimer = 0;
  function remount(skin: string) {
    setLoading(true);
    ensureLib(() => mount(skin));
    window.clearTimeout(loadingTimer);
    loadingTimer = window.setTimeout(() => setLoading(false), 1200);
  }
  document.getElementById('ms-refresh')?.addEventListener('click', () => remount(currentSkin ?? getSavedSkin()));
  document.getElementById('ms-skin')?.addEventListener('click', () => remount(MODELS[(skinIndex + 1) % MODELS.length]));

  function getSavedSkin(): string {
    const s = localStorage.getItem(KEY_SKIN);
    return s && MODELS.includes(s) ? s : 'koharu';
  }

  /* ---------- 初始化 ---------- */
  const w = widget();
  if (w) {
    kuro.restore();
    const urlMode = new URLSearchParams(location.search).get('kanban');
    const savedMode = urlMode ?? (localStorage.getItem(KEY_MODE) ?? '2d');
    const savedKind = localStorage.getItem(KEY_KIND);
    currentSkin = getSavedSkin();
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
      else startWhenIdle(mountLive2D);
    }
  }

  // 页面不可见时停当前活跃的引擎，回来再续上
  document.addEventListener('visibilitychange', () => {
    if (!widget()) return;
    if (document.hidden) kuro.stop();
    else if (widget()!.dataset.pet === 'kuro' && widget()!.dataset.mode === '2d') void kuro.boot();
  });
}
