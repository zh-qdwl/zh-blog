// T2（ISSUE-004）：构建期把 markdown 表格包进横向滚动容器。
//
// 为什么：`.prose table { width: 100% }` 在 375px 窄屏会被压到正文宽（~311px），
// 3 列表格每列 ~95px、扣掉 th/td padding 后只剩 ~70px 内容宽 → 中文折成 2–4 字/行
// （如 /blog/pocket-tools/ 的「OCR 图片转文字」）。包一层可横向滚动的容器后，
// 窄屏表格保持可读列宽、由容器内部滚，页面本身不横向溢出。
//
// 插件只处理 hast 树里的 `table` 元素：就地替换为
//   <div class="table-scroll" tabindex="0" role="region" aria-label="表格（可横向滚动）"><table>…</table></div>
// 已经包在 `.table-scroll` 里的 table 不再重复包（幂等）。不依赖任何外部包，纯函数可直接单测。

/** 结构上够用就行的 hast 节点（只为本插件服务，不引入外部类型依赖） */
export type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
  [key: string]: unknown;
};

function isTableScrollWrap(node: HastNode): boolean {
  if (node.type !== 'element' || node.tagName !== 'div') return false;
  const cls = node.properties?.className;
  if (Array.isArray(cls)) return cls.includes('table-scroll');
  if (typeof cls === 'string') return cls.split(/\s+/).includes('table-scroll');
  return false;
}

/** 就地遍历 hast 树：把每个 table 元素包进 .table-scroll 容器（幂等） */
export function wrapTables(tree: HastNode): void {
  const kids = tree.children;
  if (!kids) return;
  for (let i = 0; i < kids.length; i++) {
    const child = kids[i];
    if (!child) continue;
    if (child.type === 'element' && child.tagName === 'table') {
      kids[i] = {
        type: 'element',
        tagName: 'div',
        properties: {
          className: ['table-scroll'],
          tabIndex: 0,
          role: 'region',
          ariaLabel: '表格（可横向滚动）',
        },
        children: [child],
      };
    } else if (child.type === 'element' && !isTableScrollWrap(child)) {
      // 递归进其它元素（blockquote / div / section…）；已经包好的 .table-scroll 不再进入，保证幂等
      wrapTables(child);
    }
  }
}

/** rehype 插件入口（astro.config.mjs 的 markdown.rehypePlugins 用） */
export function rehypeTableWrap() {
  // 参数用 unknown 接住 unified 的 Root（hast 根节点）：本插件只遍历 children，不需要 Root 的具体类型，
  // 避免为此引入 @types/hast 依赖；内部再窄化成最小 HastNode 结构
  return (tree: unknown): void => {
    wrapTables(tree as HastNode);
  };
}
