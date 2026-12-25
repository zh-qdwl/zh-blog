// 看板娘的加载（ISSUE-016 Q1、Q3）：下载、画布和库都是假的，什么时候下载好、什么时候画出来由用例决定。

import { describe, it, expect, vi, afterEach } from 'vitest';
import { createLive2d } from './live2d';

/** 让已经满足条件的等待都往下走 */
const settle = () => new Promise((r) => setTimeout(r));

type FakeCanvas = { id: string; replaceWith(next: FakeCanvas): void; getContext(): { drawElements(): void } | null; draw(): void };

function boot({ saved = null as string | null, libReady = true, webgl = true } = {}) {
  const store = new Map<string, string>(saved ? [['kanban-skin', saved]] : []);
  /** 交给库的人物，按顺序 */
  const handed: string[] = [];
  const loadlive2d = (_id: string, url: string) => { handed.push(personIn(url)); };
  const win = Object.assign(new EventTarget(), { loadlive2d: libReady ? loadlive2d : undefined });

  function makeCanvas(): FakeCanvas {
    const gl = { drawElements: vi.fn() };
    return {
      id: '',
      replaceWith(next) { stage = next; },
      getContext: () => (webgl ? gl : null),
      draw: () => gl.drawElements(),
    };
  }
  let stage = makeCanvas();

  /** 每次放进页面的 <script>，用例决定下载成功还是失败 */
  const scripts: { onload(): void; onerror(): void }[] = [];
  vi.stubGlobal('window', win);
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
  vi.stubGlobal('document', {
    getElementById: (id: string) => (id === 'live2d-container' ? stage : null),
    createElement: (tag: string) => (tag === 'canvas' ? makeCanvas() : {}),
    head: { appendChild: (s: (typeof scripts)[number]) => scripts.push(s) },
  });

  /** 下载过的地址（去掉前缀），和还没放行的下载 */
  const fetched: string[] = [];
  const waiting: { file: string; go(): void }[] = [];
  /** 文件名里有这些字的：hold 先不返回，fail 返回 404 */
  const rule = { hold: '', fail: '' };
  vi.stubGlobal('fetch', async (url: string) => {
    const file = url.split('/assets/')[1];
    fetched.push(file);
    if (rule.hold && file.includes(rule.hold)) await new Promise<void>((go) => waiting.push({ file, go }));
    const person = personIn(url);
    const ok = !rule.fail || !file.includes(rule.fail);
    return { ok, status: ok ? 200 : 404, json: async () => ({ model: `moc/${person}.moc`, textures: [`moc/${person}_0.png`, `moc/${person}_1.png`] }), arrayBuffer: async () => new ArrayBuffer(0) };
  });

  const onSkinChange = vi.fn();
  const pet = createLive2d(onSkinChange);
  return {
    pet, handed, scripts, fetched, rule, onSkinChange, saved: () => store.get('kanban-skin'),
    stage: () => stage,
    /** 库把最后交给它的人物画出来 */
    draw: async () => { stage.draw(); await settle(); },
    /** 放行还在等的下载 */
    release: async (part = '') => { for (const w of waiting.splice(0)) if (w.file.includes(part)) w.go(); else waiting.push(w); await settle(); },
    libLoaded: async () => { win.loadlive2d = loadlive2d; scripts.at(-1)!.onload(); await settle(); },
    libFailed: async () => { scripts.at(-1)!.onerror(); await settle(); },
  };
}
const personIn = (url: string) => /model-(\w+)@/.exec(url)![1];

afterEach(() => vi.unstubAllGlobals());

describe('点击时就定下要谁', () => {
  it('名字、存的设置、换装的下一个，都不等下载', () => {
    const p = boot({ libReady: false });
    p.pet.start();
    p.pet.nextSkin();
    expect([p.pet.name(), p.saved()]).toEqual(['shizuku', 'shizuku']);
    p.pet.nextSkin();
    p.pet.refresh();
    expect([p.pet.name(), p.saved()]).toEqual(['miku', 'miku']);
    expect(p.onSkinChange).toHaveBeenCalledTimes(4);
    expect(p.handed).toEqual([]);
  });

  it('下一个从存着的那个往后数，最后一个之后回到第一个；存着不认识的按第一个算', () => {
    for (const [saved, next] of [['miku', 'z16'], ['chitose', 'koharu'], ['nope', 'shizuku']]) {
      const p = boot({ saved, libReady: false });
      p.pet.nextSkin();
      expect(p.pet.name()).toBe(next);
    }
  });

  it('库下载期间点了几次，库好了以后只显示最后那个', async () => {
    const p = boot({ libReady: false });
    p.pet.start();
    p.pet.nextSkin();
    p.pet.nextSkin();
    p.pet.refresh();
    await settle();
    await p.libLoaded();
    expect(p.handed).toEqual(['miku']);
    expect(p.scripts).toHaveLength(1);
  });

  it('点击后画布马上换成空的', async () => {
    const p = boot();
    p.pet.start();
    await settle();
    const before = p.stage();
    p.pet.refresh();
    expect(p.stage()).not.toBe(before);
    expect(p.stage()).toMatchObject({ id: 'live2d-container', className: 'model-stage is-visible', width: 300, height: 400 });
  });
});

describe('先下载好，再一个一个交给库', () => {
  it('model.json、模型和每一张贴图都下载好了才交', async () => {
    const p = boot();
    p.rule.hold = 'koharu';
    p.pet.start();
    for (const part of ['koharu.model.json', 'koharu.moc', 'koharu_0.png']) {
      await settle();
      await p.release(part);
      expect(p.handed, part).toEqual([]);
    }
    await p.release('koharu_1.png');
    expect(p.handed).toEqual(['koharu']);
    expect(p.fetched).toEqual(['koharu.model.json', 'moc/koharu.moc', 'moc/koharu_0.png', 'moc/koharu_1.png']);
  });

  it('上一个还没画出来，下一个下载好了也先等着；画出来以后再交', async () => {
    const p = boot();
    p.pet.start();
    await settle();
    const first = p.stage();
    p.pet.nextSkin();
    await settle();
    expect(p.handed).toEqual(['koharu']);
    first.draw();
    await settle();
    expect(p.handed).toEqual(['koharu', 'shizuku']);
  });

  it('等的时候又点了：只交最后一次点的，中间的丢掉', async () => {
    const p = boot();
    p.pet.start();
    await settle();
    const first = p.stage();
    p.pet.nextSkin();
    await settle();
    p.pet.nextSkin();
    await settle();
    first.draw();
    await settle();
    expect(p.handed).toEqual(['koharu', 'miku']);
  });

  it('先点的后下载好，也不会盖掉后点的', async () => {
    const p = boot();
    p.pet.start();
    await settle();
    await p.draw();
    p.rule.hold = 'shizuku_0';
    p.pet.nextSkin();
    await settle();
    p.pet.nextSkin();
    await settle();
    await p.draw();
    await p.release();
    expect(p.handed).toEqual(['koharu', 'miku']);
  });

  it('判断画没画出来，不影响库自己画', async () => {
    const p = boot();
    p.pet.start();
    await settle();
    const gl = p.stage().getContext()!;
    gl.drawElements();
    gl.drawElements();
    p.pet.refresh();
    await settle();
    expect(p.handed).toEqual(['koharu', 'koharu']);
    expect(gl.drawElements).toHaveBeenCalledTimes(2);
  });

  it('浏览器不支持 WebGL：不交给库，再点也不报错', async () => {
    const p = boot({ webgl: false });
    p.pet.start();
    await settle();
    p.pet.nextSkin();
    await settle();
    expect(p.handed).toEqual([]);
    expect(p.pet.name()).toBe('shizuku');
  });
});

describe('下载失败', () => {
  it('有一个文件失败就不交给库；再点会重新下载，能显示', async () => {
    for (const fail of ['shizuku.model.json', 'shizuku.moc', 'shizuku_1.png']) {
      const p = boot();
      p.pet.start();
      await settle();
      await p.draw();
      p.rule.fail = fail;
      p.pet.nextSkin();
      await settle();
      expect(p.handed, fail).toEqual(['koharu']);
      expect(p.pet.name()).toBe('shizuku');
      p.rule.fail = '';
      p.pet.refresh();
      await settle();
      expect(p.handed, fail).toEqual(['koharu', 'shizuku']);
    }
  });

  it('库失败后再点，重新下载库，显示最后点的那个', async () => {
    const p = boot({ libReady: false });
    p.pet.start();
    p.pet.nextSkin();
    await settle();
    await p.libFailed();
    p.pet.refresh();
    expect(p.scripts).toHaveLength(2);
    await settle();
    await p.libLoaded();
    expect(p.handed).toEqual(['shizuku']);
  });
});

describe('start()：打开页面、切回看板娘、收起后再打开', () => {
  it('下载期间和显示以后，再调用都不重新加载', async () => {
    const p = boot({ libReady: false });
    p.pet.start();
    p.pet.start();
    await settle();
    await p.libLoaded();
    await p.draw();
    p.pet.start();
    await settle();
    expect(p.handed).toEqual(['koharu']);
    expect(p.onSkinChange).toHaveBeenCalledTimes(1);
  });

  it('最后一次下载失败了，再调用会重试；失败的是更早的那次，不重试', async () => {
    const p = boot();
    p.rule.fail = 'koharu_0';
    p.pet.start();
    await settle();
    p.rule.fail = '';
    p.pet.start();
    await settle();
    expect(p.handed).toEqual(['koharu']);

    const q = boot();
    q.rule.fail = 'koharu_0';
    q.pet.start();
    q.pet.nextSkin();
    await settle();
    await q.draw();
    q.pet.start();
    await settle();
    expect(q.handed).toEqual(['shizuku']);
  });
});
