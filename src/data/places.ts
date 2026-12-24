// ===== 「关于博主」页：家乡的三处地点（REQ-004 · SPEC-5）=====
//
// 名称和说明是负责人逐字确认过的，要改字先问负责人。数组顺序就是页面上的顺序。
//
// 给某一处补照片，做两步：
//   1. 把照片放进 src/assets/about/。JPG、PNG、WebP 都行；iPhone 的 .heic 要先转成 JPG。
//   2. 去掉那一处 photo 前面的 //，改两处：file 写文件名（大小写要和文件一致），alt 写画面里有什么。
// 不用压缩，不用管横竖，版面不用动：构建时会自动缩图、转正、去掉拍摄信息。
// 文件名写错时构建会停下来，并说明是哪个地点、哪个文件。
//
// 注意：照片原文件会进公开仓库，里面常带拍摄时间、手机型号和定位。
// 介意的话提交前先去掉，办法见 docs/specs/SPEC-5-about-blogger.md 第 7 节。

export interface PlacePhoto {
  /** src/assets/about/ 下的文件名，大小写要一致 */
  file: string;
  /** 画面里有什么：照片加载失败或读屏时用 */
  alt: string;
  /** 摄影者 */
  by: string;
  /** 只有别人的照片才填；负责人自己拍的不填。要填就四项都填 */
  license?: {
    /** 许可的名称 */
    name: string;
    /** 许可的链接 */
    url: string;
    /** 原图所在的页面（不是图片直链） */
    source: string;
    /** 对原图做过的改动 */
    changes: string;
  };
}

export interface Place {
  name: string;
  desc: string;
  photo?: PlacePhoto;
}

export const PLACES: Place[] = [
  {
    name: '花洲书院',
    desc: '北宋时，范仲淹到邓州做知州，创办了这座书院。《岳阳楼记》就是在这里写成的。',
    photo: {
      file: 'huazhou-academy.jpg',
      alt: '花洲书院的大门：灰瓦屋檐，红色木门，门上挂着“花洲书院”匾额',
      by: 'Windmemories',
      license: {
        name: 'CC BY-SA 4.0',
        url: 'https://creativecommons.org/licenses/by-sa/4.0/',
        source: 'https://commons.wikimedia.org/wiki/File:20260904_Huazhou_Academy_04.jpg',
        changes: '已裁剪并压缩',
      },
    },
  },
  {
    name: '湍河国家湿地公园',
    desc: '湍河边的一片湿地，过境和越冬的候鸟会在这里歇脚。',
    // photo: { file: '照片文件名.jpg', alt: '画面里有什么', by: '昊' },
  },
  {
    name: '编外雷锋团展览馆',
    desc: '1960 年，560 名邓州青年参军，和雷锋成了同一支部队的战友。退伍后他们把雷锋精神带回家乡，1997 年成立了“编外雷锋团”。',
    // photo: { file: '照片文件名.jpg', alt: '画面里有什么', by: '昊' },
  },
];
