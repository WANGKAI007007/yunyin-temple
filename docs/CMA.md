# 克利夫兰艺术博物馆三维造像

三件几何模型均取自克利夫兰艺术博物馆（The Cleveland Museum of Art）公开 API 所列的 GLB。馆方将这三件藏品标记为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，[开放政策](https://www.clevelandart.org/open-access) 中的 “Open Access in 3-D” 明确涵盖公版藏品的三维影像。数字展陈保留原作形制，另行设置材质、照明与镜头。三件均为馆藏参考作品，国清寺的造像另有其历史和形制。

| 馆藏与原始文件 | 年代与材质 | 导出顶点 / 三角面 |
| --- | --- | ---: |
| [坐佛 1973.85.a](https://www.clevelandart.org/art/1973.85.a) · [GLB](https://3d.clevelandart.org/1973.85.a/mobile/1973.85.a.glb) | 日本平安时代，12 世纪，漆金木雕。左手后配，馆方推测可能为药师佛或释迦牟尼佛 | 137,483 / 274,993 |
| [释迦牟尼佛 1986.7](https://www.clevelandart.org/art/1986.7) · [GLB](https://3d.clevelandart.org/1986.7/mobile/1986.7.glb) | 日本平安时代，约公元 900 年，木雕髹漆，残留彩绘 | 75,183 / 150,384 |
| [释迦与弥勒造像碑 1993.108](https://www.clevelandart.org/art/1993.108) · [GLB](https://3d.clevelandart.org/1993.108/mobile/1993.108.glb) | 中国北齐，约公元 570 年代，彩绘大理石。正面为释迦立像，背面为思惟像 | 267,078 / 534,028 |

## 重建

进入仓库的 `tools/` 目录。从上表的 GLB 链接下载三份原文件，以原文件名存入脚本所在目录的 `source` 子目录。以下命令使用 Python 3.12，离线读取三个 GLB，核对 SHA-256 后解码。

```sh
python -m pip install numpy==2.3.5 DracoPy==2.2.0
python build_cma.py --source-dir ./source --output-dir ../web/studio
```

转换保留全部独立点位和非退化三角面，合并纹理接缝重合点，移除坐佛原文件中面积为零的 3 个三角面。模型高为 1，底面 y = 0，x 和 z 按包围盒居中，正面朝 +z。每个 `.bin` 文件按小端序存放两个 uint32 数值 V、F，接着是 V 个 float32 三元组坐标与 F 个 uint32 三元组索引。索引从 0 起，外侧逆时针。查看器可根据三角面重建法线。

## 近观镜头

每组数字依次为目标 x、y、z 和正交取景高度。右手指佛像自身的右手。横向较窄的视口可适当增大取景高度。

| 馆藏号 | 佛首 | 右手 |
| --- | --- | --- |
| 1973.85.a | 0, 0.836, −0.128, 0.390 | −0.164, 0.449, 0.083, 0.270 |
| 1986.7 | 0, 0.820, −0.180, 0.405 | −0.242, 0.490, 0.125, 0.290 |
| 1993.108 | 0.002, 0.645, −0.008, 0.184 | −0.066, 0.454, 0.030, 0.152 |

## 复核方式

运行 `npm start` 后访问 [造像近观](http://127.0.0.1:8080/bronze.html)。用 `?work=1973.85.a&view=face` 指定坐佛头部。切换至 `?work=1993.108&view=full&finish=clay&render=cpu`，确认无 WebGL 时正面与背面仍有不同的浮雕。真实馆藏的保存状态以馆藏页为准。预览缩略图使用同一批几何数据另设灯光渲染。
