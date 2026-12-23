// REQ-005 · SPEC-6：友链卡片用到的小函数（组件与单测共用）。

/** 友链页：几条起排两列。1–3 条每条占一整行；3 条排两列会空出半行，所以从 4 条起 */
export const TWO_COLUMNS_FROM = 4;

/**
 * 名称的第一个完整的字，头像没填或取不到时显示它。
 * 用 Intl.Segmenter 按「看到的一个字」切，不用 slice(0, 1) / charAt(0)：
 * 表情、国旗、生僻字由多个编码单位拼成，切一个单位出来是乱码。
 * 先去掉首尾空白；空名称返回空字符串。
 */
export function firstGlyph(name: string): string {
  const text = name.trim();
  if (!text) return '';
  const first = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)[Symbol.iterator]().next();
  return first.done ? '' : first.value.segment;
}

/**
 * 名称哈希取色相（0–359）：首字母的颜色由名称决定，同一个站点每次都是同一个颜色。
 * 与 PostCard 的色相方案同源，算法不要改，否则现有友链的颜色会变。
 */
export function hueFor(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}
