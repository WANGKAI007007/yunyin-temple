# 变更记录 · Changelog

## 2.0.0-beta.23 · 2027-01-02

- 新增「我的形象」。脸型、发式、肤色、衣式、衣色和念珠共 2,592 种组合，支持旋转、全身、近观和试礼。旁观礼拜与自己的静坐位置使用已保存的三维人物。
- 自部署版新增注册、登录、退出和跨设备读取形象。托管版接入平台身份与 D1 存储。静态版和游客可在本机使用。保留免费礼佛和模拟支付，形象与同坐席位分离。
- 补齐简体中文、繁体中文、英文、日文和泰文。增加身份隔离、前端请求、模型与版本一致性测试。

## 2.0.0-beta.22 · 2027-01-02

- 放宽主尊面庞，沿下颌收圆，调整颈部与头部的衔接，略微俯首。眼仁稍下移，眉下反光随头部角度调整。保持双肩、盘膝、手印和侍立像的造型。
- 补充殿门、殿中、蒲团、斜仰四个透视机位，另有两组正交近观。支持并排同步缩放、滑动、单看、入殿和旋转近观。
- 更新日夜全景、近照及光照数据。检查主尊投影比例，从三个高度向双眼作射线检测，同时验证漫游版与高密度版。

## 2.0.0-beta.21 · 2027-01-02

- 重塑大雄宝殿主尊的眉弓、垂睑、鼻翼、唇角和颧颊。眼仁、眉色、鼻孔暗色和唇线由原有独立几何片改为面部网格上的顶点色。调密眼部采样，保留头颅外轮廓、身体和坐姿。
- 主尊和两尊侍立像各用自己的面部造型函数。原有侍立像与其余造像的导出结果保持一致。
- 新增六组同机位对照，支持滑动、单看、并排联动缩放与同角度近观。保留旧版图录。
- 重新计算近观及殿内光照，更新受影响的全景和固定近照。检查上下眼睑对瞳仁的遮挡、面颊曲线、鼻翼和唇部起伏，测试切换视角及图片加载失败后的恢复。

## 2.0.0-beta.20 · 2027-01-01

- 调整大雄宝殿主尊的下颌、面颊、眉弓、眼睑与唇线，重塑颈纹、肩颈和胸腹过渡。
- 袈裟顺肩下垂，胸前内衣改为向手印收拢的短褶。保留上版的盘膝结构和四大天王站姿。
- 新增五组同机位对照，支持中英文、双图联动、辅助线及跳转近观。原有对照页保留历史渲染。
- 重算漫游及近观的遮蔽光，更新全景、路线和主尊特写。增加两档网格的轮廓、衣料间距和页面切换测试。

## 2.0.0-beta.19 · 2027-01-01

- 重塑释迦牟尼坐像。衣下小腿斜向交叠，双膝承托不同高度的弧褶，衣摆从掌下向莲台散开。两袖按肩、肘、膝的承托位置重新垂落。
- 四大天王分别设置承重侧、跨步深度、膝盖朝向、肩胯扭转和回首角度。法器随握持的手一起转动。
- 新增五尊造像共 20 组同机位对照，支持联动放大、局部近观与返回原角度。保留 Beta 18 对照页。
- 重算近观与漫游的环境遮蔽，更新受影响的全景、路线和近观图片。增加手掌贴合、膝前深度、双足落地、膝踝方向和页面交互的检查。

## 2.0.0-beta.18 · 2027-01-01

- 四大天王重新分配头冠、肩甲、腰封、甲裙和胫甲比例。重塑靴底、膝甲和领口。持物、各指与法器纹饰共用等比变换。
- 大雄宝殿释迦牟尼坐像调整肘部、袖口和膝部衣褶，微抬定印，保留头部、莲台与背光。
- 新增五尊造像的三向全身对照、可拖动水平线、各自的全身近观入口。原有局部对照保留在 portraits.html。
- 更新漫游、近观和兼容全景资源，增加模型范围、承重面、持物、双膝、定印与对照交互回归测试。

## 2.0.0-beta.17 · 2027-01-01

- 雨花殿四尊分别调整眉弓、眼睑、颧颊和视线，收窄鼻翼下方的髭须，调整下颌须根和须梢的走向。
- 护腕末圈沿腕部向内翻卷。近观模型在掌指交界处增加圆滑过渡，重新塑造指节、甲床与屈曲纹。
- 肩甲兽面增加额间花钿与暗刻卷草，护心镜增加细錾痕。切到素胎侧光可观察纹饰的实际起伏。
- 四大天王对照页提供 Beta 16 与 Beta 17 的 24 组同机位图像。支持同步 2 倍放大、拖动平移和分界线对照。保留 `portraits16.html`、`portraits15.html` 历史对照页。

## 2.0.0-beta.16 · 2027-01-01

- 雨花殿四大天王重塑双手、面部肌肉与护甲。每只手的五指独立弯曲，指甲、关节横纹、伸肌腱沿指面起伏，护腕内衬接至腕部。
- 眉弓、眼窝、颧部、鼻翼与咬肌连成起伏曲面。四尊分别调整视线和两侧肌肉的紧张程度。眼部色层独立于漆面磨损。
- 肩甲增加兽面和卷叶浮雕，双护心镜有内外两层莲瓣。重新计算四张近观遮蔽表及漫游光照，更新雨花殿和相邻沿途全景。
- 新增八个手部特写及肩甲、胸甲机位，中文与英文均可用。24 组对照使用相同机位，可从对照页跳至同一角度的实时三维近观。保留 Beta 15 的主尊及天王对照页。
- 新增 40 根手指在两档网格中的掌指相交测试、机位与 48 张对照图的完整性测试。

## 2.0.0-beta.15 · 2027-01-01

- 大雄宝殿主尊重新塑造眉弓、眼睑、鼻梁、颧面与下颌，调整唇角和颈部的衔接。重算主尊两套取景和两尊侍立像的遮蔽。
- 四大天王分别雕出眉毛、髭须、鬓发和颌下须束。甲胄增加搭接甲片、护心镜、卷边肩甲和皮革护腕，铁、铜、皮革、须发分别处理光泽及磨损。
- 近观页的天王取景改为「须眉」和「甲胄」。主尊与四大天王各有三个新旧对照角度，共十五组。对照页可单独查看两版完整画面，支持键盘与触摸拖动。
- 更新殿内光照、近观缩略图与相关昼夜全景。增加针对嵌眼、甲片材质、对照图尺寸和内容的回归测试。

## 2.0.0-beta.14 · 2027-01-01

- 主尊收敛眼睑、唇线和面部高光，重塑眉弓、颧面与下颌的过渡。调整两尊侍立像、弥勒、药师、观音与文殊的面部。观音和文殊的宝冠增加叶片、金边与嵌饰。
- 四大天王的眼窝加深，收暗眼白，重塑冠饰、面颊与胡须。调整腰带高度和腿部比例，用多层甲片表现肩部与裙甲。后山保留原馆藏扫描网格，调整受光。
- 新增「静观」，可切换半身与全身。主尊静观保留七龛背光。十二尊均可在相同机位下拖动比较前后版本。
- 更新近观遮蔽、殿内光照及相关的昼夜全景。修正本地导出工具的宝冠模块清单。

## 2.0.0-beta.13 · 2027-01-01

- 重塑弥勒、药师、观音、文殊、四大天王及两尊侍立像。彩绘层、嵌眼、贴金、法器与甲胄分别着色。后山不空成就佛保留扫描的全部顶点和索引，改善受光与贴金。
- 七处殿堂均可进入三维近观，雨花殿可在四尊天王间切换。近观馆共收录十二尊寺中造像和三件馆藏对照。新增十一尊的新旧对照页。
- 为十尊重塑造像单独计算近观遮蔽，更新寺内光照和相关昼夜全景。支持批量导出十二件 GLB，后山扫描仅在导出副本去除一张重复面。

## 2.0.0-beta.12 · 2026-12-31

- 重塑半掩的眼眸、上睑弧线和眼下至面颊的连续转折，柔化鼻翼、嘴角和下颌。减轻殿内窗光在眼窝处的反射。
- 在金箔下加入随模型固定的铜色与细小磨损，保护面中。重算大殿遮蔽、日夜全景与细节图。
- 三维近观增加眉眼取景与侧光切换，支持中英文、WebGL 和软件绘制。主尊采用高密度曲面，漫游维持原绘制批次。
- 导出命令支持 `--study`。增加面部曲面插值误差检查、光向切换与高密度 GLB 回归测试。

## 2.0.0-beta.11 · 2026-12-31

- 参照国清寺正侧照片及明铜佛图录，重塑主尊的方圆下颌、眉弓、垂睑、鼻翼、朱唇、耳垂和螺发。保留腹前禅定印。
- 扩大青色圆光，在火焰背光上增刻七尊小坐佛。调整尖顶净空、横屏合景、日夜反射和近观材质，重算静态遮蔽与受影响的全景。
- 四件造像均支持仰观。新增中英文三维外链和实拍资料。明代铜佛参考资源未随包分发。

## 2.0.0-beta.10 · 2026-12-31

- 近观页可在云隐主尊和三件馆藏网格之间切换，保留当前观察方向。支持双指操作、键盘、贴金与素胎、中英文界面和离线软件绘制。
- 增加三件克利夫兰艺术博物馆开放藏品、来源图录、重建脚本和数据校验。单独浏览时才会加载选中的馆藏。
- 调整主尊眉弓、眼睑、鼻翼、唇形、耳垂及下颌，重做衣缘卷草与腹前褶皱。重算遮蔽，更新大殿及沿途日夜全景、近观细节图和模型导出。
- 保留五语寺院、原有供养和礼拜流程，付费仍为模拟。

Beta 10 adds a bilingual 3D study viewer with three Cleveland Museum of Art reference meshes, refines the Yunyin sculpture and rerenders the affected panorama views. See [collection notes](docs/CMA.md) and the third-party notices.

## 2.0.0-beta.9 · 2026-12-31

- 根据国清寺正面照片调整大殿主尊。压低顶髻，细化螺发和长耳，重塑眉弓、眼睑、鼻翼、下颌和颈纹。唇部保留少量朱色。
- 重做禅定印的掌心、拇指和手指曲线，补充顶珠及胸前吉祥纹。新增两项模型表面间距检查。
- 更新贴金在侧窗、殿门和供灯下的反射，重新计算遮蔽与大殿昼夜全景。保留四个近观视角和模拟供养流程。手机竖屏近观定印时保留完整佛首，横屏近观宝相时为胸前纹样留出空间。

Beta 9 revisits the main bronze from photographic references, refines the face and the meditation gesture, and updates reflected light, the hall panoramas and both high-resolution views.

## 2.0.0-beta.8 · 2026-12-31

- 大雄宝殿主尊重塑眉眼、鼻翼、双唇、耳垂和螺发。十指、甲床、袈裟、袖口及莲纹采用立体曲面。
- 贴金呈现窗光与供灯反光。重新计算殿堂和地形遮蔽，更新全景，并为兼容模式补充昼夜近观细节图。
- 中、繁、英、日、泰五套界面支持切换宝相、定印、袈裟和合景。可按数字键 1 至 4 或用屏幕按钮切换，退出后恢复原位置及供品。
- 保留原有礼拜和模拟供养。主像为原创虚拟造像，未采用国清寺实物扫描。

Beta 8 refines Shakyamuni's facial relief, mudra, drapery and gilding. The main hall has four close views with optional high-resolution day and night inserts in panorama mode.

## 2.0.0-beta.7 · 2026-12-31

- 重塑大殿主尊的头身比例、面颊、眉骨、眼睑和螺发，保留定印与跏趺坐姿。增加两尊合掌侍立像、朱红火焰背光、绣幔与窗光反射。
- 调整弥勒、四大天王、药师佛、观音和文殊共八尊造像的比例、表情和服饰。
- 支持 `?start=hall&look=group` 查看大殿三尊合景，`?start=hall&look=detail` 近观主尊。改善旋转手机后的视角恢复。
- 细化灰泥、瓦面、木纹、石阶与竹影，溪水和莲池按各自水位渲染，增加林间光束和山雾。重烘焙昼夜全景与四季遮罩。
- 保留原有多语界面、礼佛流程和模拟支付，不采集新的用户信息。

Beta 7 reshapes the seated bronze, adds a flame mandorla, two attendants and silk curtains, refines eight figures in neighbouring halls and updates the garden, materials, air and water. All 23 panorama positions are refreshed.

## 2.0.0-beta.6 · 2026-12-31

- 七处参拜空间增加「近观造像」。进入后保留当前行走位置、视角和供品，轻点或按 V、Esc 返回。五种界面语言均可用，旧语言包自动回退。
- 重塑大殿主像的面部、螺发、垂目姿态、衣领与背光。细化弥勒、药师佛、观音、文殊和四大天王的眉眼、手指及法器周边装饰。保留后山禅院的原扫描网格。
- 金箔材质增加接缝、压痕与窗光反射。主像并入殿堂批次，重新计算殿堂和地面遮蔽。
- 东山门增加木雕、莲花与卷草，殿堂增加雀替和供桌雕饰。细化沿岸草木、竹节、蕨叶及松樱树冠。
- 更新昼夜全景与四季蒙版，提升造像方向的全景分辨率。增加可选的 Linux 离线渲染工具及近景回归测试。

Beta 6 adds shrine closeups with return to the previous view, revised sculptures and gold-leaf shading, carved woodwork, new planting, higher-resolution portraits and optional reproducible Linux exports.

## 2.0.0-beta.5 · 2026-12-31

- 山门与云桥远景加入四层山脊、林冠轮廓、谷雾与昼夜天光。实时渲染会随季节调整山色。
- 细化造像的面部起伏、耳廓、手势、冠饰与袈裟褶皱。为石板、粉墙、木构加入表面纹理，改善殿内窗光和供桌下的阴影。
- 三炷香分别卷烟，香灰贴合香头。灯焰随灯芯倾斜，近看可见焰心与焰根。
- 漫游指南新增「静观 · 隐藏界面」。按 H 可切换，轻点画面恢复操作。支持直接打开 `?start=gate&look=1`。
- 新增殿堂与地面的离线光照数据 `web/light.bin` 及生成工具，保留原有 `web/bounce.bin`。两项静观文案支持旧语言包回退。

Beta 5 adds a view with hidden controls, layered mountain scenery, more detailed sculptures, weathered surfaces, baked contact shadows and revised incense and lamp effects.

## 2.0.0-beta.4 · 2026-12-31

- 东向山门、前庭、中轴五殿、钟鼓楼、梅庭、藏经阁与后山禅院连通。增加三段上坡、侧廊、门柱碰撞和自动步行。
- 七处独立参拜空间。各殿的供品、许愿、读经及礼拜进度分别处理，保持原大殿模拟订单流程。
- 新增五语地图、到访标记和直达链接。兼容模式增加 16 个固定视点，保留各殿互动。
- 全景导出工具覆盖 278 张视图和 90 张材质蒙版。补充路线、造像、供品、交互和导出测试。

Beta 4 connects the east gate and hillside retreat, adds seven worship spaces and a multilingual map, and extends panorama support to the full route.

## 2.0.0-beta.3 · 2026-12-31

- 静心堂佛像新增日夜金铜反射与贴合模型的微纹。大殿主像增加侧窗与供灯反光。
- 三炷香分别升烟。供灯使用分层灯焰、灯芯和局部反光，镜头移动时跟随供桌。
- 新增五种山色、钟鼓和夏雨声。室外材质、飘落物和水面雨纹随季节切换。全景模式使用 36 张独立材质蒙版。
- 新增 `?start=altar&night=1` 夜间供桌预览和 `?start=walk&season=autumn` 秋景入口。保留原有礼佛、独坐、同坐与模拟支付。

Beta 3 adds refined bronze lighting, moving incense and lamp effects, seasonal foliage and weather on both rendering paths, and separate bell, drum and rain sounds.

## 2.0.0-beta.2 · 2026-12-31

- 实时三维漫游增加格扇、铜饰、梁枋彩绘、瓦当和天花细节。
- 新增「直接礼拜」和人物、第一视角切换。礼拜人物按关节姿态合掌、屈膝、俯身和起身。
- 云海禅堂增加可选蒲团和静坐进度。大众禅堂和小组禅堂各有 12 席，可复制小组邀请链接。每人独立选时长，断线可继续独坐。
- [本地 Node 与 Worker + D1 两套同坐服务](docs/SHARED.md)使用相同的席位接口。静态包保留独坐。愿文、笔迹和模拟付款信息均不参与同步。
- 新增 `?start=bow`、`?start=sit`、`?start=together` 入口与 `#room=` 小组邀请。建议使用 Node.js 22.13 或更高版本。

Beta 2 adds architectural detail to the live walk and lets visitors switch between a visible bowing figure and first-person view. Cloud Hall offers a main room and invitation groups with 12 seats each. A local Node server or a Worker with D1 can synchronize seat occupancy and practice timing. Static hosting supports solo sitting.

## 2.0.0-beta.1 · 2026-12-30

- 新增静心堂，提供可转动的不空成就佛三维扫描像、馆藏说明和昼夜光照。保留原有大殿和五处漫游景点。
- 从静心堂点「礼佛」直达供品选择，点「漫游」从云桥出发。保留免费路径、模拟支付和全景模式。
- 新增 1、3、5、10 分钟静坐、108 颗念珠计数和简体中文《心经》描写。五种界面共用同一经文。笔迹可手动导出 PNG。
- 静态网页支持独坐。配套 Node 服务提供[12 席同坐](docs/SHARED.md)，默认仅本机访问，可指定可信局域网地址。愿文、笔迹和模拟支付信息均不进入席位接口。
- 补充[山寺与空山审查记录](docs/REVIEW-V2.md)、[素材来源及许可](THIRD_PARTY_NOTICES.md)，新增造像、计数、呼吸节奏及同坐测试。

The Quiet Hall introduces a rotatable Amoghasiddhi scan, timed sitting, a 108-bead counter and a Simplified Chinese *Heart Sutra* tracing sheet with PNG export. The five interface languages share one tracing text. The walk, free ritual and simulated checkout remain available. Static hosting supports solo use. The optional Node server offers 12 shared seats on one computer or a trusted LAN. Wishes, strokes and checkout details stay on the page.

## 0.1.0 · 2026-12-30

首个独立社区版，以云隐寺 V2 体验为基础。社区版单独编号。

- 保留五个景点、日夜切换、环境音、实时 WebGL 2 和全景模式。
- 保留供香、双灯、供花、许愿、跪拜、免费体验及模拟结算。
- 拆分五种界面语言，提供新增语言命令、配置检查和内容校阅模板。
- 新增本地启动、全景图导出、网页打包、自动测试和贡献评审工作流。

First standalone community edition based on the V2 demo. It includes five locales, configurable offerings and bows, free and simulated routes, tests, panorama tools, and contribution templates.
