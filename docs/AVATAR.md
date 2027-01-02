# 我的形象 · My avatar

## 从静心堂进入

在首页选择「我的形象」。可左右拖动人物，或选中预览后按左右方向键旋转。「全身」看衣摆，「近观」看面容，点「试礼一拜」观察伏地姿态。手机可在下半屏滑动选项。开启系统减少动画时，试礼显示伏地定格。

脸型 3 种、发式 4 种、肤色 4 种、衣式 3 种、衣色 6 种、念珠 3 种，另有年龄外观、体型、衣缘纹饰各 3 种，共 69,984 种组合。年龄外观只决定造型，无需填写出生日期。模型采用米制关节和软件深度光栅，参数化生成，未使用访客照片。尚不支持上传照片、自拍捏脸或多人漫游。

选择「保存形象」或「在本机使用」，关掉编辑窗口。到「礼佛」内选「直接礼拜」，在旁观视角看自己合掌、跪下和起身。独坐与同坐时，本人位置也会使用这套形象。其他同坐者只看到匿名席位。

在「漫游」中点「第三人称」或按 C 切换视角，偏好保存在此设备。点「步行至大殿」即可从东山门自动入寺。轻点场景停止，拖动环看人物，摇杆或 WASD 控制前进方向。在地图上还可选中其他建筑，选择「沿路步行」。俯瞰、近观和殿内互动使用独立镜头。

[全景模式](http://127.0.0.1:8080/?view=panorama&start=gate&perspective=third)提供「逐站到大殿」，在固定机位绘制相同的三维形象。自由行走需要 WebGL 2。开启减少动态效果后不自动行走或切换站点。

## 保存方式

| 入口 | 保存方式 | 跨设备条件 |
| --- | --- | --- |
| 解压发布的静态网页包 | 访客选择「在本机使用」，浏览器保存 9 项选项 | 仅当前站点和浏览器 |
| 源码运行 `npm start` | 在形象面板注册或登录本站账号，然后保存 | 两台设备访问同一台服务，以同一账号登录 |
| 已接入平台登录的托管站点 | 使用站点登录，进入已登录状态后保存 | 同一站点、同一平台账号 |

不同服务器的账号独立。只同步明确保存的外观，不从愿文、礼佛行为或同坐状态生成个人资料。登录跳转时可在当前标签页暂存未保存的外观。关闭编辑窗口时可以放弃改动。共享设备请退出登录，游客外观在清除该站点的浏览器数据后消失。

## 自部署

使用 Node.js 22.13 或更高版本，运行 `npm start`，打开 [形象面板](http://127.0.0.1:8080/?profile=1)。无需第三方登录密钥。首次使用可选「登录 / 注册」中的「注册」。用户名 2–24 个字符，按 Unicode NFKC 归一并忽略大小写。请使用独立密码，长度为 10–128 个字符。当前版本没有邮箱找回功能。

- 在项目外的私有持久化目录设置 `TEMPLE_ACCOUNT_DIR`，默认使用 `~/.yunyin-temple/accounts.sqlite`。保留该目录即可在升级后继续使用。备份需按私有数据保管，不能复制到 `web/` 或提交仓库。
- 账号库保存用户名、独立盐值、scrypt 校验值和形象选项。浏览器使用 HttpOnly 会话 Cookie，服务端保存会话摘要，有效期 7 天。退出使本设备的该次会话失效。其他设备可继续使用自己的会话。
- HTTPS 部署时将 `TEMPLE_ORIGIN` 设置为外部站点根地址，例如 `https://temple.example`，反向代理保留公开 Host 并转发到回环地址的 Node 服务。启用该设置后使用 Secure Cookie。限制外部注册和登录请求速率。开发服务的 `TEMPLE_LAN` 仅用于可信局域网临时测试，不要在明文连接输入真实密码。
- Node 路由为 `GET /api/me`、`POST /api/register`、`POST /api/login`、`POST /api/logout`、`PUT /api/avatar`。仅在带 `data-identity` 的服务端入口启用。静态入口不探测账号接口。
- 托管站点可使用 `scripts/avatar-d1.mjs` 的 `hostedAvatar(request, db, subject)` 适配器。迁移时执行 `avatarSchema`，把经平台服务端验证的站内用户标识作为 subject 传入。读取和写入分别挂载在 `GET /api/me` 与 `PUT /api/avatar`。入口使用 `data-identity="hosted"` 和平台生成的 `data-login`、`data-logout` 路径。不要采用客户端提供的账号或授权头作为身份。
- 服务端仍兼容旧版六项外观。旧档补为青年、匀称、素边，保存时再写入九项。新版请求示例为 `{ "avatar": { "face": 0, "hair": 0, "skin": 1, "robe": 0, "color": 0, "beads": 1, "age": 0, "build": 1, "trim": 0 } }`。客户端另带预期账号标记，防止切换标签页后误存至他人账号。

## English

Open **My avatar** in the Quiet Hall. Choose a face, hairstyle, skin tone, robe, color, prayer beads, age appearance, build and trim. A six-field save remains readable. New choices are persisted on the next save. Drag to rotate, switch to full view or preview a bow. Save, then return to the hall to bow in third person or take a seat. Other participants continue to see anonymous seats. In Explore, use C to toggle the third-person camera. WebGL 2 supports free movement and automatic walks. The lighter panorama tour moves between fixed stops.

A static export supports on-device preferences. To run the account service, use Node.js 22.13+ and `npm start`. Sign up at [My avatar](http://127.0.0.1:8080/?profile=1&lang=en). Use the same server and account on each device. Keep `TEMPLE_ACCOUNT_DIR` outside the checkout and serve through an HTTPS reverse proxy with the original Host and matching `TEMPLE_ORIGIN`. Sessions expire after seven days. Password recovery is not included. A hosting platform can supply its own verified identity through the D1 adapter. Avatar storage excludes wishes, payments and sitting history.
