// 打字猫的名单（ISSUE-015 P2）。引擎里另有一份，这里逐项比对，升级引擎后对不上就报错。

import { describe, it, expect } from 'vitest';
import { BUILTIN_WEB_CATS } from '../vendor/kurocat/web/builtinCats';
import { PET_CATS, petCatName } from './pet-cats';

describe('打字猫的名单', () => {
  it('和引擎里的七只猫一致：id、名字、顺序', () => {
    expect(BUILTIN_WEB_CATS).toHaveLength(7);
    expect(PET_CATS, '引擎的猫变了，请照着改 src/lib/pet-cats.ts').toEqual(BUILTIN_WEB_CATS.map(({ id, name }) => ({ id, name })));
  });

  it('按 id 取名字；不认识的 id 取第一只，和引擎画出来的一致', () => {
    expect(petCatName('dafeiyu')).toBe('大肥鱼');
    expect(petCatName('black')).toBe('小黑猫');
    for (const id of ['', 'nope', 'BLACK']) expect(petCatName(id)).toBe('小黑猫');
  });
});
