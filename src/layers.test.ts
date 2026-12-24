// 分层检查（ISSUE-014 · SPEC-7）：谁能引用谁，写在下面的 LAYERS 里；不该有的引用会在这里报错，并指出文件名。
// README「代码分层」是同一份规则的说明，改这里要一起改那里。
//
// 查哪些：src/ 下的 .ts、.js、.mjs、.astro 和 astro.config.mjs。单测不查，但别的文件不能引用单测。
// .astro 把开头的代码和每段打包脚本分开查；is:inline 的脚本不能引用别的文件，跳过。
// 查不到的：
//   - import.meta.glob。现在只有 PlaceList.astro 读照片、引擎读音效在用；
//   - new URL('…', import.meta.url)、.astro 模板里直接写的 import()、--- 前面有注释的 .astro 文件。现有代码里都没有。

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { join, posix } from 'node:path';
import ts from 'typescript';

/* ---------- 规则 ---------- */

const LAYERS: { name: string; at: RegExp; may: string[] }[] = [
  { name: '配置与内容', at: /^src\/(consts\.ts$|data\/)/, may: ['配置与内容'] },
  { name: 'lib', at: /^src\/lib\//, may: ['配置与内容', 'lib'] },
  { name: 'build', at: /^src\/build\//, may: ['lib', 'build'] },
  { name: 'scripts', at: /^src\/scripts\//, may: ['lib', 'scripts'] },
  { name: 'components', at: /^src\/components\//, may: ['配置与内容', 'lib', 'scripts', 'components'] },
  { name: 'layouts', at: /^src\/layouts\//, may: ['配置与内容', 'lib', 'scripts', 'components', 'layouts', 'styles'] },
  { name: 'pages', at: /^src\/pages\//, may: ['配置与内容', 'lib', 'scripts', 'components', 'layouts'] },
  { name: 'styles', at: /^src\/styles\//, may: ['styles'] },
  { name: 'vendor', at: /^src\/vendor\//, may: ['vendor'] },
  { name: 'astro.config.mjs', at: /^astro\.config\.mjs$/, may: ['build'] },
  { name: 'content.config.ts', at: /^src\/content\.config\.ts$/, may: [] },
];

/** .astro 里的打包脚本在浏览器里运行，和 src/scripts/ 一样只能引用这两层 */
const BUNDLED_SCRIPT_MAY = ['lib', 'scripts'];

/** 只有 build 能用 node: 模块；astro:content 只有下面写了名字的文件能用 */
const NODE_LAYER = 'build';

/** 例外：逐个写文件名和原因。用不着了要删掉，下面有单测盯着 */
const EXCEPTIONS: { file: string; may: 'astro:content' | 'vendor'; names?: string[]; why: string }[] = [
  { file: 'src/content.config.ts', may: 'astro:content', why: '定义内容集合' },
  { file: 'src/lib/posts.ts', may: 'astro:content', why: '读取文章' },
  { file: 'src/lib/activity.ts', may: 'astro:content', why: '读取网站动态' },
  { file: 'src/pages/blog/[...slug].astro', may: 'astro:content', names: ['render'], why: '把文章渲染成网页' },
  { file: 'src/scripts/pet/kuro.ts', may: 'vendor', why: '选中打字猫才下载引擎' },
];

/** 两段打包脚本共用一个文件，Astro 会把它们从页面里拆成外部 .js，脚本就要晚一步才运行
 *  （ISSUE-011 就是这样让友链页的加载动画消失的）。确认过没有影响的才登记在这里 */
const SHARED_BY_SCRIPTS = ['src/lib/article-share.ts'];

/* ---------- 检查 ---------- */

type Files = Record<string, string>;
type Section = { script: boolean; code: string };

const layerOf = (file: string) => LAYERS.find((l) => l.at.test(file));
const isTest = (file: string) => /\.test\.ts$/.test(file);
const isLocal = (spec: string) => /^(\.{1,2})?(\/|$)/.test(spec);
const allowed = (file: string, may: string) => EXCEPTIONS.find((e) => e.file === file && e.may === may);

const parse = (code: string) => ts.createSourceFile('x.ts', code, ts.ScriptTarget.Latest, true);

/** 一段代码引用了什么：静态引用、动态 import()、typeof import() 都算。
 *  不用 ts.preProcessFile：它漏掉 export * as x from，代码里有带反引号的正则时，后面的引用也全漏 */
function refsOf(code: string): string[] {
  const out = new Set<string>();
  const visit = (n: ts.Node): void => {
    let from: ts.Node | undefined;
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) from = n.moduleSpecifier;
    else if (ts.isExternalModuleReference(n)) from = n.expression;
    else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument)) from = n.argument.literal;
    else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || n.expression.getText() === 'require')) from = n.arguments[0];
    // 拼出来的路径没法查，把原文交给 check 报错
    if (from) out.add(ts.isStringLiteralLike(from) ? from.text : from.getText());
    ts.forEachChild(n, visit);
  };
  visit(parse(code));
  return [...out];
}

/** 转成浏览器里运行的 JS：import type 会消失，别的引用都留着（和本仓的 verbatimModuleSyntax 一致） */
function toJs(code: string): string {
  const compilerOptions = { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true };
  return ts.transpileModule(code, { compilerOptions }).outputText;
}

/** 静态引用了什么，不含 import()：打包时会直接并进这个文件 */
function staticRefsOf(code: string): string[] {
  return parse(toJs(code)).statements.flatMap((s) => ((ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) && s.moduleSpecifier ? [(s.moduleSpecifier as ts.StringLiteral).text] : []));
}

/** 从某个包里引用了哪些名字；整包引用、默认引用记作 * */
function namesFrom(code: string, spec: string): string[] {
  return parse(code).statements.flatMap((s) => {
    if (!ts.isImportDeclaration(s) || (s.moduleSpecifier as ts.StringLiteral).text !== spec) return [];
    const named = s.importClause?.namedBindings;
    if (s.importClause?.name || !named || !ts.isNamedImports(named)) return ['*'];
    return named.elements.map((e) => (e.propertyName ?? e.name).text);
  });
}

/** 打包脚本的 src 指向哪个文件。除了 src 以外还有别的属性（is:inline、type…），Astro 就不打包 */
const bundledSrc = (attrs: string) => /^src\s*=\s*(["'])(.*?)\1\s*\/?$/.exec(attrs)?.[2];

/** 标签的 > 在哪。属性值里的 > 不算，例如 set:html={a > b} */
function tagEnd(src: string, from: number): number {
  let depth = 0;
  let quote = '';
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === '>' && depth === 0) return i;
  }
  return src.length;
}

/** 把一个文件拆成要检查的几段 */
function sectionsOf(file: string, src: string): Section[] {
  if (!file.endsWith('.astro')) return [{ script: false, code: src }];
  const head = /^\s*---\r?\n([\s\S]*?)\r?\n---/.exec(src);
  const out: Section[] = head ? [{ script: false, code: head[1] }] : [];
  // 样式和注释里也会提到 <script>，整段跳过
  const re = /<!--|\{\/\*|<(style|script)\b/g;
  re.lastIndex = head ? head[0].length : 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    let close = m[0] === '<!--' ? '-->' : '*/';
    let bodyAt = re.lastIndex;
    let attrs = '';
    if (m[1]) {
      const gt = tagEnd(src, re.lastIndex);
      attrs = src.slice(re.lastIndex, gt).trim();
      re.lastIndex = bodyAt = gt + 1;
      const from = m[1] === 'script' && bundledSrc(attrs);
      if (from) out.push({ script: true, code: `import ${JSON.stringify(from)};` });
      if (attrs.endsWith('/')) continue; // 自闭合，没有正文，别把后面真正的脚本吞掉
      close = `</${m[1]}>`;
    }
    const end = src.indexOf(close, bodyAt);
    if (end === -1) break;
    re.lastIndex = end + close.length;
    if (m[1] === 'script' && !attrs) out.push({ script: true, code: src.slice(bodyAt, end) });
  }
  return out;
}

/** 相对路径指向哪个文件；找不到返回 null。逐字比较，大小写也要一致（Cloudflare 的构建机区分大小写） */
function resolve(from: string, spec: string, known: Set<string>): string | null {
  const path = spec.replace(/\?.*$/, '');
  const base = path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(from), path);
  return ['', '.ts', '.js', '.mjs', '/index.ts', '/index.js'].map((ext) => base + ext).find((p) => known.has(p)) ?? null;
}

/** 找循环引用，返回「a → b → a」 */
function cyclesIn(edges: Map<string, string[]>): string[] {
  const out: string[] = [];
  const done = new Set<string>();
  const walk = (file: string, trail: string[]) => {
    if (trail.includes(file)) out.push([...trail.slice(trail.indexOf(file)), file].join(' → '));
    if (trail.includes(file) || done.has(file)) return;
    for (const next of edges.get(file) ?? []) walk(next, [...trail, file]);
    done.add(file);
  };
  for (const file of edges.keys()) walk(file, []);
  return out;
}

/**
 * 检查一组文件，返回问题列表（空 = 没问题）。
 * files：要检查的代码，加上 src/env.d.ts；others：只用来判断在不在的文件；packages：package.json 里装了的包。
 */
function check(files: Files, others: string[] = [], packages: string[] = ['astro']): string[] {
  const bad: string[] = [];
  const known = new Set([...Object.keys(files), ...others]);
  const registered = new Set([...(files['src/env.d.ts'] ?? '').matchAll(/\b(__\w+)\??\s*:/g)].map((m) => m[1]));
  const edges = new Map<string, string[]>();
  const usedBy = new Map<string, string[]>();

  for (const [file, src] of Object.entries(files)) {
    if (file.endsWith('.d.ts') || isTest(file)) continue;
    const layer = layerOf(file);
    if (!layer) {
      bad.push(`${file} 不属于任何一层：放进现有的目录，或者在 src/layers.test.ts 的 LAYERS 里加一层`);
      continue;
    }
    const sections = sectionsOf(file, src);

    for (const { script, code } of sections) {
      const may = script ? BUNDLED_SCRIPT_MAY : layer.may;
      const who = script ? `${file} 的打包脚本` : file;
      for (const spec of refsOf(code)) {
        if (!isLocal(spec)) {
          if (isBuiltin(spec)) {
            if (layer.name !== NODE_LAYER) bad.push(`${who} 引用了 ${spec}：只有 src/build/ 能用 node: 模块`);
          } else if (spec === 'astro:content') {
            const ok = allowed(file, 'astro:content');
            const extra = ok?.names ? namesFrom(code, spec).filter((n) => !ok.names!.includes(n)) : [];
            if (!ok) bad.push(`${who} 引用了 astro:content：读取内容集合只在 src/lib/posts.ts、src/lib/activity.ts`);
            else if (extra.length) bad.push(`${who} 从 astro:content 引用了 ${extra.join('、')}：这里只能用 ${ok.names!.join('、')}`);
          } else if (!spec.startsWith('astro:') && !packages.some((p) => spec === p || spec.startsWith(`${p}/`))) {
            bad.push(`${who} 引用了 ${spec}：不是文件，package.json 里也没有这个包（拼出来的路径没法查，请直接写明）`);
          }
          continue;
        }
        const target = resolve(file, spec, known);
        if (!target) {
          bad.push(`${who} 引用了不存在的文件 ${spec}（大小写也要一致）`);
          continue;
        }
        if (isTest(target)) bad.push(`${who} 引用了单测 ${target}`);
        if (layer.name !== 'vendor') edges.set(file, [...(edges.get(file) ?? []), target]);
        if (target.startsWith('src/assets/')) continue; // 图片之类的资源，不是代码，不分层
        const to = layerOf(target)?.name;
        if (to && may.includes(to)) continue;
        if (to === 'vendor' && allowed(file, 'vendor')) {
          if (staticRefsOf(code).includes(spec)) bad.push(`${who} 静态引用了 ${target}：引擎只能用 import() 引用，否则打开任何一页都会下载`);
          continue;
        }
        bad.push(`${who} 引用了 ${target}：这里只能引用 ${may.join('、') || 'Astro 自己的包'}`);
      }
    }

    // 每段打包脚本最终会用到哪些文件
    sections.filter((s) => s.script).forEach(({ code }, i) => {
      const seen = new Set<string>();
      const follow = (from: string, text: string) => {
        for (const spec of refsOf(toJs(text)).filter(isLocal)) {
          const target = resolve(from, spec, known);
          if (!target || seen.has(target)) continue;
          seen.add(target);
          if (target in files) follow(target, files[target]);
        }
      };
      follow(file, code);
      for (const target of seen) usedBy.set(target, [...(usedBy.get(target) ?? []), `${file} 的第 ${i + 1} 段打包脚本`]);
    });

    if (layer.name !== 'vendor') {
      // 取到 window 的写法太多，认不全，所以凡是双下划线开头的名字都要登记
      for (const name of new Set(src.match(/(?<![\w$])__[a-zA-Z]\w*/g))) {
        if (!registered.has(name)) bad.push(`${file} 用了 ${name}：没有登记在 src/env.d.ts 的 Window 里（双下划线开头的名字只给 window 用）`);
      }
    }
  }

  for (const cycle of cyclesIn(edges)) bad.push(`循环引用：${cycle}`);
  for (const [target, users] of usedBy) {
    if (users.length > 1 && !SHARED_BY_SCRIPTS.includes(target)) {
      bad.push(`${users.join('、')} 共用了 ${target}：Astro 会把它们拆成外部 .js，运行得更晚。确认没有影响，再登记到 SHARED_BY_SCRIPTS`);
    }
  }
  return bad;
}

/* ---------- 读真实的文件 ---------- */

const ROOT = join(import.meta.dirname, '..');
const read = (file: string) => readFileSync(join(ROOT, file), 'utf-8');

function walk(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const path = `${dir}/${e.name}`;
    return e.isDirectory() ? walk(path) : [path];
  });
}

const ALL = ['astro.config.mjs', ...walk('src')];
const REAL: Files = Object.fromEntries(ALL.filter((f) => /\.(ts|js|mjs|astro)$/.test(f) && !isTest(f)).map((f) => [f, read(f)]));
const PKG = JSON.parse(read('package.json')) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };

/* ---------- 单测 ---------- */

/** 造几个文件来检查，不碰真实文件。空文件只是占位，让引用找得到 */
const only = (files: Files, wants: string | RegExp) => {
  const bad = check(files);
  expect(bad, `应当只报一条：\n${bad.join('\n')}`).toHaveLength(1);
  expect(bad[0]).toMatch(wants);
};

describe('分层检查：自检（造出来的代码，每一种都要报错并指出文件名）', () => {
  it('没有问题的写法不误报', () => {
    expect(
      check(
        {
          'src/consts.ts': "import type { A } from './data/a';",
          'src/data/a.ts': 'export type A = 1;',
          'src/lib/calc.ts': "import { SITE } from '../consts';",
          'src/lib/posts.ts': "import { getCollection } from 'astro:content'; import './calc';",
          'src/build/plugin.ts': "import { join } from 'node:path'; import '../lib/calc';",
          'src/scripts/a.ts': "import '../lib/calc';",
          'src/components/Card.astro': "---\nimport { SITE } from '../consts';\nimport img from '../assets/a.png';\n---\n<script>\n  import '../scripts/a';\n</script>\n",
          'src/layouts/Base.astro': "---\nimport Card from '../components/Card.astro';\nimport '../styles/global.css';\n---\n",
          'src/pages/index.astro': "---\nimport Base from '../layouts/Base.astro';\nimport raw from '../lib/calc.ts?raw';\n---\n",
          'src/content.config.ts': "import { glob } from 'astro/loaders'; import { defineCollection } from 'astro:content';",
        },
        ['src/styles/global.css', 'src/assets/a.png']
      )
    ).toEqual([]);
  });

  it('lib 引用组件、引用页面、只用 typeof import() 引用 scripts', () => {
    only({ 'src/lib/a.ts': "import Card from '../components/Card.astro';", 'src/components/Card.astro': '' }, /^src\/lib\/a\.ts 引用了 src\/components\/Card\.astro/);
    only({ 'src/lib/a.ts': "import { GET } from '../pages/rss.xml.js';", 'src/pages/rss.xml.js': '' }, /^src\/lib\/a\.ts 引用了 src\/pages\/rss\.xml\.js/);
    only({ 'src/lib/a.ts': "export type T = typeof import('../scripts/b').b;", 'src/scripts/b.ts': '' }, /^src\/lib\/a\.ts 引用了 src\/scripts\/b\.ts/);
  });

  it('scripts 引用 build、引用 consts.ts；没登记的文件引用引擎', () => {
    only({ 'src/scripts/a.ts': "import '../build/b';", 'src/build/b.ts': '' }, /^src\/scripts\/a\.ts 引用了 src\/build\/b\.ts/);
    only({ 'src/scripts/a.ts': "import { SITE } from '../consts';", 'src/consts.ts': '' }, /^src\/scripts\/a\.ts 引用了 src\/consts\.ts/);
    only({ 'src/scripts/pet/a.ts': "const e = () => import('../../vendor/cat/engine');", 'src/vendor/cat/engine.ts': '' }, /^src\/scripts\/pet\/a\.ts 引用了 src\/vendor\/cat\/engine\.ts/);
  });

  it('kuro.ts 只能用 import() 引用引擎：静态引用的，打开任何一页都会下载', () => {
    const kuro = (code: string) => ({ 'src/scripts/pet/kuro.ts': code, 'src/vendor/cat/engine.ts': '' });
    const dynamic = "let t: import('../../vendor/cat/engine').T; const load = () => import('../../vendor/cat/engine');";
    expect(check(kuro(`import type { T } from '../../vendor/cat/engine'; ${dynamic}`))).toEqual([]);
    for (const code of ["import { E } from '../../vendor/cat/engine'; new E();", "import '../../vendor/cat/engine';", "export * from '../../vendor/cat/engine';"]) {
      only(kuro(`${code} ${dynamic}`), /^src\/scripts\/pet\/kuro\.ts 静态引用了 src\/vendor\/cat\/engine\.ts/);
    }
  });

  it('各种引用的写法都认得，前面有带反引号的正则也不漏', () => {
    const card = '../components/Card.astro';
    for (const code of [`import '${card}';`, `export * from '${card}';`, `export * as x from '${card}';`, `export { x } from '${card}';`, `const x = () => import('${card}');`, `import x = require('${card}');`]) {
      only({ 'src/lib/a.ts': code, 'src/components/Card.astro': '' }, /^src\/lib\/a\.ts 引用了 src\/components\/Card\.astro/);
      only({ 'src/lib/a.ts': `const re = /\`/g;\n${code}`, 'src/components/Card.astro': '' }, /^src\/lib\/a\.ts 引用了 src\/components\/Card\.astro/);
    }
    only({ 'src/lib/a.ts': 'const x = (n: string) => import(`../components/${n}.astro`);' }, /^src\/lib\/a\.ts 引用了 .*拼出来的路径/);
  });

  it('组件的打包脚本只能引用 lib 和 scripts，开头的代码照组件的规则', () => {
    const card = "---\nimport { SITE } from '../consts';\n---\n<script>\n  import { SITE } from '../consts';\n</script>\n";
    only({ 'src/components/Card.astro': card, 'src/consts.ts': '' }, /^src\/components\/Card\.astro 的打包脚本 引用了 src\/consts\.ts/);
    for (const tag of ['<script src="../build/b.ts"></script>', '<script src="../build/b.ts" />', "<script src='../build/b.ts'/>"]) {
      only({ 'src/components/Card.astro': tag, 'src/build/b.ts': '' }, /^src\/components\/Card\.astro 的打包脚本 引用了 src\/build\/b\.ts/);
    }
    // 有别的属性就不打包，不查
    expect(check({ 'src/components/Card.astro': '<script is:inline src="/x.js" />\n<script type="module" src="/x.js" />' })).toEqual([]);
  });

  it('不该读内容集合的文件读了；文章页除了 render 还引用别的；build 以外的文件用 node:', () => {
    only({ 'src/lib/a.ts': "import { getCollection } from 'astro:content';" }, /^src\/lib\/a\.ts 引用了 astro:content/);
    only({ 'src/pages/blog/[...slug].astro': "---\nimport { render, getCollection } from 'astro:content';\n---\n" }, /\[\.\.\.slug\]\.astro 从 astro:content 引用了 getCollection/);
    only({ 'src/pages/blog/[...slug].astro': "---\nimport * as c from 'astro:content';\n---\n" }, /\[\.\.\.slug\]\.astro 从 astro:content 引用了 \*/);
    only({ 'src/lib/a.ts': "import { join } from 'node:path';" }, /^src\/lib\/a\.ts 引用了 node:path/);
    only({ 'src/components/Card.astro': "---\nimport fs from 'fs';\n---\n" }, /^src\/components\/Card\.astro 引用了 fs/);
  });

  it('引用了不存在的文件（大小写不对也算）、没装的包、单测', () => {
    only({ 'src/lib/a.ts': "import './nope';" }, /^src\/lib\/a\.ts 引用了不存在的文件 \.\/nope/);
    only({ 'src/lib/a.ts': "import './Calc';", 'src/lib/calc.ts': '' }, /^src\/lib\/a\.ts 引用了不存在的文件 \.\/Calc/);
    only({ 'src/lib/a.ts': "import '@/components/Card.astro';" }, /^src\/lib\/a\.ts 引用了 @\/components\/Card\.astro/);
    only({ 'src/lib/a.ts': "import './b.test';", 'src/lib/b.test.ts': '' }, /^src\/lib\/a\.ts 引用了单测 src\/lib\/b\.test\.ts/);
  });

  it('循环引用；vendor 里面的不管', () => {
    only({ 'src/lib/a.ts': "import './b';", 'src/lib/b.ts': "import './c';", 'src/lib/c.ts': "import './a';" }, '循环引用：src/lib/a.ts → src/lib/b.ts → src/lib/c.ts → src/lib/a.ts');
    expect(check({ 'src/vendor/a.ts': "import './b';", 'src/vendor/b.ts': "import './a';" })).toEqual([]);
  });

  it('没登记的 window.__名字，几种写法都认；登记过的不报', () => {
    const env = { 'src/env.d.ts': 'interface Window { __ok?: () => void; }' };
    for (const use of ['window.__bad = 1', "window['__bad']", '(window as any).__bad()', 'globalThis.__bad', 'window?.__bad', '(window as unknown as { __bad: () => void }).__bad()', 'const w = window; w.__bad()']) {
      only({ ...env, 'src/components/Card.astro': `<script is:inline>\n  window.__ok(); ${use};\n</script>` }, /^src\/components\/Card\.astro 用了 __bad/);
    }
  });

  it('两段打包脚本共用一个文件：隔着一层也算，只当类型用的不算，登记过的不报', () => {
    const script = (code: string) => `<script>\n  ${code}\n</script>`;
    const lib = { 'src/lib/x.ts': 'export const x = 1; export type X = 1;', 'src/scripts/y.ts': "import { x } from '../lib/x'; console.log(x);" };
    const hit = /src\/components\/A\.astro 的第 1 段打包脚本、src\/pages\/p\.astro 的第 1 段打包脚本 共用了 src\/lib\/x\.ts/;
    const A = script("import { x } from '../lib/x'; console.log(x);");
    only({ ...lib, 'src/components/A.astro': A, 'src/pages/p.astro': script("import '../scripts/y';") }, hit);
    only({ ...lib, 'src/components/A.astro': A + A }, /第 1 段打包脚本、src\/components\/A\.astro 的第 2 段打包脚本 共用了/);
    expect(check({ ...lib, 'src/components/A.astro': A, 'src/pages/p.astro': script("import type { X } from '../lib/x'; let v: X;") })).toEqual([]);
    const share = script("import { s } from '../lib/article-share'; console.log(s);");
    expect(check({ 'src/lib/article-share.ts': '', 'src/components/A.astro': share, 'src/components/B.astro': share })).toEqual([]);
  });

  it('不属于任何一层的新目录', () => {
    only({ 'src/utils/a.ts': '' }, /^src\/utils\/a\.ts 不属于任何一层/);
  });

  it('自闭合的 <script … />、样式和注释里提到的 <script>，都不会让后面真正的脚本漏掉', () => {
    const page = `---
// 开头的注释里提到 <script>
---
<script type="application/ld+json" is:inline set:html={JSON.stringify(a > b)} slot="head" />
<!-- <script> -->
{/* <script> */}
<style>
  /* 由 <script> 生成 */
  .a { color: red; }
</style>
<script>
  import '../build/b';
</script>
<script is:inline>
  document.title = '跳过';
</script>
`;
    only({ 'src/pages/p.astro': page, 'src/build/b.ts': '' }, /^src\/pages\/p\.astro 的打包脚本 引用了 src\/build\/b\.ts/);
    expect(sectionsOf('src/pages/p.astro', page).filter((s) => s.script)).toHaveLength(1);
  });
});

describe('分层检查：真实的代码', () => {
  it('没有不该有的引用', () => {
    const bad = check(REAL, ALL, Object.keys({ ...PKG.dependencies, ...PKG.devDependencies }));
    expect(bad, `分层规则见 README「代码分层」：\n- ${bad.join('\n- ')}`).toEqual([]);
  });

  it('防空扫：每一层都读到了文件，文章页和桌宠的脚本确实被检查到', () => {
    for (const name of ['lib', 'build', 'scripts', 'components', 'layouts', 'pages', 'vendor']) {
      expect(Object.keys(REAL).some((f) => layerOf(f)?.name === name), `${name} 一个文件都没读到`).toBe(true);
    }
    const scriptRefs = (file: string) => sectionsOf(file, REAL[file]).filter((s) => s.script).flatMap((s) => refsOf(s.code));
    // 文章页有一个自闭合的 <script … />，写得不对会把后面真正的脚本漏掉
    expect(scriptRefs('src/pages/blog/[...slug].astro')).toEqual(['../../scripts/selection-flower.js', '../../scripts/code-copy']);
    expect(scriptRefs('src/components/ModelWidget.astro')).toEqual(['../scripts/pet/widget']);
  });

  it('例外都还用得着：用不着了就从 EXCEPTIONS 里删掉', () => {
    for (const { file, may } of EXCEPTIONS) {
      const refs = sectionsOf(file, REAL[file] ?? '').flatMap((s) => refsOf(s.code));
      const used = refs.some((r) => (may === 'vendor' ? r.includes('/vendor/') : r === may));
      expect(used, `${file} 已经不引用 ${may} 了，请删掉这条例外`).toBe(true);
    }
  });
});
