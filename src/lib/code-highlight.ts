// ISSUE-013：构建时对 Shiki 产出的代码块做两处小改（注册在 astro.config.mjs 的 shikiConfig.transformers）。
//
// 1. 颜色（E3）：主题 github-light / github-dark 里有几种文字颜色太浅，对比度不到 4.5:1。
//    把它们换成 tokens.css 的令牌；主题里合格的颜色不动，底色也不动。
//    换的是行内样式里的色值，所以 base.css 的暗色覆盖规则不用改。
// 2. 层级图（E7）：带 ├── 或 └── 的代码块，折行后就看不出层级，加 data-tree 标记，
//    由 base.css 让它不折行、左右滑动。文章里不用写任何标记。
//
// 【留意】Astro 会缓存渲染好的文章，看不出这个文件里函数的改动。改完这里，
// 本地要先删掉 node_modules/.astro 再构建，否则看到的还是旧结果。

import type { ShikiConfig } from 'astro';

/** 主题里不合格的颜色（小写） → tokens.css 的令牌。亮、暗两套的值写在令牌里 */
const COLOR_TOKENS: Record<string, string> = {
  '#6a737d': '--code-comment', // 两个主题的注释；暗色下只有 3.05:1
  '#e36209': '--code-variable', // github-light 的参数名，3.49:1
  '#ffab70': '--code-variable', // github-dark 的参数名，本来就合格，跟着用同一个令牌
};

/** 把行内样式里点名的几种颜色换成令牌，其余原样 */
export function themedStyle(style: string): string {
  return style.replace(/#[0-9a-f]{6}\b/gi, (hex) => {
    const token = COLOR_TOKENS[hex.toLowerCase()];
    return token ? `var(${token})` : hex;
  });
}

/** 是不是用 ├── / └── 画的层级图 */
export function isTreeDiagram(source: string): boolean {
  return /[├└]──/.test(source);
}

export const codeTransformers: NonNullable<ShikiConfig['transformers']> = [
  {
    name: 'code-colors',
    span(node) {
      const { style } = node.properties;
      if (typeof style === 'string') node.properties.style = themedStyle(style);
    },
  },
  {
    name: 'tree-diagram',
    pre(node) {
      if (isTreeDiagram(this.source)) node.properties['data-tree'] = '';
    },
  },
];
