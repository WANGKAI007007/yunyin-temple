# 重新导出全景图 · Panorama export

支持 WebGL 2 的设备可以直接渲染模型。其余设备使用 `web/pano/` 的全景图。修改模型、材质、照明或相机位置后，请同步检查两种显示方式。修改翻译或按钮文案通常可以跳过导出。

## 本机导出

1. 准备 Node.js 22 或更高版本和支持 WebGL 2、WebP 编码的桌面浏览器。在项目根目录运行 `node scripts/regenerate.mjs`。
2. 在同一台电脑打开终端打印的本地地址。建议先选「仅大殿」，查看 14 张样图。涉及殿外可见的改动时选择「全部场景」，生成全部 86 张图。
3. 等待完成，点击「下载 ZIP」，将压缩包解压到临时目录。确认图像有内容，匾额清楚，天空和地面朝向正确。请特别检查昼夜两组大殿正面图。
4. 将解压后 `pano/` 中已确认的图片复制到 `web/pano/`，保留未涉及的图片。按 Ctrl+C 关闭导出工具。
5. 运行 `node scripts/regenerate.mjs --check`。它核对文件名、尺寸以及 ZIP 目录结构。再用全景模式检查接缝和供品，再提交更改。请在合并请求中附上对应视角的前后对比图。

工具只接受本机读取请求。模型和图片留在本机，工具不会自动改写仓库。导出时请保持标签页可见。若浏览器图形上下文丢失，可关闭其他占用显存的应用并刷新页面。正面图要求设备支持至少 3072 × 3072 的绘图缓冲区。

## 需要手工核对的部分

- **静态阴影**　`web/bounce.bin` 按静态顶点顺序保存环境遮蔽。改变网格、顶点顺序或位置后，即使顶点总数相同，旧文件也可能不再匹配。请在 `web/scene-settings.js` 中将 `useBakedShading` 设为 `false`，统一实时和全景渲染。全景工具只重绘图片，不会重算这个文件。
- **供桌遮罩**　`web/panorama.js` 的 `altarLayers` 用六个矩形切换香、两盏灯、两束花和愿牌。矩形坐标以 1536 为基准，实际图像会按比例缩放。移动供品或大殿相机后，校准这些边界和 `web/journey.js` 中的交互位置。逐项检查空桌、单盏灯、双灯、供花、愿牌与重置，确认没有裁切或串图。
- **画面差异**　导出工具复用实时着色器、模型和字体，动画时间固定为零。浏览器抗锯齿、纹理过滤、阴影和 WebP 编码可能与原始离线渲染不同。请检查画面，不要求逐字节一致。

## 文件约定

文件名由视角编号、昼夜编号、立方体面编号组成。视角来自 `web/positions.js`，昼为 0，夜为 1。面编号从 0 到 5，依次朝向 −Z、+X、+Z、−X、+Y、−Y。上方面朝 +Y 时以 +Z 为上，下方面朝 −Y 时以 −Z 为上。每面为正方形，视场角 90°。

| 视角 | 每面边长 | 特殊文件 |
| --- | ---: | --- |
| 云桥 0 | 1536 | 无 |
| 大殿 1 | 1536 | 正面 100、110 与满供桌 100a、110a 均为 3072 |
| 其余视角 2 至 6 | 1192 | 无 |

## English quick guide

Use Node.js 22+ and a desktop browser with WebGL 2 and WebP encoding. Run `node scripts/regenerate.mjs` and open the loopback address shown. The first button exports all 86 faces. The second renders just the 14 hall images. Download the ZIP, inspect it in a temporary folder and copy the approved files from `pano/` into `web/pano/`. Stop the helper with Ctrl+C and run `node scripts/regenerate.mjs --check`. The check covers names, dimensions and ZIP structure. Inspect seams and offering layers separately.

After geometry changes, disable stale per-vertex shading in `web/scene-settings.js`. The exporter does not rebuild `bounce.bin`. If the altar or hall viewpoint moves, adjust `altarLayers` in `web/panorama.js` and hotspot positions in `web/journey.js`. Verify empty, individual and full offerings in both lighting conditions. Browser rendering and compression can differ from the original offline render.
