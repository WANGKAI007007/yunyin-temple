# 项目维护 · Maintainer guide

使用 Node.js 22.13 或更高版本。席位测试使用 Node 内置的 SQLite，普通启动和打包无需另外安装数据库。

## 首次建仓

建议仓库名为 `yunyin-temple`，主分支为 `main`。先由项目负责人确认原创部分采用 MIT 许可，核对素材来源与公开范围。项目中的 `private: true` 用于防止误发到 npm，Git 仓库可见性由托管平台独立设置。

在准备好的空仓库中导入**源码包内层目录的所有文件**，包含 `.github/`。如果用 Git 命令行，在解压后的项目根目录运行以下步骤。先检查变更清单，确认只有项目文件。请使用自己的 Git 身份。远程仓库地址由维护者提供，避免包含令牌。

```sh
git init -b main
git add .
git diff --cached --stat
npm test
npm run package
git commit -m "Start Yunyin Temple community edition"
```

确认目的地后，用真实仓库地址替换下面的占位内容，再执行首次推送。已有代码的仓库应先建立独立分支并评审。

```sh
git remote add origin "<repository-url>"
git push -u origin main
```

建议在仓库中启用议题与合并请求评审，保护主分支。首次运行自动检查后，将对应检查列为合并条件。启用私密反馈渠道后再邀请安全报告。不要提交部署凭据、付款记录或真实个人愿文。仓库的访问范围和已部署网站的访问范围分别管理。

## 修改体验设置

在 [web/settings.json](../web/settings.json) 修改并保存，刷新浏览器即可。调整主站前先在独立环境预览。以下是一个完全隐藏模拟结算入口、仅预选莲灯、礼拜一次的配置。

```json
{
  "defaultLocale": "zh-Hans",
  "showSimulatedCheckout": false,
  "initialOfferings": ["oil"],
  "demoAmounts": { "incense": 3, "oil": 6, "flower": 9 },
  "bowCount": 1
}
```

| 字段 | 取值与影响 |
| --- | --- |
| `defaultLocale` | 在语言索引中登记的标签。上次选择或有效的语言参数优先。 |
| `showSimulatedCheckout` | 设为 false 后，选品页隐藏价格和模拟结算按钮，免费进入。设为 true 后模拟结算和免费入口并存。 |
| `initialOfferings` | 可从 incense、oil、flower 选取不重复的项。空数组表示默认直接许愿。仍可在页面手动选回。 |
| `demoAmounts` | 每项为 1 至 99 的整数，表示模拟人民币金额。仅影响本地演示，不能启用真实支付。 |
| `bowCount` | 1 至 9 的整数。影响计数、连续礼拜和回顾页。 |

新增第四种供品涉及图标、模型、进度、贴图遮罩、翻译和测试，需要修改代码。改变佛像、光照和模型位置后参阅[全景导出说明](RENDERING.md)。

## 评审与发布

1. 贡献者在议题中说明问题，独立分支提交修改。维护者检查变更范围、素材许可、宗教用语和隐私。涉及特定传统的内容应邀请了解该传统的参与者复核。
2. [检查工作流](../.github/workflows/check.yml) 针对合并请求、主分支推送、以 v 开头的标签和手动运行执行测试与打包。它只需要读取项目源码。请先审查陌生贡献者提交的脚本和工作流，再决定是否运行。
3. 依次测试中英文、横竖屏、昼夜、模拟支付与免费体验。点亮右灯后暂离，再次进入应保留右灯。全部取消供品应直接许愿。完成三拜后可重来。用虚构愿文测试，刷新后应清除。设备支持时同时测试实时 3D 和全景模式。再用 `?start=bow` 核对直接礼拜、人物视角和第一视角，用 `?start=together` 核对选席、组内邀请和离席。
4. 维护者合并后，变更记录和 `package.json` 使用同一版本号。通过 `npm run package` 可生成静态网页 ZIP。工作流在非合并请求运行通过后会保存网页包供检查，不会改动任何运行中的网站。
5. 自 Beta 23 起，每个交付版本均需同步 GitHub。核对主分支文件树、版本号及自动构建结果，在交付说明中附上合并请求或提交链接。保留上版网页包及对应 Git 标签。更新时整体替换该项目的静态目录，避免新旧脚本与翻译混用。若出现问题，恢复上版目录后重新核对入口和完整流程。

## 共修服务升级

从 Beta 1 升级时，静态版直接替换完整 `web/`。本地同坐应同时更新前后端并重启服务，重启将释放该进程中的全部席位。共享部署另需按[同坐迁移说明](SHARED.md#部署共享服务)创建 D1 表、接入同源路由，再启用前端同坐入口。先在独立环境验证两位访客加入同一小组、不同小组互不干扰、满席和断线回退。若需临时停用共修，移除入口标记并停用席位路由，保留数据库迁移历史。

## 维护边界

- 开发服务器默认只监听本机地址。可信局域网测试可按[同殿静坐说明](SHARED.md)指定 TEMPLE_LAN，其他场景可使用独立静态预览站。静态服务器应正确提供 JS、JSON、TTF、WebP 和二进制文件的类型。
- 程序自身不要求账户。托管站点可以独立设置访问权限。项目不含收款、捐赠或储值服务。账号与形象存储见[部署说明](AVATAR.md)，Node 版使用项目外的 SQLite，D1 版将形象与临时席位分表保存。不得将愿文写入日志、网址、统计脚本或第三方服务。托管服务自身的请求日志应单独核对。
- 开源许可与实际运营是两件事。决定在哪些地区对外提供服务前，维护者应按当地要求核实可提供的内容与服务范围。涉及收款的设计需要另立项目评估。

## English summary

Use Node.js 22.13 or newer. Import the extracted source, including the hidden `.github/` directory, into a fresh repository after confirming license and ownership. Protect the main branch and request reviews. The suggested checks run on pull requests, pushes to main, version tags and manual runs. No workflow deploys the site. Use `npm test` and `npm run package`, then preview and retain the previous static package before any deployment.

For optional shared seats, update both client and server. See the [shared deployment guide](SHARED.md#english) for D1 migration, the same-origin route, and access boundaries. Keep invitation links out of issue reports.

The settings example above hides the simulated checkout, preselects the lamps and uses one bow. `initialOfferings` accepts any subset of the three supported IDs. `demoAmounts` uses integer demo values from 1 to 99. `bowCount` accepts 1–9. Keep private testing data and hosting credentials out of the repository.
