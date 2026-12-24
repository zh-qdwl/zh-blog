import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectLastmods } from './lastmods';

/** 造一个临时博客目录，写入给定文件（相对路径 → 内容），返回目录路径 */
function makeBlogDir(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'lastmods-test-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = join(dir, rel);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, content, 'utf8');
  }
  return dir;
}

const post = (frontmatter: string) => `---\n${frontmatter}\n---\n\n正文\n`;

describe('collectLastmods', () => {
  it('顶层文章 → /blog/<文件名>/，值是 ISO 字符串', () => {
    const dir = makeBlogDir({
      'foo.md': post("title: Foo\npubDate: 2024-01-02"),
    });
    try {
      const map = collectLastmods(dir);
      expect([...map.keys()]).toEqual(['/blog/foo/']);
      expect(map.get('/blog/foo/')).toBe(new Date('2024-01-02').toISOString());
      // 自检：key 里没有混进顶层目录前缀，也没有留着 .md
      expect(map.has('/blog/foo.md/')).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('子目录文章递归扫描，id = 相对路径去扩展名 → /blog/foo/bar/', () => {
    // 旧实现（readdirSync 只看顶层）会漏掉这一篇，这条用例在旧实现上必红
    const dir = makeBlogDir({
      'foo/bar.md': post('title: Bar\npubDate: 2024-02-03'),
    });
    try {
      const map = collectLastmods(dir);
      expect([...map.keys()]).toEqual(['/blog/foo/bar/']);
      expect(map.has('/blog/bar/')).toBe(false);
      expect(map.has('/blog/foo/')).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('深层子目录 + .mdx 同样递归纳入', () => {
    const dir = makeBlogDir({
      'a/b/c.mdx': post('title: C\npubDate: 2024-03-04'),
    });
    try {
      expect([...collectLastmods(dir).keys()]).toEqual(['/blog/a/b/c/']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('draft: true 排除', () => {
    const dir = makeBlogDir({
      'pub.md': post('title: Pub\npubDate: 2024-01-01'),
      'hidden/secret.md': post('title: Secret\npubDate: 2024-01-02\ndraft: true'),
    });
    try {
      const map = collectLastmods(dir);
      expect([...map.keys()]).toEqual(['/blog/pub/']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('updatedDate 胜 pubDate', () => {
    const dir = makeBlogDir({
      'post.md': post('title: Post\npubDate: 2024-01-01\nupdatedDate: 2024-05-06'),
    });
    try {
      expect(collectLastmods(dir).get('/blog/post/')).toBe(new Date('2024-05-06').toISOString());
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('带引号的日期同样解析（单引号 / 双引号）', () => {
    const dir = makeBlogDir({
      'single.md': post("title: S\npubDate: '2024-06-01'"),
      'double.md': post('title: D\npubDate: "2024-06-02"'),
    });
    try {
      const map = collectLastmods(dir);
      expect(map.get('/blog/single/')).toBe(new Date('2024-06-01').toISOString());
      expect(map.get('/blog/double/')).toBe(new Date('2024-06-02').toISOString());
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('无日期 / 日期不可解析 / 无 frontmatter 的条目排除', () => {
    const dir = makeBlogDir({
      'nodate.md': post('title: No date'),
      'bad.md': post('title: Bad\npubDate: not-a-date'),
      'plain.md': '# 没有 frontmatter\n',
      'ok.md': post('title: Ok\npubDate: 2024-07-08'),
    });
    try {
      expect([...collectLastmods(dir).keys()]).toEqual(['/blog/ok/']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('目录不存在返回空 Map', () => {
    const map = collectLastmods(join(tmpdir(), 'lastmods-no-such-dir-' + process.pid));
    expect(map).toBeInstanceOf(Map);
    expect(map.size).toBe(0);
  });
});
