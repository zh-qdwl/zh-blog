/**
 * 代码一键复制（REQ-003 · SPEC-3 §3.1）
 *
 * 给正文里每段代码插一个「复制」按钮。按钮只由脚本插入，不写进 HTML：
 * 没有 JavaScript 时就不会出现点了没反应的按钮。样式在 base.css 的 .code-copy。
 */
import {
  CODE_COPY_HINT,
  CODE_COPY_LABEL,
  CODE_COPY_RESET_MS,
  codeCopyAnnouncement,
  codeCopyAriaLabel,
  type CodeCopyState,
} from '../lib/code-copy';

const ICONS =
  '<svg class="i-copy" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15V6a2 2 0 0 1 2-2h9"></path></svg>' +
  '<svg class="i-done" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>' +
  '<svg class="i-retry" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3"></path><path d="M20 5v6h-6"></path></svg>';

export function mountCodeCopy(article: HTMLElement): void {
  const blocks = article.querySelectorAll<HTMLElement>('pre > code');
  if (!blocks.length) return;

  const announce = createAnnouncer(article);
  blocks.forEach((code, i) => mountButton(code, i + 1, announce));
}

/** 读屏播报区。放在正文外面：.prose 的直接子元素会被改成 position: relative，盖掉 .sr-only */
function createAnnouncer(article: HTMLElement): (text: string) => void {
  const live = document.createElement('div');
  live.className = 'sr-only';
  live.setAttribute('role', 'status');
  article.after(live);
  return (text) => {
    // 先清空再写入，连续两次同样的话也会各播一次
    live.textContent = '';
    window.setTimeout(() => {
      live.textContent = text;
    }, 30);
  };
}

function mountButton(code: HTMLElement, n: number, announce: (text: string) => void): void {
  const pre = code.parentElement!;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'code-copy';
  btn.innerHTML = ICONS;
  // 文字直接放文本节点，不包 span：暗色主题会强制改写 .astro-code span 的颜色
  const label = document.createTextNode('');
  btn.append(label);

  let resetTimer = 0;
  let hint: HTMLElement | null = null;

  const setState = (state: CodeCopyState) => {
    btn.dataset.copyState = state;
    label.data = CODE_COPY_LABEL[state];
    btn.setAttribute('aria-label', codeCopyAriaLabel(state, n));
  };

  const onSuccess = () => {
    setState('success');
    hint?.remove();
    hint = null;
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => setState('idle'), CODE_COPY_RESET_MS);
  };

  // 失败不自动复位：提示留着，再点就是重试。顺手选中这段代码，读者按一次系统复制即可
  const onError = () => {
    setState('error');
    if (!hint) {
      hint = document.createElement('p');
      hint.className = 'code-copy-hint';
      hint.textContent = CODE_COPY_HINT;
      pre.after(hint);
    }
    window.getSelection()?.selectAllChildren(code);
  };

  btn.addEventListener('click', async () => {
    window.clearTimeout(resetTimer);
    let copied = true;
    try {
      // 浏览器不支持时 navigator.clipboard 是 undefined，这里抛错，同样算失败
      await navigator.clipboard.writeText(code.textContent ?? '');
    } catch {
      copied = false;
    }
    if (copied) onSuccess();
    else onError();
    announce(codeCopyAnnouncement(copied ? 'success' : 'error', n));
  });

  setState('idle');
  pre.prepend(btn);
}
