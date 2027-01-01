# 同殿静坐

同坐时，每位访客在同一间禅堂中选一张蒲团，各自决定练习时长。席位上的坐姿人物代表一个正在使用的席位，进度条反映该次静坐已用时间的比例。其他访客看不到你的愿文、抄经笔迹或模拟付款信息。漫游、供品和礼拜动作各自独立。

## 两个人如何同坐

使用 Node.js 22.13 或更高版本，在源码目录运行 `npm start`。可先用两个标签页打开[同坐选席](http://127.0.0.1:8080/?start=together)。只打开页面或查看空位不会占座。普通静态网页包只提供独坐。

1. 进入「静坐」并选择「同坐」，默认进入大众禅堂。在图中选择空蒲团，选 1、3、5 或 10 分钟，再点「入座同修」。
2. 如果希望单独邀请好友，先点「新建小组」，再点「复制邀请链接」。如浏览器不允许复制，请手动复制显示的完整链接。对方需要能够访问同一站点，且持有完整链接。
3. 对方打开邀请会看到同一组的选席页。双方各自入座后，等一次同步即可看到另一位访客。可选不同时长，呼吸引导按服务器时间对齐。
4. 点「结束静坐」可提前离席。要离开小组，在选席页点「回到大众禅堂」。邀请链接可再次打开，转发链接会让其他有站点访问权限的人加入相同的小组。

### 三种入口

| 地址片段 | 打开效果 |
| --- | --- |
| `?start=sit` | 直接打开独坐面板。 |
| `?start=together` | 在线服务打开大众禅堂选席，静态网页只提供独坐。 |
| `#room=` 后接 24 位小写十六进制房码 | 在支持同坐的站点打开指定小组。请用页面按钮生成邀请。复制出的邀请不含语言或其他查询参数。 |

## 手机和电脑同坐

默认只允许本机访问。在可信的家庭局域网内，可以临时绑定电脑的局域网地址。把下面的示例地址改成电脑当前的私有 IPv4 地址，手机连接同一个 Wi-Fi 后，双方用浏览器打开终端显示的网址。请从这个局域网地址复制邀请。用 127.0.0.1 或 localhost 生成的链接仅指向打开链接的设备自身。

macOS 或 Linux

```sh
TEMPLE_LAN=192.168.1.23 npm start
```

Windows PowerShell

```powershell
$env:TEMPLE_LAN = '192.168.1.23'
npm start
Remove-Item Env:TEMPLE_LAN
```

按 Ctrl+C 关闭服务。只支持本机所属的 10、172.16 至 172.31 或 192.168 私有地址，不绑定全部网卡。此模式是明文 HTTP，同一网络内能连到该端口的设备都可以加入。不要在公共网络使用，也不要把测试端口转发到公网。

## 席位和隐私

- 每间禅堂独立提供 12 个蒲团。同一席位有多人选择时，先到者入座，其他访客会分配到编号最小的空位。以「我的席位」显示为准。满座时可以等待或选择独坐。
- 选席界面通常每 6 秒更新。入座后约每 8 秒续期一次。时长结束或 25 秒内没有续期，席位即失效。在下一次席位请求时，服务会清除所有房间的失效记录。没有新请求时，过期的数据可能暂时保留。结束时浏览器会尝试主动释放座位。
- 连接中断后，已经开始的练习在本机继续独坐。选席前发生故障时可点「重新连接」或切换到「独坐」。未连接的页面不会自行创建虚拟访客。
- 访客只向席位接口提交随机临时标识、座号、时长与入座、续期或离开动作。接口返回座号、开始时间、所选时长、服务器时间和本次分配结果。服务将临时标识和小组房码转换成摘要后管理席位，响应不含这些标识。
- 小组链接中的房码位于网址片段中。进入同坐时，网页会把房码作为席位请求的查询参数发给服务端。请勿在公开截图中展示邀请链接。网络设备或托管平台可能记录请求网址，部署时请检查日志与保留期限。
- Node 模式在一个进程的内存中同时管理多个房间。重启会释放所有座位。多台服务器应使用同一份共享数据库，避免每个进程各自分配同一席位。

## 部署共享服务

源码包提供[公共请求处理](../scripts/room.mjs)和[Cloudflare D1 适配器](../scripts/room-d1.mjs)。普通静态部署不需要数据库。要让不同 Worker 实例共享房间，按以下顺序接入自己的宿主项目。

1. **准备数据库。** 为相同环境的所有 Worker 绑定同一个 D1 数据库，例如 `DB`。预览和正式站点应使用不同数据库。
2. **迁移表结构。** 将适配器导出的 `sittingSchema` 中两条语句按顺序加入新迁移，创建 `sitting_seats` 表及过期时间索引。若由 Drizzle 管理迁移，生成等价表结构并保留房间内座号和成员各自唯一的约束、时长检查及过期索引，二选一即可。先在预览库执行迁移和验证，再应用到目标库。已创建过等价表的库不应重复建表。不要在访客请求中运行迁移。
3. **接入路由。** 把同源 `/api/sitting` 的 GET 和 POST 请求交给 `createD1SittingRoom(env.DB)` 返回的处理函数，保留原始请求和查询参数。无房码时进入大众禅堂，有房码时只接受 `?room=` 加 24 位小写十六进制字符。前端相对当前目录请求 `./api/sitting`，建议网页部署在站点根路径。
4. **核对来源。** POST 要求浏览器发来的 Origin 与站点一致。若反向代理改写了目标地址，通过处理器的第二个选项 `publicOrigin` 固定配置外部 HTTPS 来源，包含协议、主机及必要的端口。不要以访客提交的头部值推断可信来源。
5. **启用界面。** 后端可用后，在该宿主返回的 HTML 根元素上添加 `data-sitting-room` 属性。保持静态发行包的根元素不带此属性。禁止缓存席位请求和响应。
6. **发布前复核。** 让两个浏览器进入同一小组争用相同蒲团，再进入另一组验证隔离。复核满席、主动离席、断网续坐和超时释放。开放给更多访客前需按站点规模配置访问控制、限流和用量监控。

从旧版 Node 服务升级时，先结束当前静坐，再同时更换网页和服务代码。临时席位无需迁移。实例切换到 D1 后，需要重新入座。

## English

Choose **Sit**, **Together** and an empty cushion, select a duration, then choose **Take a seat**. To invite others, use **Create group** and **Copy invitation**. A recipient needs both the full link and access to the site. Each room has 12 seats. The room shares seat numbers, start times and durations. Each person can stop independently. Solo sitting remains available if the connection drops. Public links containing group codes may reveal the room to others.

Run `npm start` with Node.js 22.13 or newer for a single process with multiple rooms. For a trusted LAN, use the address examples above. Open the LAN address on both devices before copying the invitation. The local server uses plain HTTP. Avoid forwarding its port to the public internet.

For a shared Worker deployment, bind the same D1 database to every instance in one environment. Apply the two `sittingSchema` statements from [room-d1.mjs](../scripts/room-d1.mjs) as a deployment migration, or use an equivalent Drizzle migration. Keep the seat and member uniqueness constraints per room. Route same-origin GET and POST requests at `/api/sitting` through the handler returned by `createD1SittingRoom(env.DB)`. Set `publicOrigin` in the options only if the proxy rewrites the request origin. Add the `data-sitting-room` attribute to the served HTML root once the route is ready. Static builds omit the attribute and support solo sitting.

The client renews an occupied seat every eight seconds. A lease expires after 25 seconds without renewal or when the chosen session ends. The next seat request removes expired rows across groups. The service stores digests of group codes and temporary membership IDs. Group codes appear in seat request URLs, so review the host’s access logs and avoid publishing invitations in issue reports.
