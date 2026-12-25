/// <reference types="astro/client" />

/** 评论区「点阵加载器」实例（src/scripts/dot-loader.js 的 createDotLoader 返回值） */
interface DotLoader {
  el: HTMLElement;
  destroy: () => void;
}

// 挂在 window 上的运行时入口：
// - loadlive2d：本地托管的 Live2D 库 /live2d.min.js（public/ 下）加载后挂上；
// - __createDotLoader：BaseLayout 把 dot-loader.js 的工厂挂出来，给 is:inline 的评论脚本用；
// - __commentsWhenNear：Comments.astro 挂出来的「滚到附近再加载」，给 is:inline 的评论脚本用。
// 都声明成可选：没加载/加载失败时它们就不存在，调用方会先判空。
// 双下划线开头的名字都要登记在这里，用了没登记的，src/layers.test.ts 会报错。
interface Window {
  loadlive2d?: (id: string, modelUrl: string) => void;
  __createDotLoader?: (host: HTMLElement) => DotLoader;
  __commentsWhenNear?: (el: Element, load: () => void) => void;
}
