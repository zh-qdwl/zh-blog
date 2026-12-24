// REQ-004 · SPEC-5：「关于博主」页家乡三处的照片数据检查。
//
// 负责人以后会自己补照片：把文件放进 src/assets/about/，在 src/data/places.ts 的 PLACES 里改一行。
// 这里拦三种最容易出的错：文件名或大小写写错、画面说明没填（或留着模板原话）、摄影者没填。
// 页面文案不写进单测：以后负责人改字，不该先改测试。

import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PLACES, type Place } from './places';

const ASSET_DIR = join(import.meta.dirname, '..', 'assets', 'about');
/** places.ts 里注释掉的模板写的画面说明；原样留着就等于没填 */
const TEMPLATE_ALT = '画面里有什么';

/** 返回照片数据的问题（空 = 没问题）。files 是 src/assets/about/ 下真实的文件名 */
function photoProblems(places: Place[], files: string[]): string[] {
  const bad: string[] = [];
  for (const { name, photo } of places) {
    if (!photo) continue;
    // 逐字比较：Windows 不分大小写，Cloudflare 的构建机分，差一个字母线上就没有图
    if (!files.includes(photo.file)) bad.push(`「${name}」的照片 ${photo.file} 不在 src/assets/about/ 里（检查文件名和大小写）`);
    const alt = photo.alt.trim();
    if (!alt || alt === TEMPLATE_ALT) bad.push(`「${name}」的照片没有填画面说明`);
    if (!photo.by.trim()) bad.push(`「${name}」的照片没有填摄影者`);
  }
  return bad;
}

describe('关于博主页的照片数据（REQ-004）', () => {
  it('自检：文件名大小写不对、画面说明没填、摄影者没填，都查得出来', () => {
    const files = ['gate.jpg', 'IMG_0001.JPG'];
    const ok: Place[] = [
      { name: '甲', desc: '说明', photo: { file: 'gate.jpg', alt: '一座门', by: '昊' } },
      { name: '乙', desc: '说明', photo: { file: 'IMG_0001.JPG', alt: '一条河', by: '昊' } },
      { name: '丙', desc: '没有照片的地点不检查' },
    ];
    expect(photoProblems(ok, files)).toEqual([]);

    const wrongCase = photoProblems([{ name: '甲', desc: '', photo: { file: 'Gate.jpg', alt: '一座门', by: '昊' } }], files);
    expect(wrongCase).toHaveLength(1);
    expect(wrongCase[0]).toContain('Gate.jpg');
    expect(wrongCase[0]).toContain('甲');

    const missing = photoProblems([{ name: '甲', desc: '', photo: { file: 'nope.jpg', alt: '一座门', by: '昊' } }], files);
    expect(missing).toHaveLength(1);

    for (const alt of ['', '   ', TEMPLATE_ALT]) {
      const noAlt = photoProblems([{ name: '甲', desc: '', photo: { file: 'gate.jpg', alt, by: '昊' } }], files);
      expect(noAlt).toEqual(['「甲」的照片没有填画面说明']);
    }

    const noBy = photoProblems([{ name: '甲', desc: '', photo: { file: 'gate.jpg', alt: '一座门', by: ' ' } }], files);
    expect(noBy).toEqual(['「甲」的照片没有填摄影者']);
  });

  it('PLACES 里填了照片的地点：文件在 src/assets/about/，画面说明和摄影者都填了', () => {
    const files = existsSync(ASSET_DIR) ? readdirSync(ASSET_DIR) : [];
    const problems = photoProblems(PLACES, files);
    expect(problems, `照片数据有问题：\n- ${problems.join('\n- ')}`).toEqual([]);
    // 防空扫：花洲书院的照片是需求要求必须有的，至少检查到了一张
    expect(PLACES.filter((p) => p.photo).length).toBeGreaterThan(0);
  });
});
