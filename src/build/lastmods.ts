import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** 取 frontmatter 里某个日期字段，去掉可能的引号并解析；缺字段或不可解析返回 null */
function pickDate(head: string, key: string): Date | null {
  const m = head.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  if (!m) return null;
  const v = m[1].trim().replace(/^['"]|['"]$/g, '');
  const d = new Date(v);
  return Number.isNaN(d.valueOf()) ? null : d;
}

/**
 * 递归收集 dir 下所有 .md / .mdx 文件路径（与 content.config.ts 里 glob loader
 * 的递归匹配规则一致：子目录里的文章也算）。
 */
function walkMarkdown(dir: string): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkMarkdown(full));
    else if (entry.isFile() && /\.mdx?$/.test(entry.name)) files.push(full);
  }
  return files;
}

/**
 * 从 markdown frontmatter 里读出每篇文章的最后修改时间，供 sitemap 输出 <lastmod>。
 *
 * 为什么不用 astro:content：那个模块只在页面/组件上下文可用，
 * 在 astro.config.mjs 顶层 import 会在构建时直接抛错。这里直接读文件——
 * frontmatter 只是几行 YAML，两个正则足够，不值得为此引入 YAML 解析器。
 *
 * key = `/blog/<id>/`，id 是相对 blogDir 去扩展名的路径（`sub/a.md` → `sub/a`），
 * 与 Astro glob loader 的默认 id 规则一致；draft: true 跳过；
 * updatedDate 优先，否则 pubDate；目录不存在/文件读失败/日期不可解析都跳过。
 */
export function collectLastmods(blogDir: string): Map<string, string> {
  const map = new Map<string, string>();

  for (const file of walkMarkdown(blogDir)) {
    let raw: string;
    try {
      raw = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) continue;
    const head = fm[1];

    // 草稿不进 sitemap，也不用给它日期
    if (/^draft:\s*true\s*$/m.test(head)) continue;

    const date = pickDate(head, 'updatedDate') ?? pickDate(head, 'pubDate');
    if (!date) continue;

    const id = relative(blogDir, file).replace(/\\/g, '/').replace(/\.mdx?$/, '');
    map.set(`/blog/${id}/`, date.toISOString());
  }
  return map;
}
