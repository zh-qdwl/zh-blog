// KuroCat 打字猫：下载引擎、启动和停止、换猫、声音、鼠标反馈。键盘在 keys.ts，鼠标按键的松开在 mouse.ts。
// 全站只有这个文件能引用 src/vendor/ 的引擎，而且只能动态引用：选中打字猫才下载。

import { petCatName } from '../../lib/pet-cats';
import { trackKeys } from './keys';
import { trackMouse } from './mouse';

const KEY_KURO_SKIN = 'kuro-skin';       // 打字猫当前皮肤 id
const KEY_SOUND = 'kuro-sound';

/** onSkinChange：换了猫以后调用，用来更新面板上显示的名字 */
export function createKuro(onSkinChange: () => void) {
  const widget = () => document.getElementById('pet-widget');
  const kuroStage = () => document.getElementById('kuro-stage');
  const kuroCanvas = () => document.getElementById('kuro-canvas') as HTMLCanvasElement | null;

  let kuro: import('../../vendor/kurocat/engine/catEngine').KuroCatEngine | null = null;
  let kuroLoading = false;
  let keys: ReturnType<typeof trackKeys> | null = null;
  let mouse: ReturnType<typeof trackMouse> | null = null;
  let soundOn = false;
  let kuroSkinId = 'black';
  let kuroCats: import('../../vendor/kurocat/engine/catSkins').CatSkinConfig[] = [];

  let enginePromise: Promise<{
    KuroCatEngine: typeof import('../../vendor/kurocat/engine/catEngine').KuroCatEngine;
    BUILTIN_WEB_CATS: typeof import('../../vendor/kurocat/web/builtinCats').BUILTIN_WEB_CATS;
    keyboardEventToVk: typeof import('../../vendor/kurocat/web/webKeyMap').keyboardEventToVk;
    catAudio: typeof import('../../vendor/kurocat/engine/audio').catAudio;
    setActiveLocale: typeof import('../../vendor/kurocat/engine/i18n').setActiveLocale;
  } | null> | null = null;
  function loadEngine() {
    if (!enginePromise) {
      enginePromise = Promise.all([
        import('../../vendor/kurocat/engine/catEngine'),
        import('../../vendor/kurocat/web/builtinCats'),
        import('../../vendor/kurocat/web/webKeyMap'),
        import('../../vendor/kurocat/engine/audio'),
        import('../../vendor/kurocat/engine/i18n'),
      ]).then(([a, b, c, d, e]) => ({
        KuroCatEngine: a.KuroCatEngine,
        BUILTIN_WEB_CATS: b.BUILTIN_WEB_CATS,
        keyboardEventToVk: c.keyboardEventToVk,
        catAudio: d.catAudio,
        setActiveLocale: e.setActiveLocale,
      })).catch(() => null);
    }
    return enginePromise;
  }

  function stopKuro() {
    // 停了以后松开的事件不一定收得到，不先补上，叫回来还会卡着
    keys?.releaseAll();
    mouse?.releaseAll();
    kuro?.stop();
  }

  async function bootKuro() {
    if (kuro || kuroLoading) { kuro?.start(); return; }
    const canvas = kuroCanvas();
    if (!canvas) return;
    kuroLoading = true;
    const mods = await loadEngine();
    kuroLoading = false;
    // 加载期间用户可能切走了或收起了，别白启动
    if (!mods || widget()?.dataset.pet !== 'kuro' || widget()?.dataset.mode !== '2d') return;
    const { KuroCatEngine, BUILTIN_WEB_CATS, setActiveLocale, catAudio } = mods;
    kuroCats = BUILTIN_WEB_CATS;
    setActiveLocale('zh-CN');
    catAudio.setEnabled(soundOn);
    catAudio.setMuted(!soundOn);
    try {
      kuro = new KuroCatEngine(canvas, { embedded: true });
      applyKuroSkin();
      kuro.setRenderScale(1.0);
      kuro.setEyeGazeMode('window');
      kuro.start();
    } catch {
      kuro = null;
      return;
    }

    const kuroActive = () => widget()?.dataset.pet === 'kuro' && widget()?.dataset.mode === '2d';
    keys = trackKeys(kuro, mods.keyboardEventToVk, kuroActive);
    mouse = trackMouse(kuro);

    // 眼睛跟着全页鼠标走；猫身上做摸头/点击，页面其它地方点击也反馈到猫爪。
    window.addEventListener('pointermove', (e) => {
      if (!kuro || !kuroActive()) return;
      const rect = kuroStage()!.getBoundingClientRect();
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (inside) {
        // 猫头/身体上半区算「摸猫」，命中检测交给引擎
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
        const zone = kuro.hitTestCatZoneAtClientPoint(e.clientX, e.clientY);
        const overCat = zone !== null || kuroSkinId === 'dafeiyu';
        kuro.onWindowCursor(relX, relY, overCat);
      } else {
        kuro.onWindowCursor(-1, -1, false);
      }
      // 快速甩动鼠标触发「好奇眼」；按 CSS 像素/1440 归一化，跟官网一致
      kuro.onPointerSpeedSample(e.clientX / 1440, e.clientY / 1440);
      // 页面内鼠标位置也喂给引擎，身体会朝鼠标方向有反应
      kuro.onGlobalMouseMove(e.clientX / Math.max(1, window.innerWidth), e.clientY / Math.max(1, window.innerHeight));
    }, { passive: true });

    // 猫身上点击 = 摸头/戳尾巴；页面其它地方点击 = 猫爪敲一下
    window.addEventListener('pointerdown', (e) => {
      if (!kuro || !kuroActive()) return;
      const rect = kuroStage()!.getBoundingClientRect();
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (inside) {
        const zone = kuro.onCatTapAtClientPoint(e.clientX, e.clientY);
        // 大肥鱼（鲸鱼娘）的命中检测在非 peek 状态返回 null，
        // 点它身体时手动触发开心表情，保证「点了有反应」。
        if (!zone && kuroSkinId === 'dafeiyu') kuro.triggerHappyDemo(2200);
      } else mouse?.press(e.button === 2 ? 'right' : 'left');
    });
    kuroStage()?.addEventListener('pointerleave', () => {
      kuro?.setTailPickerHover(null);
    });
  }

  function applyKuroSkin() {
    if (!kuro || !kuroCats.length) return;
    const skin = kuroCats.find((c) => c.id === kuroSkinId) ?? kuroCats[0];
    kuro.setCatAppearance(skin.id, skin);
    const btn = document.getElementById('kuro-skin');
    if (btn) btn.title = `换一只猫（当前：${skin.name}）`;
    localStorage.setItem(KEY_KURO_SKIN, skin.id);
    onSkinChange();
  }

  function cycleKuroSkin() {
    if (!kuroCats.length) return;
    const idx = kuroCats.findIndex((c) => c.id === kuroSkinId);
    kuroSkinId = kuroCats[(idx + 1) % kuroCats.length].id;
    applyKuroSkin();
  }

  function setSound(on: boolean) {
    soundOn = on;
    localStorage.setItem(KEY_SOUND, on ? '1' : '0');
    const btn = document.getElementById('kuro-sound');
    if (btn) {
      btn.setAttribute('aria-pressed', String(on));
      btn.title = on ? '关闭猫叫音效' : '开启猫叫音效';
    }
    void loadEngine().then((mods) => {
      if (!mods) return;
      mods.catAudio.setEnabled(soundOn);
      mods.catAudio.setMuted(!soundOn);
    });
  }

  /** 读回上次的声音开关和选的猫 */
  function restore() {
    soundOn = localStorage.getItem(KEY_SOUND) === '1';
    const btn = document.getElementById('kuro-sound');
    if (btn) {
      btn.setAttribute('aria-pressed', String(soundOn));
      btn.title = soundOn ? '关闭猫叫音效' : '开启猫叫音效';
    }
    kuroSkinId = localStorage.getItem(KEY_KURO_SKIN) || 'black';
  }

  return {
    boot: bootKuro,
    stop: stopKuro,
    restore,
    cycleSkin() {
      if (!kuro) return;
      cycleKuroSkin();
    },
    toggleSound: () => setSound(!soundOn),
    /** 当前这只猫的名字，不用等引擎下载 */
    name: () => petCatName(kuroSkinId),
  };
}
