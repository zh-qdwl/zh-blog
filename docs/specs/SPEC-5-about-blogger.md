---
id: SPEC-5
title: “关于博主”页：改名、三节正文、家乡照片
status: confirmed
owner: 架构师
涉及: [my-blog]
负责人: zhanghao
来源引用:
  - docs/requirements/REQ-004-about-blogger.md
  - docs/design/REQ-004-about-blogger/prototype.html
---

# SPEC-5 · “关于博主”页：改名、三节正文、家乡照片

## 0 · 负责人已确认

> 负责人 zhanghao 2026-12-23 在架构师窗口的原话：「确认方案」。

页面长什么样、写什么字，都照已确认的原型和文案，这里不再改。请负责人确认的是下面三件。

**1. 以后补一张照片，做两步，再照常提 PR**

1. 把照片放进 `src/assets/about/`。JPG、PNG、WebP 都行；iPhone 的 `.heic` 要先转成 JPG。
2. 打开 `src/consts.ts`，找到 `PLACES` 里那个地点，去掉 `photo` 前面的 `//`，改两处：文件名、画面里有什么。摄影者已经写好“昊”。

不用压缩，不用管横竖，版面不用动。文件名写错时，构建会停下来并说明是哪个地点、哪个文件，线上保持原样。

**2. 照片原文件会进公开的 GitHub 仓库**

手机照片里常带拍摄时间、手机型号和定位。读者在页面上看到的那张已经去掉了这些，但仓库里的原文件还带着，提交后很难彻底删掉。介意的话，第 1 步之前先跑一条命令去掉（第 7 节有，已试过），或者把照片交给 AI 处理。

**3. 花洲书院的照片要从维基共享资源下载一次**

| 文件 | 来源 | 大小 |
|---|---|---|
| `20260904_Huazhou_Academy_04.jpg` | https://upload.wikimedia.org/wikipedia/commons/c/c5/20260904_Huazhou_Academy_04.jpg | 约 2.5MB，1800×1200 |

由前端工程师下载、裁剪，只提交裁剪后的那张。

## 1 · 目标

菜单和页面都叫“关于博主”；三节正文与确认过的文案逐字一致；花洲书院有照片和完整署名；另外两处以后补照片只需要放文件、改一行。

## 2 · 改动清单

| 文件 | 改什么 |
|---|---|
| `src/consts.ts` | 菜单 `关于我` → `关于博主`；新增 `PLACES` 及其类型（第 3 节） |
| `src/pages/about.astro` | `title`、`description`、`h1` 都改成 `关于博主`；`我是 {AUTHOR}` 去掉中间的空格；“联系我”之前插入三节正文，地点列表用 `<PlaceList />` |
| `src/components/PlaceList.astro`（新） | 三处地点、照片、署名（第 7 节） |
| `src/assets/about/huazhou-academy.jpg`（新） | 花洲书院大门，1566×1044 |
| `src/places.test.ts`（新） | 照片数据的检查（第 8 节） |
| `src/components/Header.astro` | 第 118 行注释里的“关于我”跟着改 |

`README.md` 由文档工程师在知识库那一棒改：页面路由里的名称，再加一节“关于博主页补照片”。

**不改**：页面地址 `/about`、顶级菜单“关于”、“联系我”以下的所有内容、`package.json`、`astro.config.mjs`、`public/_headers`。

## 3 · 契约

路由没有变化。`src/consts.ts` 新增一个导出：

```ts
export interface PlacePhoto {
  file: string;   // src/assets/about/ 下的文件名，大小写要一致
  alt: string;    // 画面里有什么
  by: string;     // 摄影者
  /** 只有别人的照片才填；负责人自己拍的不填 */
  license?: { name: string; url: string; source: string; changes: string };
}

export interface Place {
  name: string;
  desc: string;
  photo?: PlacePhoto;
}

export const PLACES: Place[];
```

- `license` 是一整块：要填就四项都填，少一项类型检查就报错。
- 数组顺序就是页面顺序：花洲书院、湍河国家湿地公园、编外雷锋团展览馆。
- 花洲书院的 `alt` 用设计师的原文；`changes` 是 `已裁剪并压缩`；`source` 填 Commons 的文件页，不填图片直链。
- 没有照片的两处，各留一行注释掉的模板：
  `// photo: { file: '照片文件名.jpg', alt: '画面里有什么', by: '昊' },`
- `PLACES` 上方的注释写明补照片的两步，以及“文字由负责人逐字确认过，改字先问负责人”。

**硬约束**

| 编号 | 碰不碰 | 说明 |
|---|---|---|
| HC-1 | 碰 | 颜色和圆角只用现有令牌，不新增。`tokens.css` 没有间距和字号的令牌，照原型写数值 |
| HC-2 | 不碰 | `dist/` 不提交，下载的原图也不提交 |

## 4 · 变更

非破坏性。`/about` 的旧链接照常能打开。

## 5 · 验收 checklist

编码和测试只认这一节。评论服务 `twikoo.zhgyx.dpdns.org` 照旧拦掉。

- [ ] **V1 改名**：标签页标题、大标题、电脑和手机菜单都是“关于博主”；顶级菜单仍是“关于”，友链和留言能点开。`grep -rl "关于我" dist` 没有结果（改前 34 个页面都有）。
- [ ] **V2 文案**：从大标题到“联系我”之前共 14 段，与需求「页面文案」逐字一致；“我是昊”中间没有空格。
- [ ] **V3 其余不变**：“联系我”以下的内容和操作与 `master` 一致。
- [ ] **V4 书院照片**：能看清大门和匾额，没有水印。署名是 `摄影：Windmemories · 原图 · CC BY-SA 4.0 · 已裁剪并压缩`，“原图”和许可能点开对应页面。Windows 的 Chrome 触屏模式 375px 宽时署名在一行内；更窄或字体更宽时会折成两行，只要折在两项之间、不溢出就算通过。
- [ ] **V5 没照片的两处**：只有名称和说明，页面里没有它们的 `figure`。
- [ ] **V6 补照片**：给湿地公园放一张横拍的 `.JPG`（扩展名大写），给展览馆放一张手机竖拍的照片（文件里带“旋转 90 度”标记），各改一行。两张都方向正确、不变形，署名是 `摄影：昊`；竖拍的高度不超过 540px；375 和 1280 宽都不横向溢出。测完还原。
- [ ] **V7 文件名写错**：把 V6 的文件名改错一个字母的大小写，`npm run build` 失败，提示里有地点名和文件名。
- [ ] **V8 原图不外泄**：`dist/_astro` 里书院照片和 V6 的照片都只有 `.webp`，没有原格式的文件；这些 `.webp` 里没有定位等拍摄信息。
- [ ] **V9 照片加载**：照片晚到时，下面的文字位置不动；照片 404 时能看到替代文字，占的位置不变。
- [ ] **V10 宽度和主题**：320、375、640、768、1024、1280、1920 都不横向溢出，照片不变形；明暗两套都清晰。
- [ ] **V11 请求**：滚到页面底部，外部域名与 `master` 相同，没有新增。
- [ ] **V12 触屏**：宽度 ≤640px 时，“原图”和许可两个链接的可点范围都不小于 40×40px。
- [ ] **V14 图片大小**：Chrome 里，375 宽 3 倍屏下载 1080 那一档，不超过 160KB；1280 宽普通屏下载 720 那一档，不超过 70KB；1280 宽 2 倍屏下载 1440 那一档，不超过 270KB。照片上“花洲书院”匾额清楚。
- [ ] **V13 门禁**：`npm test`、`npm run build`、`npm run check` 全过。

上线后在生产地址复核 V1、V4、V5、V11。

## 6 · 回滚方案

revert 编码的提交即可，没有迁移和后台设置。提交过的照片会留在 git 历史里。

## 7 · 实现方案

我在 `master`（`622a1c7`）的副本上搭过一遍，下面是试过能用的写法。标了“必须”的不能改，其余写法和命名下放给前端。

**开工前**先把 `master` 合进本分支：本分支还没有 PR 16 和 PR 18 的改动。

**导出书院照片**（按设计师给的比例：左 6%、上 4%，宽高各 87%）

```bash
node -e "require('sharp')('原图.jpg').extract({left:108,top:48,width:1566,height:1044}).jpeg({quality:90}).toFile('src/assets/about/huazhou-academy.jpg')"
```

**`PlaceList.astro` 取图**

```ts
const files = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/about/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}',
  { eager: true },
);

const places = await Promise.all(PLACES.map(async ({ name, desc, photo }) => {
  if (!photo) return { name, desc };
  const src = files[`../assets/about/${photo.file}`]?.default;
  if (!src) throw new Error(`「${name}」的照片 src/assets/about/${photo.file} 不存在：检查文件名和大小写，格式只能是 JPG / PNG / WebP`);
  const img = await getImage({ src, width: 1440, quality: 60, widths: [480, 720, 1080, 1440], sizes: '(max-width: 760px) calc(100vw - 32px), 720px' });
  return { name, desc, photo, img };
}));
```

**必须遵守的四点**

1. **宽高只从 `img.attributes` 取，不读 `src.width` / `src.height`。** 读了原图的属性，Astro 会把原图也发布到 `dist/_astro`。我第一版就这样多出一张 `.jpg`；换成手机照片，就是把带定位的原图发到网上。
2. **`<img>` 带上 `{...img.attributes}`，外层 `figure` 用它的宽高设 `--r`。** 这样照片没到时位置已经留好。
3. **署名的几个 `<span>` 之间不能有换行或空格。** 换行会变成空格，375px 宽时署名就折成两行。
4. **没有照片时不输出 `figure`。**

**样式**照原型「本件新增」那段搬进组件的 `<style>`，两处不同：

- 选择器去掉 `.prose` 前缀。`.prose` 在页面里，组件的局部样式匹配不到它。
- 触屏上链接的 `inset` 从 `-10px -4px` 改成 `-12px -8px`。原型的可点高度是 37px，不到 README 要求的 40px；看上去没有变化。

**为什么这样选**

| 选择 | 理由 |
|---|---|
| 照片放 `src/assets/about/`，不放 `public/` | 构建时自动缩图、转正、去掉拍摄信息、量出宽高。放 `public/` 这些都得手工做。友链头像很小，仍放 `public/` |
| 地点数据放 `src/consts.ts` | 友链也在这里加，负责人已经熟悉 |
| 不写补图脚本 | 只剩两张照片要补，放文件加改一行已经够少 |

没有新增依赖。处理图片的 `sharp` 是 Astro 自带的，仓库里已经装着；本件是第一次在构建时用到它。

**照片想先去掉拍摄信息**（可选，会顺便缩小文件）

```bash
node -e "require('sharp')('原图.jpg').rotate().resize({width:2000}).toFile('src/assets/about/文件名.jpg')"
```

**试验结果**（Windows 上的真 Chrome，本机构建产物；书院照片用原型里的小图放大代替，手机照片是模拟的）

- 14 段文案逐字一致；地点和署名的样式在 375、1280 宽、明暗两套下与原型一致。
- 只有书院、三处都有两种情况，7 种宽度都不溢出、不变形；竖拍自动转正。
- 照片晚到 1.5 秒，下面的文字移动 0px。
- 用真原图量过：电脑普通屏下载约 64KB，2 倍屏约 258KB，手机约 149KB。
  - 第一版的 `sizes` 没有扣掉页面左右的留白，手机多下了一档；质量用的是默认的 80。那时手机要下 349KB。
  - 质量 60 和 80 放大匾额对比，看不出差别。
- 触屏上“原图”可点 40×42px，许可 90×42px。
- 单测 308 条全过，类型检查 0 error。
- 在 Linux 上干净安装后也能构建，出图正常。

**风险**

- Cloudflare 的构建环境没有实测。如果那里处理图片失败，构建会停，线上保持原样；回滚照第 6 节。
- 没有验证：真手机照片、Safari、Firefox、真机。

## 8 · 生成物与校验

- 跑 `npm test`、`npm run build`、`npm run check`。
- `src/places.test.ts` 检查每一处已填的照片：文件确实在 `src/assets/about/`，大小写一致；`alt` 不是空的，也不是模板里的“画面里有什么”；`by` 不是空的。带一条自检，证明三种错误都能查出来。
- 文案不写进单测：以后负责人改字，不该先改测试。逐字一致由 V2 验。
