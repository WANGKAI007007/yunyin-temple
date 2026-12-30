# 翻译与愿文 · Localization

## 改一句文案

在 [语言目录](../web/locales/) 中打开对应语言。简体中文为 `zh-Hans.json`，繁体中文为 `zh-Hant.json`。修改冒号右侧的文字，保留字段名。漫游页使用 `tour`，供品、模拟结算、愿文和礼拜使用 `ritual`。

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

依次给出新语言标签、底稿标签、语言名称和短名称。翻译 `web/locales/fr.json` 中的值，保留所有键，再运行 `npm test`。重启 `npm start` 后打开 [法语预览](http://127.0.0.1:8080/?lang=fr)。仅生成底稿不算完成翻译。

- 语言顺序由 [index.json](../web/locales/index.json) 决定。程序优先使用网址中登记过的 `lang`，其次读取上次选择，再使用配置默认值。
- 语言文件使用 UTF-8 JSON 纯文本。不要嵌入 HTML、英文双引号、尖括号、& 符号或换行控制符。句内引号可用弯引号。标点限制适用于翻译模板，个人输入的愿文走独立文本显示路径。
- 检查竖屏的五个景点、模拟支付按钮和进度条。按钮应可读且不遮住人物或供品。翻译涉及礼佛动作时请向相应地区的使用者请教。
- 单个语言包损坏时，浏览器跳过该语言并记录错误。自动测试会报告具体问题，合并前修正。

## English

Edit the values in `tour` for navigation and `ritual` for offerings, wishes and bows. A correction to an existing language usually touches one JSON file. In `ritual.wishes`, use up to eight distinct phrases, each at most 120 UTF-16 code units. Keep the text original and avoid personal details.

The command above creates and registers French from English. Its arguments are the new canonical language tag, source language, display name and short label. Translate all values, keep the keys, run `npm test`, restart the preview and visit `/?lang=fr`. Use UTF-8 plain text. Avoid HTML, straight double quotes inside values, angle brackets, ampersands and control characters. Test narrow screens and ask a native speaker to review before submitting.
