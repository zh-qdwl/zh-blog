// 打字猫的名单（ISSUE-015）：引擎下载完之前就要显示名字，所以这里另存一份 id 和中文名。
// 顺序和引擎的 BUILTIN_WEB_CATS 一致；升级引擎后对不上，pet-cats.test.ts 会报错。

export const PET_CATS = [
  { id: 'black', name: '小黑猫' },
  { id: 'ragdoll', name: '布偶猫' },
  { id: 'orange-tabby', name: '大橘猫' },
  { id: 'calico', name: '三花猫' },
  { id: 'tuxedo', name: '奶牛猫' },
  { id: 'siamese', name: '暹罗猫' },
  { id: 'dafeiyu', name: '大肥鱼' },
];

/** 按 id 取名字。不认识的 id 取第一只，引擎也是这样画的 */
export function petCatName(id: string): string {
  return (PET_CATS.find((c) => c.id === id) ?? PET_CATS[0]).name;
}
