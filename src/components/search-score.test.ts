// ISSUE-013 E1：搜索输入几个词时，按空格拆开，每个词都命中的文章才列出来。
//
// 打分函数写在 SearchPanel.astro 的 is:inline 脚本里（没法 import），这里取出源码来跑，只看行为。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Post = { title: string; tags: string[]; category: string; description: string; text: string };
type Score = (post: Post, q: string) => number;

/** 按花括号配对取出某个函数的完整源码 */
function functionSource(src: string, name: string): string {
  const start = src.indexOf(`function ${name}(`);
  if (start === -1) throw new Error(`SearchPanel.astro 里没有 function ${name}`);
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`${name} 的花括号没有配对`);
}

function load(): { score: Score; scoreWord: Score } {
  const src = readFileSync(join(import.meta.dirname, 'SearchPanel.astro'), 'utf-8');
  const code = `${functionSource(src, 'scoreWord')}\n${functionSource(src, 'score')}\nreturn { score, scoreWord };`;
  return new Function(code)() as { score: Score; scoreWord: Score };
}

const TMUX: Post = {
  title: 'tmux 实用指南：会话、窗口与窗格',
  tags: ['tmux', 'Linux', '教程'],
  category: '教程',
  description: '从四层模型入手，把常用命令串成一条线',
  text: '会话里可以开很多窗口',
};
const DEPLOY: Post = {
  title: '把博客部署到 Cloudflare Pages',
  tags: ['部署', 'Cloudflare'],
  category: '部署',
  description: 'GitHub 连接 Cloudflare Pages，推送即自动上线',
  text: '构建命令 npm run build',
};

describe('搜索打分（ISSUE-013 E1）', () => {
  it('两个词都命中：列出来，得分是两个词相加，先后顺序不影响', () => {
    const { score, scoreWord } = load();
    const sum = scoreWord(TMUX, '会话') + scoreWord(TMUX, '窗口');
    expect(scoreWord(TMUX, '会话')).toBeGreaterThan(0);
    expect(score(TMUX, '会话 窗口')).toBe(sum);
    expect(score(TMUX, '窗口 会话')).toBe(sum);
    expect(score(DEPLOY, 'cloudflare 部署')).toBeGreaterThan(0);
  });

  it('有一个词没命中：不列出来', () => {
    const { score } = load();
    expect(score(TMUX, '窗口 不存在的词')).toBe(0);
    expect(score(DEPLOY, '会话 部署')).toBe(0);
  });

  it('全角空格、连续几个空格也按空格拆', () => {
    const { score } = load();
    const want = score(TMUX, '会话 窗口');
    expect(score(TMUX, '会话\u3000窗口')).toBe(want);
    expect(score(TMUX, '会话  \u3000 窗口')).toBe(want);
  });

  it('只输一个词：得分和原来的算法一样', () => {
    const { score, scoreWord } = load();
    // 标题 10、标签 5、分类 5、简介 3、正文 1
    expect(score(TMUX, 'tmux')).toBe(15);
    expect(score(TMUX, '教程')).toBe(10);
    expect(score(TMUX, '窗口')).toBe(11);
    expect(score(DEPLOY, 'cloudflare')).toBe(18);
    expect(score(DEPLOY, '没有的词')).toBe(0);
    for (const q of ['tmux', '教程', '窗口', 'npm']) expect(score(TMUX, q)).toBe(scoreWord(TMUX, q));
  });

  it('照着标题整句输入，仍然找得到', () => {
    const { score } = load();
    expect(score(TMUX, 'tmux 实用指南')).toBeGreaterThan(0);
    expect(score(DEPLOY, '把博客部署到 cloudflare pages')).toBeGreaterThan(0);
  });
});
