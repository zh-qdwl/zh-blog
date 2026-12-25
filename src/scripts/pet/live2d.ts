// 看板娘：下载库和人物的文件，一个一个交给库画出来。
//
// 库（public/live2d.min.js）里记「还有几张贴图没下完」的计数器是所有人物共用的：两个人物同时下贴图，
// 后来的那个可能永远画不出来；有一张贴图下载失败，之后的也都画不出来，而且不报错（ISSUE-016）。
// 所以我们先把文件下载好，等库画出上一个人物，再交给它下一个；下载失败的不交。库再取这些文件，用的是浏览器缓存。

const KEY_SKIN = 'kanban-skin';
// 桌宠模型清单只此一份，加模型改这里
const MODELS = ['koharu', 'shizuku', 'miku', 'z16', 'haruto', 'tororo', 'izumi', 'tsumiki', 'nico', 'chitose'];
const modelUrl = (m: string) => 'https://cdn.jsdelivr.net/npm/live2d-widget-model-' + m + '@1.0.5/assets/' + m + '.model.json';

type LoadLive2d = NonNullable<Window['loadlive2d']>;

function savedSkin(): string {
  const s = localStorage.getItem(KEY_SKIN);
  return s && MODELS.includes(s) ? s : MODELS[0];
}

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

/** 把人物的模型和贴图下载进浏览器缓存，有一个失败就算失败 */
async function download(url: string): Promise<void> {
  const { model, textures } = (await (await fetchOk(url)).json()) as { model: string; textures: string[] };
  await Promise.all([model, ...textures].map(async (file) => (await fetchOk(new URL(file, url).href)).arrayBuffer()));
}

/** 库没有「画出来了」的通知，画布上第一次 drawElements 就是 */
function firstDraw(gl: WebGLRenderingContext): Promise<void> {
  const draw = gl.drawElements;
  return new Promise((resolve) => {
    gl.drawElements = (...args) => {
      gl.drawElements = draw;
      draw.apply(gl, args);
      resolve();
    };
  });
}

/** onSkinChange：定下新人物以后调用，用来更新面板上显示的名字 */
export function createLive2d(onSkinChange: () => void) {
  /** 最后一次点击要的人物，不管下载好没有 */
  let skin = savedSkin();
  let clicks = 0;
  /** 已经在加载或加载好了；最后一次下载失败会改回 false */
  let started = false;
  let lib: Promise<LoadLive2d> | null = null;
  /** 库把上一个人物画出来了 */
  let drawn: Promise<void> = Promise.resolve();

  // 换模型过渡期，库的旧 mousemove 闭包会读一次已清空的模型数据抛 TypeError。
  // 新模型挂载后一切正常，精确静默这个良性错误，避免控制台噪音。
  window.addEventListener('error', (ev: ErrorEvent) => {
    const st = (ev.error && ev.error.stack) || '';
    if (st.includes('hitTestSimpleCustom') || st.includes('live2d.min.js')) ev.preventDefault();
  });

  function loadLib(): Promise<LoadLive2d> {
    lib ??= new Promise((resolve, reject) => {
      const fail = () => {
        lib = null; // 下次点击重新下载
        reject(new Error('live2d.min.js'));
      };
      if (window.loadlive2d) { resolve(window.loadlive2d); return; }
      const s = document.createElement('script');
      // 本地托管，不走 CDN：上游 master 随时会改 loadlive2d 用法，
      // 无版本号引用等于把线上稳定性押在别人一次 push 上；也少一个跨域往返。
      s.src = '/live2d.min.js';
      s.onload = () => (window.loadlive2d ? resolve(window.loadlive2d) : fail());
      s.onerror = fail;
      document.head.appendChild(s);
    });
    return lib;
  }

  async function show(next: string): Promise<void> {
    const old = document.getElementById('live2d-container');
    if (!old) return;
    const click = ++clicks;
    started = true;
    skin = next;
    localStorage.setItem(KEY_SKIN, skin);
    // 整体替换 canvas：左下角马上变空，旧人物还没画完的也留在旧画布上。
    const canvas = document.createElement('canvas');
    canvas.id = 'live2d-container';
    canvas.className = 'model-stage is-visible';
    canvas.width = 300;
    canvas.height = 400;
    old.replaceWith(canvas);
    onSkinChange();

    let load: LoadLive2d;
    try {
      [load] = await Promise.all([loadLib(), download(modelUrl(next))]);
    } catch {
      if (click === clicks) started = false;
      return;
    }
    await drawn;
    if (click !== clicks) return; // 等的时候又点了，只显示最后一次点的
    const gl = canvas.getContext('webgl');
    if (!gl) return; // 浏览器不支持 WebGL
    drawn = firstDraw(gl);
    load(canvas.id, modelUrl(next));
  }

  return {
    /** 打开页面、切回看板娘、收起后再打开时调用；已经加载过就什么都不做 */
    start() {
      if (!started) void show(skin);
    },
    refresh: () => void show(skin),
    nextSkin: () => void show(MODELS[(MODELS.indexOf(skin) + 1) % MODELS.length]),
    /** 当前这个人物的名字，不用等下载 */
    name: () => skin,
  };
}
