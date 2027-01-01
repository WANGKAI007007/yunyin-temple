# 重新导出全景图 · Panorama export

支持 WebGL 2 的设备可以直接渲染模型。其余设备使用 `web/pano/` 和 `web/route/` 的全景图。修改模型、材质、照明或相机位置后，请同步检查两种显示方式。修改翻译或按钮文案通常可以跳过导出。

## Beta 18 全身机位

漫游八尊彩塑共 178,954 个顶点。殿堂批次 559,445 个顶点，地形 166,757 个，光照表 1,512,646 字节。重建下文的殿堂光照和受影响的全景，再运行以下命令。上一版的解压目录中需要保留原始网格与光照表。

```sh
OMP_NUM_THREADS=4 node scripts/studio-shade.mjs /tmp/temple-bake '^(king[0-3]|yunyin|shrine)$'
node scripts/guardians18.mjs ../beta17 17
node scripts/guardians18.mjs . 18
node tools/offline/proportions.mjs docs
node scripts/standalone.mjs studio-18.html http://127.0.0.1:8080/ king0
```

在 `proportions.html` 中查看 15 组 720 × 1080 渲染图。按尊像固定基线和相机，正面、左前四十五度、左侧分别以 0、1、2 标记。仓库插图依赖 tools/offline 中的锁定依赖，生成对照图需要 ImageMagick。

## Beta 17 的四大天王

漫游版每尊天王的护腕较 Beta 16 增加 30 个顶点。八尊彩绘造像共 178,114 个顶点，殿堂批次共 558,605 个顶点，地形批次保持 166,757 个顶点。重建殿堂光照后，检查雨花殿两个侧向及相邻站点的昼夜视图。

更改面部、掌指或护甲几何后，重算 `king0` 至 `king3` 各自的近观遮蔽表，再导出 GLB 和[同机位对照图](SCULPTURE.md)。只改动天王时，可以用以下命令单独重算这四张表。

```sh
g++ -O3 -fopenmp -std=c++17 scripts/bake-light.cpp -o /tmp/temple-bake
OMP_NUM_THREADS=4 node scripts/studio-shade.mjs /tmp/temple-bake '^king[0-3]$'
```

打开 `portraits.html?angle=2#king0`，同步放大两版按弦的手，平移到护腕与手掌交界处，再拖动分界线。换到肩甲机位，比较兽面花钿、暗刻卷草和护心镜上的细錾痕。核对 24 组视图时，应同时保留 `web/pairs/v16/` 与 `web/pairs/v17/`。前者也供 `portraits16.html` 读取。

### 离线查看与复核

在项目根目录中运行下列命令。对照页嵌入 48 张渲染图和 4 张缩略图。近观页另外需要 `esbuild` 命令，第三个参数指定初始造像。站点参数用于返回全寺，可填写实际部署地址，保留项目子目录。两份文件都可以离线查看，跳转其他页面需连接对应站点。

```sh
node scripts/offline-pairs.mjs compare-17.html http://127.0.0.1:8080/
node scripts/standalone.mjs studio-17.html http://127.0.0.1:8080/ king0
```

如需生成仓库首页的四尊并排图和细节对照图，在 `tools/offline` 中安装锁定的依赖后回到项目根目录，指定已创建的空目录执行 `node tools/offline/contact-sheet.mjs 目录名`。中文题签需要系统支持中文字体。图中使用对照页的原始渲染结果。

## Beta 16 的四大天王

雨花殿四尊天王在漫游档各增加 150 个顶点。八尊彩绘造像共 177,994 个顶点，保留每尊一次绘制。光照文件对应 558,485 个殿堂顶点、166,757 个地形顶点和地面遮蔽图。重新导出雨花殿 12 个昼夜方向及第 8、16、19 站的正向昼夜图和第 16、19 站的季节遮罩，共 20 张。相同画面的文件可保持原样。

近观档使用四份独立遮蔽表。眼球高光、瞳色及眼白使用嵌眼材质，避免做旧算法给眼球叠加漆层剥落。修改后可运行 `node --test tests/figures.test.mjs tests/guardians16.test.mjs`，检查眼部连续性、手指与掌面的连接和近观机位。

## Beta 15 的主尊、侍立像与天王

主尊和侍立像共用部分面部曲面。修改后，请一并检查两尊侍立像的嵌眼位置。七尊相关造像共用八张独立的近观遮蔽表，主尊另有一套以背光入镜的取景。殿内光照文件覆盖 557,885 个殿堂顶点和 166,757 个地形顶点。更新 28 张沿途全景面、4 张大殿全景面和 2 张昼夜近景图后核对殿内仰视的眼睑与胡须的轮廓。

## Beta 14 的静观与殿内光照

`bronze.html?mode=shrine` 为主尊加回背光。静观与普通近观分别载入对应的遮蔽表，见[造像说明](SCULPTURE.md)。改动菩萨与天王的宝冠时，同时检查 [diadem.js](../web/diadem.js) 在本地全景导出与网页中的加载。Beta 14 重新计算了 556,209 个殿堂顶点和 166,757 个地形顶点的遮蔽，更新了 28 张沿途全景面、4 张主殿全景面与 2 张近观细节图。

## Beta 12 的大殿主尊

[主像](../web/buddha.js)的上、下眼睑、鼻翼和双唇随面颊一起采样，眉、眼和唇线的色层贴合这张网格。眼睑的色层、耳垂、螺发和顶珠随头部一起旋转。胸前纹样取自胸部截面的深度插值。改动相关部件后，运行 `node --test tests/bronze-relief.test.mjs`，确认纹样仍贴合胸部、顶珠没有被螺发遮住。手掌、十指与指甲依次沿弯曲截面生成，袖口、肩线、衣缘和盘腿处分别有独立曲面。主尊、莲座与背光合计 186,715 个顶点，加两尊侍立像共 212,217 个顶点。每个材质批次均可用 16 位索引，六个批次不增加绘制调用。实体移动设备的帧率需要另行实测。

背光最高点在局部坐标约 6.360，殿内高度约 8.490。调整背光时检查尖顶与天花的净空，合景还应留出顶部边距。七个小龛的三维浮雕属于背光，独立转台隐藏整座背光。独立转台支持眉眼与仰观机位，可用 `bronze.html?view=altar` 复核。

[独立查看器](../web/bronze.js)从同一函数生成主尊，设定 `backdrop: false` 以移除遮挡背面的火焰背光。保留 659,002 个三角面。三个[馆藏文件](CMA.md)按需载入，单次只向场景挂入当前作品。切换时取消未完成的下载。WebGL 2 走 [ShaderMaterial](../web/bronze-light.js)，不支持时用 [CPU 光栅器](../web/bronze-cpu.js)逐三角面投影并进行深度测试。可在 URL 中附加 `?render=cpu` 验证后者，拖动时最长边 450 像素，停稳后升至 1080 像素。静止期间无需连续绘制。

[主像贴金](../web/shaders.js)沿模型位置采样金箔与粗糙度。用大殿夜景分别检查两盏莲灯对手掌和衣纹的影响。实时渲染按观察方向和点灯状态计算反射，全景模式使用固定光照，保留供品与烟火图层。

[近观切换](../web/closeup.js)保持原地，只改变俯仰角与视角。进入大殿后依次按 1 至 4 验证「宝相、定印、袈裟、合景」，旋转设备再退出。另加 `&view=panorama` 验证兼容模式。主视角停稳后，从与全景相同的光心，按射线方向采样额外的日夜细节图。供品出现时，香、灯、花和木牌所在区域保留原有全景分层。失败时仍可看底图。

在重新烘焙并导出下文的 368 张全景与遮罩后，进入 `tools/offline`，另运行 `node shoot.mjs /tmp/yunyin-study study`。核对两幅 2048 像素的正方形图像后将它们复制到 `web/`，文件名为 `study0.webp` 和 `study1.webp`。修改大殿机位、几何、光照或着色器后，两套图均需更新。

用 `bronze.html?view=eyes&finish=clay&light=side` 检查眼睑、眼窝和颧面。将 `&render=cpu` 附加到同一链接，检查软件路径。两条路径都从几何 uv.y 读取固定旧损权重，素胎会剔除贴金磨损的大部分明暗影响。微粒噪声在软件路径中采用近似，拖动时简化。两种光源共享相机坐标，单独切换侧光时剪影应保持不动。见[密度与采样检查](SCULPTURE.md)。

## 主像与殿内构图

[主像](../web/buddha.js)的面颊、鼻翼、眉骨和下颌由连续曲面塑形。眼睑、眉线和唇线附着在同一面部坐标上。眼睑上缘需遮住瞳仁上部，仰视时鼻底不可遮住唇峰。头部和耳垂共用局部坐标变换。火焰背光、莲座和两侧侍立像保持竖直。启用 `buddha({attendants:true})` 后，侍立像沿用主像的材质批次。

- 用 [近观](http://127.0.0.1:8080/?start=hall&look=detail) 和 [合景](http://127.0.0.1:8080/?start=hall&look=group) 检查横屏和竖屏。两者共享同一个全景原点，切换时不会改变供品。测试覆盖竖屏、方形和宽屏共六种比例。
- 在 Linux 离线工具目录运行 `node shoot.mjs /tmp/temple-portraits stills '^(main|upright|profile|kneeling|shrine|night)\.jpg$'`。输出近观、正视、侧视、蒲团仰视、供桌和夜景六个机位。后两者叠加项目的供灯及烟雾，检查礼佛时的遮挡。正视和侧视是额外的检查机位。
- 金箔受窗格、庭院与供灯方位影响。墙面的雨痕、石板边缘、木料纹路及旧漆使用固定空间坐标。到东山门看溪面，再去莲池和后山看光束与薄雾。实时模式随时间变化，全景使用固定采样时刻。
- 重新计算的光照文件应匹配 553,773 个殿堂顶点和 166,757 个地形顶点。保留静态结构的顶点顺序。绣幔和侍立像放在可重新烘焙的殿堂批次内。

## Beta 6 的造像、木作与植被

打开[大雄宝殿近景](http://127.0.0.1:8080/?start=hall&look=detail)，再加上 `&view=panorama` 检查兼容模式。对照昼夜下[主尊](../web/buddha.js)的眉眼、指节与衣纹，留意[金箔纹理](../web/surfaces.js)的接缝和反光。兼容模式的金箔高光随全景一起导出。

从[东山门](http://127.0.0.1:8080/?start=gate)看门楣卷草、莲花与雀替，进殿检查[木雕](../web/halls.js)与柱、梁的连接。走到后山竹径，检查[竹叶和苔石](../web/mountain.js)的轮廓与地面阴影。检查[树冠](../web/trees.js)时切换季节，留意透明叶缘。

### 光照与材质

[天空着色器](../web/sky.js)按观察方向绘制四层山脊和山谷云雾。实时模式可看到云雾缓慢移动，兼容模式保留导出时刻的天空。用 `?start=gate&look=1` 隐藏界面，环顾检查屋脊与远山的轮廓，轻点画面恢复操作。依次检查晴日、夜间和雨雪，留意立方体全景接缝。

[造像](../web/figures.js)以曲面塑造眉眼、手指、衣褶与饰物。[表面纹理](../web/surfaces.js)和[主着色器](../web/shaders.js)将木纹、墙脚水痕和石板接缝固定在物体表面。移动时检查纹理是否稳定，转身观察窗格光束。香烟、余烬和灯焰由 [offerings.js](../web/offerings.js) 和 [local-gifts.js](../web/local-gifts.js) 动态投影。切换机位、缩放、开启减少动态效果后，检查烟根与灯芯是否仍贴合供桌。

### 重新计算环境遮蔽

运行应用时直接读取随包提供的文件。仅在修改几何体或地面高度时需要评估是否重新烘焙。两份数据分别对应不同网格。

| 数据 | 覆盖范围 | 更新方法 |
| --- | --- | --- |
| `web/bounce.bin` | `static` 批次的逐顶点遮蔽，共 634,098 字节 | 保持原批次的位置与顶点顺序。下列工具不会重建此文件。 |
| `web/light.bin` | `courts` 与 `land` 批次的逐顶点遮蔽及 512 × 1536 的地面遮蔽图，含文件头共 1,511,806 字节 | 重新导出场景几何并离线采样，随后更新全景图。 |

Beta 6 将主尊移入 `courts`。从 Beta 5 的 `bounce.bin` 移除了原主尊对应的字节区间 `[89908, 140181)`，其余字节和顺序保持不变。此迁移已完成，无需再次截取。当时的 `light.bin` 覆盖 553,773 个殿堂顶点和 166,757 个地形顶点。

在项目根目录使用 Node.js 和支持 C++17、OpenMP 的 GNU 编译器。以下示例用 6 个线程，可按本机情况调整。编译与中间文件放在临时目录，最后一步才替换 `light.bin`。

```sh
set -e
work=$(mktemp -d)
g++ -O3 -fopenmp -std=c++17 scripts/bake-light.cpp -o "$work/bake-light"
node scripts/bake-light.mjs "$work/courts.raw"
OMP_NUM_THREADS=6 "$work/bake-light" "$work/courts.raw" "$work/light.bin"
cp "$work/light.bin" web/light.bin
node --test tests/lighting.test.mjs
```

[几何导出脚本](../scripts/bake-light.mjs)读取 `icon.bin` 并导出地形高度和场景网格。[采样程序](../scripts/bake-light.cpp)沿法线半球发射不同长度的射线，求取遮挡比例。加载时核对文件头、长度与批次顶点数，无法识别顶点总数不变的重排。调整几何期间可将 [scene-settings.js](../web/scene-settings.js) 的 `useBakedShading` 暂设为 `false`，实时场景和全景导出都会跳过两份数据。确认两份数据与各自网格匹配后恢复 `true`，再重新导出全景并核对昼夜画面。已经生成的全景图不会随开关改变。

The commands above bake only `web/light.bin` for the courts, including the main Buddha, terrain and floor. The original static mesh has its own `web/bounce.bin`. Set `useBakedShading` to `false` during geometry work if either file is stale. Restore it once both sets match, then export the panoramas again. Running the site needs no compiler.

## 本机导出

[离线复现工具](../tools/offline/)和下列浏览器流程共用渲染器和机位。

1. 准备 Node.js 22 或更高版本和支持 WebGL 2、WebP 编码的桌面浏览器。在项目根目录运行 `node scripts/regenerate.mjs`。
2. 在同一台电脑打开终端打印的本地地址。建议先选「仅大殿」，查看 14 张样图。涉及殿外可见的改动时选择「全部场景」，生成 278 张全景图和 90 张材质蒙版。
3. 等待完成，点击「下载 ZIP」，将压缩包解压到临时目录。确认图像有内容，匾额清楚，天空和地面朝向正确。请特别检查昼夜两组大殿正面图。
4. 将解压后 `pano/` 中已确认的图片复制到 `web/pano/`，将 `masks/` 复制到 `web/masks/`，将 `route/` 复制到 `web/route/`，保留未涉及的图片。按 Ctrl+C 关闭导出工具。
5. 运行 `node scripts/regenerate.mjs --check`。它核对文件名、尺寸以及 ZIP 目录结构。再用全景模式检查接缝和供品，再提交更改。请在合并请求中附上对应视角的前后对比图。

工具只接受本机读取请求。模型和图片留在本机，工具不会自动改写仓库。导出时请保持标签页可见。若浏览器图形上下文丢失，可关闭其他占用显存的应用并刷新页面。正面图要求设备支持至少 3072 × 3072 的绘图缓冲区。

## 需要手工核对的部分

- **静态阴影**　比较柱脚、供桌下方和露天前庭的明暗。全景工具只重绘图片，不能重算两份环境遮蔽数据。
- **供桌遮罩**　`web/panorama.js` 的 `altarLayers` 用六个矩形切换香、两盏灯、两束花和愿牌。矩形坐标以 1536 为基准，实际图像会按比例缩放。移动供品或大殿相机后，校准这些边界和 `web/journey.js` 中的交互位置。逐项检查空桌、单盏灯、双灯、供花、愿牌与重置，确认没有裁切或串图。
- **画面差异**　导出工具复用实时着色器、模型和字体，动画时间固定为零。浏览器抗锯齿、纹理过滤、阴影和 WebP 编码可能与原始离线渲染不同。请检查画面，不要求逐字节一致。

## 文件约定

原有 0–6 号机位的文件名由视角编号、昼夜编号、立方体面编号组成。视角来自 `web/positions.js`，昼为 0，夜为 1。面编号从 0 到 5，依次朝向 −Z、+X、+Z、−X、+Y、−Y。上方面朝 +Y 时以 +Z 为上，下方面朝 −Y 时以 −Z 为上。每面为正方形，视场角 90°。

| 视角 | 每面边长 | 特殊文件 |
| --- | ---: | --- |
| 云桥 0 | 1536 | 无 |
| 大殿 1 | 1536 | 正面 100、110 与满供桌 100a、110a 均为 3072 |
| 其余视角 2 至 6 | 1192 | 无 |

## English quick guide

Use Node.js 22+ and a desktop browser with WebGL 2 and WebP encoding. Run `node scripts/regenerate.mjs` and open the loopback address shown. The first button exports 278 faces and 90 material masks. The second renders just the 14 hall images. Download the ZIP, inspect it in a temporary folder and copy the approved files from `pano/` into `web/pano/`, `masks/` into `web/masks/`, and `route/` into `web/route/`. Stop the helper with Ctrl+C and run `node scripts/regenerate.mjs --check`. The check covers names, dimensions and ZIP structure. Inspect seams and offering layers separately.

Check `?start=hall&look=detail` in both live and panorama modes. The new 2048 px front faces at stops 8 and 12–15 and 1536 px side faces at stop 9 are resized by the viewer to fit the device.

After geometry changes, disable stale per-vertex shading in `web/scene-settings.js`. The exporter leaves `bounce.bin` and `light.bin` unchanged. If the altar or hall viewpoint moves, adjust `altarLayers` in `web/panorama.js` and hotspot positions in `web/journey.js`. Verify empty, individual and full offerings in both lighting conditions. Browser rendering and compression can differ from the original offline render.

## 静心堂造像重建

日常运行、测试、打包均使用已提交的网格和封面。只有重建时才需要下列离线工具。先取得[山寺固定版本的原始网格](https://github.com/ChenJiangxi/sansatemple/blob/944fd8f848f72248446402aefc1f58f116fe41ae/public/models/buddha-ming.glb)，将下载的二进制文件放到项目同级目录。在包含 package.json 的目录里运行以下命令。

```sh
npm install --no-save --package-lock=false meshoptimizer@0.25.0 sharp@0.35.6
node scripts/prepare-icon.mjs ../buddha-ming.glb ../icon.bin
node scripts/icon-cover.mjs ../icon.bin ../icon.webp
```

第一步只为离线工具安装依赖。转换脚本按 SHA-256 校验上游文件、解压位置和索引、重建法线、烘焙环境遮蔽。正交近赏取归一化的局部坐标，不使用上游殿堂的世界坐标。封面由同一个渲染器生成，编码器版本不同可能导致 WebP 文件字节有差别。检查重建文件与 web/ 内现有版本后再替换，运行 npm test，复核日夜、侧面、回正和封面过渡。背景图与造像分开维护，来源见 [CREDITS.txt](../web/CREDITS.txt)。

The optional steps above rebuild the packed scan and its initial image. The original gallery stays intact. Do not rename the scan as the procedural statue from the main hall.

## 建筑细节与全景复现

[建筑模块](../web/architecture.js)在原静态网格之后单独构建，使用两次额外绘制处理木作、铜饰、石栏和纹样。需要新构件时请保持现有静态批次的顶点顺序。新构件使用独立材质、场景阴影和一张程序生成的 1024 × 1024 纹样图集。材质编号 22、23、24 分别表示铜件、彩画、石刻。桥栏使用原桥面坡度，双檐瓦当沿屋面曲线逐段布置。

复现本版画面请按上面的本机导出流程选择全部场景。外景、殿内与昼夜都需要更新。当前导出结果使用 Mesa llvmpipe 离线 GLES 3、四重多重采样抗锯齿、2560 像素阴影图和同一套 [渲染器](../web/garden.js)、[着色器](../web/shaders.js)及[相机计划](../scripts/capture-plan.mjs)。WebP 质量参数为大殿正面 89、624 像素侧面 78、其他全景 86、材质蒙版 92。网页工具使用浏览器本机图形环境，输出可复现相同场景及交互坐标，不要求文件逐字节一致。

云桥、大殿和东山门的示意图分别取第 0、1、7 个机位。近景示意图可以调整俯仰角与视场，立方体全景每面固定 90°。

The new construction uses a separate mesh batch and a shared painted atlas. Re-export the complete day and night sets with the browser tool after changing framing, roof profiles or materials. Check that the offerings align in both pairs of altar images before replacing the previous set.

## 四季与香灯

`web/climate.js` 定义季节入口和五种语言。查询参数 `season` 依次支持 `clear`、`spring`、`summer`、`autumn`、`winter`。未设置或无效时先取本机偏好，再回退到春樱。可用 `night=1` 从夜景开始。使用 `?start=walk&view=panorama&season=winter` 强制检查兼容模式。

实时三维的树冠、屋瓦与地面由着色器分开处理。离线导出 `seasonIndex=5` 的材质蒙版，红、绿、蓝三个通道分别代表落叶树冠、屋瓦、铺地。0–6 号机位中的每个室外视点有六张 768 像素方图，昼夜复用。全景着色读取原始像素，来回切换不会反复叠加颜色。缺少蒙版时仍可以看原全景和粒子。改变外景模型后请连同全景图一起重新导出蒙版。

`web/seasons.js` 将落花、雨丝、涟漪、枫叶和雪花投影到镜头。减少动态效果时保留静态季节色调。大殿使用 `web/offerings.js` 单独绘制烟丝和灯焰，可通过 `?start=altar&night=1` 检查。请分别尝试点亮左右两盏灯，确认烟丝跟随香头、人物跪拜时遮挡顺序正确。

`web/audio/` 下的三个 MP3 由静态服务按 `audio/mpeg` 提供。启用环境音后切到夏雨时才加载雨声。切换到其他季节、进入大殿或返回静心堂，会淡出雨声。

## 东山门和山坡上的殿堂

7–22 号机位在 `web/precinct.js` 中定义，图片位于 `web/route/`。文件名为 r、机位号、昼夜号、面号连写，例如 r1200.webp 对应药师殿白天正面。[导出计划](../scripts/route-plan.mjs)按观察方向分配分辨率。

| 机位和面号 | 昼夜文件边长（像素） |
| --- | ---: |
| 弥勒殿 8、药师殿至后山禅院 12–15 的第 0 面 | 2048 |
| 雨花殿 9 的第 1、3 面 | 1536 |
| 其余机位的第 0 面、东山门 7 的第 3 面 | 1216 |
| 其余面 | 624 |

[全景播放器](../web/panorama.js)按屏宽和可用设备信息调整采样。上述 2048 像素的正面在一般窄屏上取 1696 像素，大屏可取 2048 像素，低内存窄屏取 896 像素。雨花殿的侧面通常取 1216 像素，低内存窄屏取 570 像素。

9 个新增室外机位的材质蒙版各有 6 个面，边长 480 像素，命名如 m11-0.webp。中庭与空中视角仍沿用原文件名。

切换俯瞰相机后需重绘该机位的昼夜面与材质蒙版。后山禅院必须加载 icon.bin，中文字匾依赖 plaques.otf 与 ma.ttf。新批次不改变原静态顶点与 bounce.bin 的对应关系。区域剔除只改变索引顺序。

## 导出可编辑的主像

在项目根目录运行下列命令。目标文件需尚未创建。

```sh
node scripts/export-bronze.mjs Shakyamuni.glb
node scripts/export-bronze.mjs Shakyamuni-Hall.glb --attendants
```

第一份含主像、莲座与背光，第二份加入左右侍立像。请在 Blender 的 glTF 导入器中打开。网格按六种材质分组，保留顶点色、坐标与三角形索引，使用标准金属度和粗糙度近似殿内贴金。外部软件的灯光和色彩管理会影响成像。模型用于数字展示，未按实体铸造或打印要求检查封闭性。GLB 导出为单向流程，直接修改导出的模型不会改变在线场景。提交修改时请同步改动 web/buddha.js 或另行讨论导入方案。
