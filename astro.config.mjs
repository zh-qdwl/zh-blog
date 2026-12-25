// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { collectLastmods } from './src/build/lastmods';
import { rehypeTableWrap } from './src/build/table-wrap';
import { codeTransformers } from './src/build/code-highlight';

// 站点地址用于生成 RSS、站点地图和绝对链接（canonical / og:url）
const SITE = 'https://blog.zhgyx.dpdns.org';

// frontmatter 的 lastmod 提取在 src/build/lastmods.ts（递归遍历 + id 规则对齐 glob loader，可单测）
const lastmods = collectLastmods('./src/content/blog');
const latestOverall = [...lastmods.values()].sort().pop();

// 首页 / 列表 / 归档 的内容随最新文章变化，用最新日期
const AGGREGATE_PATHS = new Set(['/', '/blog/', '/archive/', '/series/', '/categories/', '/tags/']);

export default defineConfig({
  site: SITE,
  integrations: [
    sitemap({
      serialize(item) {
        const path = new URL(item.url).pathname;
        const own = lastmods.get(path);
        if (own) item.lastmod = own;
        else if (AGGREGATE_PATHS.has(path) && latestOverall) item.lastmod = latestOverall;
        return item;
      },
    }),
  ],
  markdown: {
    // 表格包 .table-scroll 横向滚动容器（src/build/table-wrap.ts）
    rehypePlugins: [rehypeTableWrap],
    shikiConfig: {
      // 代码高亮主题：亮色用 github-light，暗色用 github-dark
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      wrap: true,
      // 太浅的文字颜色换成令牌、层级图加标记（src/build/code-highlight.ts，改完它要删 node_modules/.astro 再构建）
      transformers: codeTransformers,
    },
  },
});
