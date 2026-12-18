import { glob } from 'astro/loaders';
import { defineCollection, z } from 'astro:content';

// 博客文章集合：所有文章放在 src/content/blog/ 下，用 Markdown 或 MDX 写
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    // 分类：一篇文章只属于一个分类，缺省归入「未分类」
    category: z.string().default('未分类'),
    // 封面图可选。不填时列表卡片不渲染封面区，正文占满整张卡——
    // 不做占位兜底，免得没配图的文章白占一块 200px 却不给任何信息。
    cover: z.string().optional(),
    // 置顶：列表页排在最前
    pinned: z.boolean().default(false),
    // 作者精选：在侧栏「作者精选」widget 中列出
    featured: z.boolean().default(false),
    // 系列专栏：同名 series 的文章归为一个系列，按发布日期升序为阅读顺序。
    // 不填则不属于任何系列；文章页顶部显示系列进度，底部导航优先走系列顺序。
    series: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

// 网站动态集合（REQ-002）：新增一条动态 = 在 src/content/activity/ 加一个 .md 文件；
// 页面只读 frontmatter（date / title / description），正文字节不参与渲染，可留空。
const activity = defineCollection({
  loader: glob({ base: './src/content/activity', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    date: z.coerce.date(), // 必填，UTC 日历日（YYYY-MM-DD）
    title: z.string(), // 必填，一句话标题
    description: z.string().optional(), // 可选，一句说明
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog, activity };
