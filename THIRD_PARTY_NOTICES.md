# 第三方组件与授权 · Third-party notices

以下组件各自保留原许可。分发本项目或单独部署 `web/` 时，请一并保留[素材说明](web/CREDITS.txt)、对应的版权声明和许可全文。

Each component retains its own license. Include the [credits](web/CREDITS.txt), copyright notices and full license texts when distributing the project or deploying `web/` on its own.

| 组件 · Component | 使用范围 · Use | 版权与来源 · Credit | 许可 · License |
| --- | --- | --- | --- |
| Noto Serif CJK SC Bold | 殿堂匾额字形子集 `web/plaques.otf` | © 2017–2024 Adobe · [Noto CJK](https://github.com/notofonts/noto-cjk) | [SIL OFL 1.1](web/LICENSE-plaques.txt) |
| Three.js r160 | [three.module.js](web/three.module.js) | Copyright © 2010–2023 three.js authors | [MIT](web/LICENSE-three.txt) |
| Ma Shan Zheng Regular 2.003 | [ma.ttf](web/ma.ttf) | Copyright 2018 The Ma Shan Zheng Project Authors | [SIL Open Font License 1.1](web/LICENSE-font.txt) |
| 不空成就佛 · Chinese Amoghasiddhi Buddha, 1403–1424 CE | [icon.bin](web/icon.bin) 与 [icon.webp](web/icon.webp) 的原始扫描 · Original scan | [Minneapolis Institute of Art](https://sketchfab.com/3d-models/chinese-amoghasiddhi-buddha-1403-1424-ce-33699be99fd64375bf0371c0e0c12f70) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [山寺 · Sansa](https://github.com/ChenJiangxi/sansatemple/tree/944fd8f848f72248446402aefc1f58f116fe41ae) | 上游网格处理 · Processed mesh | Copyright (c) 2026 ChenJiangxi | [MIT](web/LICENSE-sansa.txt) |
| [空山 · Kongshan](https://github.com/haoyangyuying/kongshan/tree/d27c082ef501a1c23e3d39e6b643f51f7f96cdb5) | [抄经](web/copybook.js)与[定时静坐](web/sitting.js) · Tracing and timed practice | Copyright (c) 2026 Kongshan contributors | [MIT](web/LICENSE-kongshan.txt) |

## 静心堂 · Quiet Hall

静心堂使用山寺处理的 `public/models/buddha-ming.glb`。云隐寺[转换工具](scripts/prepare-icon.mjs)校验上游文件，解压网格，重算法线和环境遮蔽。[绘制代码](web/sculpture.js)为模型添加金色表面。这是数字艺术处理，不能据此判断原作材质。静心堂背景 `hall.webp` 和云海禅堂背景 `dawn.webp` 由 AI 生成。礼拜人物由[云隐寺原创程序](web/devotee.js)按关节姿态绘制。`meditator.webp` 是原创程序渲染的静坐人物图，所有席位使用同一图像。`meshoptimizer` 0.25.0 仅在离线重建网格时使用，访客包不含该工具。漫游大殿仍使用云隐寺原有的[程序化造像](web/buddha.js)。

The Quiet Hall uses Sansa’s processed `public/models/buddha-ming.glb`. Yunyin’s [conversion tool](scripts/prepare-icon.mjs) verifies and decodes the mesh, recomputes normals and bakes occlusion. The [renderer](web/sculpture.js) applies an interpretive gold finish. The Quiet Hall background (`hall.webp`) and Cloud Hall background (`dawn.webp`) are AI-generated. Yunyin’s [original figure renderer](web/devotee.js) animates bows. The seated figure (`meditator.webp`) is an original programmatic rendering shared by all occupied seats. Only offline mesh preparation uses `meshoptimizer` 0.25.0. The visitor ZIP omits this tool. The main hall on the walking route retains Yunyin’s [procedural figure](web/buddha.js).

抄经页根据空山 `src/data/content.ts` 收录的玄奘译《般若波罗蜜多心经》简体中文转录本整理，去除标点后每行 5 字。抄写交互参考并改编自空山 `src/ui/ui.ts`。五种界面共用同一底本。钟、念珠等音效由浏览器合成，未引入第三方录音。

The tracing sheet uses Kongshan’s Simplified Chinese transcription of Xuanzang’s *Heart Sutra* from `src/data/content.ts`. All five interfaces present the same text in lines of five characters without punctuation. The tracing interaction adapts `src/ui/ui.ts`. The browser synthesizes sounds such as the bell and beads. No third-party recordings are included.

## 字体 · Font

`ma.ttf` 是用于寺名和匾额的 24 字子集。翻译界面正文时请使用系统字体。新增匾额用字时，可从[字体项目](https://github.com/googlefonts/mashanzheng)获取完整字库，重新生成子集并更新本说明。

`ma.ttf` is a 24-character subset for the temple name and signs. Use system fonts for translated interface text. For additional sign characters, regenerate the subset from the [upstream font](https://github.com/googlefonts/mashanzheng) and update this notice.

## 新增音效 · Sound effects

`web/audio/` 中的钟、鼓、雨声由 OpenAI Sound 为本项目生成，经过时间裁剪、变调、音量调整或循环处理。它们是场景音效，未使用实体寺院录音、外部乐曲或诵经录音。

The bell, drum and rain cues in `web/audio/` were generated for this project using OpenAI Sound and edited for playback. They are illustrative effects. The project includes no sampled religious service or song.

## 造像近观 · Cleveland Museum of Art

The three files under `web/studio/*.bin` contain geometry from [Seated Buddha (sculpture), 1973.85.a](https://www.clevelandart.org/art/1973.85.a), [Shakyamuni, 1986.7](https://www.clevelandart.org/art/1986.7), and [Stele with Shakyamuni and Maitreya, 1993.108](https://www.clevelandart.org/art/1993.108). The Cleveland Museum of Art makes these public-domain models available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) under its [open access policy](https://www.clevelandart.org/open-access). We normalized position and scale, merged duplicate seam vertices, removed degenerate faces and generated the lighting, normals and thumbnails. The museum does not endorse the interpretation.

参见[馆藏与重建说明](docs/CMA.md)。原始网格与本项目的主尊分开存放，只在独立查看器中切换。图录所列其他机构提供外部链接，未打包其图像或模型。
