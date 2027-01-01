# 云隐寺 · Linux 离线渲染

这个可选工具用 Mesa 的 EGL / GLES 3 软件渲染，在无显示器的 Linux 主机上导出全景图和固定机位近照。模型、着色器和相机均来自当前项目。日常浏览、网站部署和浏览器导出不需要此处的依赖。

在本目录使用 Node.js 24 和系统提供的 `libEGL.so.1`、`libGLESv2.so.2` 及 Mesa llvmpipe。安装前可审查此目录下的依赖清单。云隐寺的浏览器代码不会调用本地系统库。使用固定版本的 Koffi 调用系统图形库，本适配器仅覆盖项目用到的 WebGL 2 方法。

```sh
npm ci
node shoot.mjs /tmp/yunyin-check stills '^(face|gate|shrine)\.jpg$'
node shoot.mjs /tmp/yunyin-gallery stills
node shoot.mjs /tmp/yunyin-cubes pano
node shoot.mjs /tmp/yunyin-study study
```

输出目录必须为空或尚未创建。可用 `PB=960` 调整静帧宽度，默认 1280 像素，比例 8∶5。全景按导出计划确定尺寸。默认抗锯齿为 4 倍，设置 `LP_NUM_THREADS=4` 可限制软件渲染线程。全套导出需数分钟，依 CPU 而异。

检查静帧、正面供桌的两种状态和昼夜图。另将最后一步生成的两张近观细节图放到 web/ 根目录。按[渲染说明](../../docs/RENDERING.md)替换 `web/` 内同名目录中的文件，然后在项目根目录执行 `node scripts/regenerate.mjs --check` 和 `npm test`。更改场景几何后，先按说明重新计算环境遮蔽。
