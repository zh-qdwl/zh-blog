// ISSUE-011 守卫：复制失败时不能说「已复制」。
//
// 退回旧办法 document.execCommand('copy') 时，它失败是返回 false，不抛错，
// 只靠 try / catch 接不住。联系卡片和友链代码框各写了一份同样的判断
// （不能抽成共用文件，原因见 ContactCard.astro 的注释），这里防止其中一份改漏或改走样。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FILES = ['ContactCard.astro', 'CopyCode.astro'];
const read = (name: string) => readFileSync(join(import.meta.dirname, name), 'utf-8');

/** 去掉 HTML 注释、块注释和行注释：注释里提到旧写法不算 */
function stripComments(src: string): string {
  return src
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
}

/** 数一数有几处 execCommand('copy') 没看返回值：它单独成句，结果没有赋值、返回或参与判断 */
function ignoredResults(src: string): number {
  const code = stripComments(src);
  return [...code.matchAll(/document\.execCommand\(\s*['"]copy['"]\s*\)/g)].filter((m) => {
    const before = code.slice(0, m.index).trimEnd();
    return before === '' || /[;{})]$/.test(before);
  }).length;
}

/** 失败提示那句话 */
function hintOf(src: string): string | undefined {
  return stripComments(src).match(/\bHINT\s*=\s*(['"`])(.*?)\1/)?.[2];
}

describe('复制失败时不误报（ISSUE-011）', () => {
  it('自检：不看返回值的写法查得出来；赋值、返回、参与判断的不算；注释里的不算', () => {
    expect(ignoredResults("try { document.execCommand('copy'); done(); } catch {}")).toBe(1);
    expect(ignoredResults("ta.select();\n  document.execCommand('copy');")).toBe(1);
    expect(ignoredResults("if (x) document.execCommand('copy');")).toBe(1);

    expect(ignoredResults("ok = document.execCommand('copy');")).toBe(0);
    expect(ignoredResults("return document.execCommand('copy');")).toBe(0);
    expect(ignoredResults("if (!document.execCommand('copy')) fail();")).toBe(0);
    expect(ignoredResults("// document.execCommand('copy');\n/* document.execCommand('copy'); */")).toBe(0);

    expect(hintOf("const HINT = '没成';")).toBe('没成');
    expect(hintOf('没有提示')).toBeUndefined();
  });

  it.each(FILES)('%s 退回旧办法时看了返回值', (name) => {
    const src = read(name);
    // 防空扫：确实用到了旧办法
    expect(stripComments(src)).toContain("document.execCommand('copy')");
    expect(ignoredResults(src)).toBe(0);
  });

  it('两处的失败提示是同一句话', () => {
    const [contact, code] = FILES.map((name) => hintOf(read(name)));
    expect(code).toBe('复制失败，请手动选中上面的文字复制');
    expect(contact).toBe(code);
  });
});
