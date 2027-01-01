# 翻译与愿文 · Localization

## 五种界面语言

目前支持简体中文 `zh-Hans`、繁体中文 `zh-Hant`、英语 `en`、日语 `ja` 和泰语 `th`。每种语言都可从静心堂进入礼佛、漫游、静坐、抄经和念珠。抄经底本为玄奘译《心经》简体中文转录本，260 字分 52 行，每行 5 字。语言切换会改变弹窗标题和操作说明。描写的经文、导出图片的题名和落款保持中文。修改底本时请单独提交出处和校勘说明。

## 改一句文案

在 [语言目录](../web/locales/) 中打开对应语言。简体中文为 `zh-Hans.json`，繁体中文为 `zh-Hant.json`。修改冒号右侧的文字，保留字段名。漫游页使用 `tour`，供品、模拟结算、愿文和礼拜使用 `ritual`。

以下三个纯文本字段可选。旧语言包缺少的字段会单独回退到英文。分别检查「漫游指南」、[静观入口](http://127.0.0.1:8080/?start=gate&look=1)和[大雄宝殿近景](http://127.0.0.1:8080/?start=hall&look=detail)。

| 字段 | 显示位置 | 翻译要点 |
| --- | --- | --- |
| `tour.closeup` | Beta 6 新增，仅在七处参拜空间显示 | 用简短动词说明近看造像，区别于开始参拜和静坐。 |
| `tour.observe` | 漫游指南中的静观按钮 | 说明会隐藏界面，避免与静坐计时混淆。 |
| `tour.restoreUI` | 隐藏界面时的短提示和画面的无障碍标签 | 提醒访客拖动可环顾，轻点可恢复操作。手机上也要能读完。 |

全寺导览、各殿互动与静心堂还有以下文案需要分别维护。

| 区域 | 文件与字段 | 检查要点 |
| --- | --- | --- |
| 地图和路线 | [pilgrim.js](../web/pilgrim.js) 中的 `copy` | 保持 23 个站名、操作词和站点说明顺序一致。 |
| 各殿参拜 | [rite-words.js](../web/rite-words.js) 中的 `rows` | 保持每行字段次序，保留愿文清除说明。 |
| 五个入口、观像、静坐和念珠 | [quiet-words.js](../web/quiet-words.js) 中的 `rows` | 每行按 `keys` 的次序用竖线分隔，保留字段数量和顺序，避免在文字内使用竖线。 |
| 直接礼拜、视角切换、选席和邀请 | [hall-labels.js](../web/hall-labels.js) 中的 `rows` | 依照同文件 `keys` 的顺序翻译。区分大众禅堂和小组禅堂，并说明持链接者还需要站点访问权限。 |
| 抄经弹窗标题 | [quiet.js](../web/quiet.js) 中的 `titles` | 与同一语言的「抄经」入口对应。 |
| 抄经操作、提示与进度 | [copybook.js](../web/copybook.js) 中的 `ui` | 保留键名和行号函数 `row(n)` 的动态数字。只写纯文本，禁止 HTML 标记。 |

例如希望新增「愿我今日多一分耐心」，可以在简体中文的 `ritual.wishes` 内追加一句。

```json
"wishes": [
  "愿家人平安健康",
  "愿心中常有慈悲",
  "愿众生离苦得乐",
  "愿我今日多一分耐心"
]
```

这是对象中的局部示例。可放 0 到 8 条互不重复的短句，每条最多 120 个 UTF-16 代码单元，与输入框的计数一致。只提交原创、通用且容易理解的表达。请勿写入真实姓名、联系方式、个人愿文或保证结果的承诺。

## 新增一种语言

以下命令以英语为底稿，建立法语文件并自动登记。命令会拒绝覆盖已有语言。

```sh
npm run locale -- fr en Français FR
```

依次给出新语言标签、底稿标签、语言名称和短名称。命令只登记并创建漫游与礼佛的 JSON 底稿。翻译 `web/locales/fr.json` 中的值，保留所有键。在上表各处按同一语言标签补全静心堂文案，缺失时相应界面会回退到英语。同时更新[静心堂测试](../tests/quiet.test.mjs)和[邀请与视角测试](../tests/sitting.test.mjs)的语言清单，运行 `npm test`。重启 `npm start` 后打开[法语预览](http://127.0.0.1:8080/?lang=fr)。仅生成底稿不算完成翻译。

- 语言顺序由 [index.json](../web/locales/index.json) 决定。程序优先使用网址中登记过的 `lang`，其次读取上次选择，再使用配置默认值。
- 语言文件使用 UTF-8 JSON 纯文本。不要嵌入 HTML、英文双引号、尖括号、& 符号或换行控制符。句内引号可用弯引号。标点限制适用于翻译模板，个人输入的愿文走独立文本显示路径。
- 检查竖屏的静心堂入口、静坐、同坐、选席与邀请提示、两种礼拜视角、抄经按钮、念珠计数、七处参拜空间的近看按钮、模拟支付按钮和进度条。按钮应可读且不遮住人物或供品。翻译涉及礼佛动作时请向相应地区的使用者请教。
- 单个语言包损坏时，浏览器跳过该语言并记录错误。自动测试会报告具体问题，合并前修正。

## English

The five interfaces are Simplified Chinese, Traditional Chinese, English, Japanese and Thai. They share the same 260-character Simplified Chinese tracing sheet of Xuanzang’s *Heart Sutra*. Translate the controls and leave the 52 lines of five characters intact. Propose textual corrections separately with sources.

Edit the values in `tour` for navigation and `ritual` for offerings, wishes and bows. A correction to an existing tour or ritual usually touches one JSON file. In `ritual.wishes`, use up to eight distinct phrases, each at most 120 UTF-16 code units. Keep the text original and avoid personal details.

The command above creates and registers the French tour and ritual JSON from English. Its arguments are the new canonical language tag, source language, display name and short label. Translate the values and keep the keys. Add the same language tag to `rows` in both [quiet-words.js](../web/quiet-words.js) and [hall-labels.js](../web/hall-labels.js), `titles` in [quiet.js](../web/quiet.js) and `ui` in [copybook.js](../web/copybook.js). Keep the field order and pipe separators in `rows` and the dynamic line number in `row(n)`. A missing Quiet Hall translation falls back to English. Update the language list in [quiet.test.mjs](../tests/quiet.test.mjs) and [sitting.test.mjs](../tests/sitting.test.mjs), run `npm test`, restart the preview and visit `/?lang=fr`. Use UTF-8 plain text. Avoid HTML, straight double quotes inside values, angle brackets, ampersands and control characters. Test narrow screens and ask a native speaker to review before submitting.

For temple navigation, translate `copy` in `web/pilgrim.js` and `rows` in `web/rite-words.js`. Keep each stop in its original position, including the aerial camera. Test the map and rites on narrow phones.

Beta 6 adds the optional `tour.closeup` label in the seven worship areas. Use a short verb phrase for a closer view of the statue. Test `?start=hall&look=detail` on a narrow screen. The optional plain-text keys `tour.observe` and `tour.restoreUI` label the button in **How to explore** and the temporary hint and accessible name of the scene. Missing keys fall back individually to English. Keep the hint short enough to explain dragging and tapping on a phone.
