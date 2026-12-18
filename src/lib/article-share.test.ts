// REQ-002 · SPEC-2 §3.3 + ISSUE-006 I1：文章分享常量 / URL 单测 + 分享块落位与 rail 结构守卫。

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SHARE_TEXT, SHARE_RESET_MS, buildArticleUrl } from './article-share';

describe('buildArticleUrl：/blog/<postId>/ 带尾斜杠，与 canonical 同源', () => {
  it('字符串 origin 与 URL 对象都能拼出带尾斜杠的原文地址', () => {
    expect(buildArticleUrl('https://blog.zhgyx.dpdns.org', 'hello-world')).toBe(
      'https://blog.zhgyx.dpdns.org/blog/hello-world/'
    );
    expect(buildArticleUrl(new URL('https://blog.zhgyx.dpdns.org'), 'tmux-guide')).toBe(
      'https://blog.zhgyx.dpdns.org/blog/tmux-guide/'
    );
  });

  it('尾斜杠只加一次（不会出现 // 或缺少 /）', () => {
    const url = buildArticleUrl('https://blog.zhgyx.dpdns.org', 'hello-world');
    expect(url.endsWith('/blog/hello-world/')).toBe(true);
    expect(url).not.toContain('/blog/hello-world//');
    expect(url.endsWith('/')).toBe(true);
  });

  it('自检：canonical 形状的 URL 必须与 new URL(path, site) 结果一致', () => {
    const site = new URL('https://blog.zhgyx.dpdns.org');
    expect(buildArticleUrl(site, 'abc')).toBe(new URL('/blog/abc/', site).toString());
  });
});

describe('SHARE_TEXT：三态文案与 SPEC-2 §3.3 逐字一致', () => {
  it('idle / success / error 的 label 与 status', () => {
    expect(SHARE_TEXT.idle).toEqual({ label: '复制链接', status: '把链接发给朋友' });
    expect(SHARE_TEXT.success).toEqual({ label: '已复制', status: '链接已复制，可以去分享了' });
    expect(SHARE_TEXT.error).toEqual({ label: '复制链接', status: '复制失败，请手动复制下方链接' });
  });

  it('文案里不带原型/示意字样；success 自动复位时长为 2600ms', () => {
    for (const state of ['idle', 'success', 'error'] as const) {
      expect(SHARE_TEXT[state].label).not.toContain('示意');
      expect(SHARE_TEXT[state].status).not.toContain('示意');
      expect(SHARE_TEXT[state].status).not.toContain('原型');
      expect(SHARE_TEXT[state].label.length).toBeGreaterThan(0);
      expect(SHARE_TEXT[state].status.length).toBeGreaterThan(0);
    }
    expect(SHARE_RESET_MS).toBe(2600);
    // 自检：error 态 label 与 idle 相同（回退到「复制链接」），status 必须不同
    expect(SHARE_TEXT.error.label).toBe(SHARE_TEXT.idle.label);
    expect(SHARE_TEXT.error.status).not.toBe(SHARE_TEXT.idle.status);
  });
});

// ===== ISSUE-006 I1：分享块挪到目录上方 / 版权声明移除 / rail+inline 双变体结构守卫 =====

const SRC_ROOT = join(import.meta.dirname, '..');
const readSrc = (rel: string): string => readFileSync(join(SRC_ROOT, rel), 'utf-8');

interface ShareStructureFiles {
  shareAstro: string;
  slugAstro: string;
  articleShareTs: string;
  layoutCss: string;
  tocAstro: string;
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/** 返回结构违规说明（空 = 合规）。可喂合成片段做自检。 */
function shareStructureViolations(files: ShareStructureFiles): string[] {
  const bad: string[] = [];
  const { shareAstro, slugAstro, articleShareTs, layoutCss, tocAstro } = files;

  // ① ArticleShare.astro：双 variant、无版权残留、无全局 id、改用 data 钩子
  for (const variant of ['is-rail', 'is-inline']) {
    if (!shareAstro.includes(variant)) bad.push(`ArticleShare.astro 缺少 ${variant} 变体类`);
  }
  if (/copyright|版权声明|COPYRIGHT_|formatCopyright/i.test(shareAstro)) {
    bad.push('ArticleShare.astro 仍残留版权声明相关代码/文案');
  }
  if (/\bid\s*=\s*["'{]/.test(shareAstro) || /\$\{?id\b/.test(shareAstro)) {
    bad.push('ArticleShare.astro 不应写全局 id（用 data 钩子防两份实例冲突）');
  }
  for (const hook of ['data-share-btn', 'data-share-label', 'data-share-status', 'data-share-fallback', 'data-share-input']) {
    if (!shareAstro.includes(hook)) bad.push(`ArticleShare.astro 缺少实例钩子 ${hook}`);
  }
  if (!/data-share-url/.test(shareAstro)) bad.push('ArticleShare.astro 根节点缺 data-share-url');

  // ② [...slug].astro：rail 在 toc slot 的 Fragment 内且位于 <Toc> 前；inline 在 </div>.prose 后、<Comments> 前；无 ArticleEnd
  if (/ArticleEnd/.test(slugAstro)) bad.push('[...slug].astro 仍引用 ArticleEnd');
  if (!/slot="toc"[\s\S]*?<ArticleShare[^>]*variant="rail"[\s\S]*?<Toc\b/.test(slugAstro)) {
    bad.push('[...slug].astro 应在 slot="toc" 内先渲染 <ArticleShare variant="rail"> 再渲染 <Toc>');
  }
  if (!/<Content\s*\/>[\s\S]*?<ArticleShare[^>]*variant="inline"[\s\S]*?<Comments\b/.test(slugAstro)) {
    bad.push('[...slug].astro 应在正文 </Content> 之后、<Comments> 之前渲染 <ArticleShare variant="inline">');
  }
  if (!/slot="toc"[\s\S]{0,80}<ArticleShare/.test(slugAstro)) {
    bad.push('[...slug].astro 的 rail 分享应包在 slot="toc" 的 Fragment 内');
  }

  // ③ article-share.ts：不再导出版权常量/日期格式化
  if (/COPYRIGHT_|COPYRIGHT|formatCopyright/.test(articleShareTs)) {
    bad.push('article-share.ts 仍残留版权声明常量/格式化导出');
  }

  // ④ layout.css：.article-rail sticky rail（top 76 / calc(100vh - 100px) / gap 12）+ ≤1100 隐藏
  const css = stripCssComments(layoutCss);
  const rail = css.match(/\.article-rail\s*\{([^}]*)\}/);
  if (!rail) {
    bad.push('layout.css 缺少 .article-rail 规则');
  } else {
    if (!/position\s*:\s*sticky/.test(rail[1])) bad.push('.article-rail 应 position: sticky');
    if (!/top\s*:\s*76px/.test(rail[1])) bad.push('.article-rail 应 top: 76px');
    if (!/max-height\s*:\s*calc\(\s*100vh\s*-\s*100px\s*\)/.test(rail[1])) bad.push('.article-rail 应 max-height: calc(100vh - 100px)');
    if (!/gap\s*:\s*12px/.test(rail[1])) bad.push('.article-rail 应 gap: 12px');
  }
  if (!/@media\s*\(max-width:\s*1100px\)\s*\{[\s\S]*?\.article-rail\s*\{[^}]*display\s*:\s*none/.test(css)) {
    bad.push('layout.css 的 @media (max-width: 1100px) 应隐藏 .article-rail');
  }

  // ⑤ Toc.astro：.toc 不再自己 sticky（交给 .article-rail），且保留内部滚动
  const tocCss = stripCssComments(tocAstro);
  const tocRule = tocCss.match(/\.toc\s*\{([^}]*)\}/);
  if (!tocRule) {
    bad.push('Toc.astro 缺少 .toc 规则');
  } else {
    if (/position\s*:\s*sticky/.test(tocRule[1])) bad.push('Toc.astro 的 .toc 不应再 position: sticky（交给 .article-rail）');
    if (!/overflow-y\s*:\s*auto/.test(tocRule[1])) bad.push('Toc.astro 的 .toc 应保留 overflow-y: auto（rail 内滚动）');
  }

  return bad;
}

const VALID_SLUG = `
<Fragment slot="toc">
  <ArticleShare post={post} variant="rail" />
  <Toc headings={headings} />
</Fragment>
<div class="prose"><Content /></div>
<ArticleShare post={post} variant="inline" />
<Comments />
`;
const VALID_SHARE = 'is-rail is-inline data-share-btn data-share-label data-share-status data-share-fallback data-share-input data-share-url';
const VALID_SHARE_TS = "export const SHARE_TEXT = {}; export function buildArticleUrl() {}";
const VALID_LAYOUT = `
.article-rail { position: sticky; top: 76px; max-height: calc(100vh - 100px); gap: 12px; }
@media (max-width: 1100px) { .article-rail { display: none; } }
`;
const VALID_TOC = `.toc { position: static; overflow-y: auto; }`;

describe('ISSUE-006 I1 分享块结构守卫（源扫描 + 自检）', () => {
  const files: ShareStructureFiles = {
    shareAstro: readSrc('components/ArticleShare.astro'),
    slugAstro: readSrc('pages/blog/[...slug].astro'),
    articleShareTs: readSrc('lib/article-share.ts'),
    layoutCss: readSrc('styles/layout.css'),
    tocAstro: readSrc('components/Toc.astro'),
  };

  it('自检：合规样例无违规；旧写法（ArticleEnd / 版权残留 / rail 在 Toc 后 / 无 sticky / 目录仍 sticky / 写全局 id）必须判违规', () => {
    expect(shareStructureViolations({ ...files, shareAstro: VALID_SHARE, slugAstro: VALID_SLUG, articleShareTs: VALID_SHARE_TS, layoutCss: VALID_LAYOUT, tocAstro: VALID_TOC })).toEqual([]);

    const oldEnd = shareStructureViolations({ ...files, shareAstro: VALID_SHARE, slugAstro: VALID_SLUG.replace('ArticleShare post={post} variant="inline"', 'ArticleEnd post={post}'), articleShareTs: VALID_SHARE_TS, layoutCss: VALID_LAYOUT, tocAstro: VALID_TOC });
    expect(oldEnd.some((m) => m.includes('ArticleEnd'))).toBe(true);

    const tocBeforeShare = shareStructureViolations({ ...files, shareAstro: VALID_SHARE, slugAstro: VALID_SLUG.replace('<ArticleShare post={post} variant="rail" />\n  <Toc headings={headings} />', '<Toc headings={headings} />\n  <ArticleShare post={post} variant="rail" />'), articleShareTs: VALID_SHARE_TS, layoutCss: VALID_LAYOUT, tocAstro: VALID_TOC });
    expect(tocBeforeShare.some((m) => m.includes('variant="rail"'))).toBe(true);

    const copyrightLeft = shareStructureViolations({ ...files, shareAstro: VALID_SHARE + ' 版权声明 COPYRIGHT_', slugAstro: VALID_SLUG, articleShareTs: VALID_SHARE_TS, layoutCss: VALID_LAYOUT, tocAstro: VALID_TOC });
    expect(copyrightLeft.some((m) => m.includes('版权'))).toBe(true);

    const globalId = shareStructureViolations({ ...files, shareAstro: VALID_SHARE + ' id="copy-link"', slugAstro: VALID_SLUG, articleShareTs: VALID_SHARE_TS, layoutCss: VALID_LAYOUT, tocAstro: VALID_TOC });
    expect(globalId.some((m) => m.includes('全局 id'))).toBe(true);

    const noRailSticky = shareStructureViolations({ ...files, shareAstro: VALID_SHARE, slugAstro: VALID_SLUG, articleShareTs: VALID_SHARE_TS, layoutCss: '.article-rail { position: static; }', tocAstro: VALID_TOC });
    expect(noRailSticky.some((m) => m.includes('sticky'))).toBe(true);

    const tocStillSticky = shareStructureViolations({ ...files, shareAstro: VALID_SHARE, slugAstro: VALID_SLUG, articleShareTs: VALID_SHARE_TS, layoutCss: VALID_LAYOUT, tocAstro: '.toc { position: sticky; top: 76px; overflow-y: auto; }' });
    expect(tocStillSticky.some((m) => m.includes('.toc 不应再 position: sticky'))).toBe(true);

    const tsLeft = shareStructureViolations({ ...files, shareAstro: VALID_SHARE, slugAstro: VALID_SLUG, articleShareTs: VALID_SHARE_TS + ' COPYRIGHT_REPOST_NOTE', layoutCss: VALID_LAYOUT, tocAstro: VALID_TOC });
    expect(tsLeft.some((m) => m.includes('article-share.ts'))).toBe(true);
  });

  it('ArticleEnd.astro 已删除、ArticleShare.astro 存在，且真实源码通过结构守卫', () => {
    expect(existsSync(join(SRC_ROOT, 'components/ArticleEnd.astro')), 'ArticleEnd.astro 应已删除').toBe(false);
    expect(existsSync(join(SRC_ROOT, 'components/ArticleShare.astro')), 'ArticleShare.astro 应存在').toBe(true);
    const violations = shareStructureViolations(files);
    expect(violations, `ISSUE-006 I1 结构守卫未通过：\n- ${violations.join('\n- ')}`).toEqual([]);
    // 正向确认守卫真的看到了关键结构（防空扫）
    expect(files.shareAstro).toContain('is-rail');
    expect(files.shareAstro).toContain('is-inline');
    expect(files.slugAstro).not.toContain('ArticleEnd');
    expect(files.layoutCss).toContain('.article-rail');
  });
});
