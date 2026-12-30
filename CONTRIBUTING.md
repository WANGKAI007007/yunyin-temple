# 参与云隐寺 · Contributing to Yunyin Temple

欢迎从一个词、一张效果图或一次测试开始。即使不会写代码，也能通过仓库里的 Issue 提交建议。线上寺院只供体验，改动通过仓库里的 Pull Request（PR）评审。

Start with one phrase, a visual study or a test. You can open an issue without writing code. The live temple is for visitors. Changes go through pull request (PR) review in the repository.

## 选一个入口 · Pick a starting point

- **翻译 · Translation**<br>
  写清语言、原句、建议译法和使用场景。修改 `web/locales/<tag>.json`，新增语言时同步更新 `web/locales/index.json`。详见[翻译指南](docs/LOCALIZATION.md)。<br>
  Include the language, original line, proposed wording and context. Edit the locale file and register new languages in the index. See the [localization guide](docs/LOCALIZATION.md).
- **美术 · Visuals**<br>
  可以从莲灯的光色、香烟或花瓶比例入手。附同一机位的新旧画面，说明手机表现。模型、贴图和音效请注明作者、出处、许可、改动及署名要求。<br>
  Try lamp lighting, incense smoke or vase proportions. Compare the same camera angle and note mobile performance. Document the creator, source, license, modifications and required credits for each asset.
- **文化校阅 · Cultural review**<br>
  请标明传统、地区和资料出处，说明不同解读。例句可写成“在某地的某一传统中……”。三拜是本演示的流程，其他传统可以另提方案。<br>
  Identify the tradition, region and references. Explain variations. Three bows are one choice for this demo. We welcome proposals for other practices.
- **测试 · Testing**<br>
  试试先点右灯、暂离再返回。右灯应保持点亮，左灯仍可操作。报告浏览器、屏幕方向、语言及漫游模式，隐去私人信息。<br>
  Light the right lamp first, pause and return. It should stay lit with the left lamp still available. Report browser, orientation, language and viewing mode. Redact identifying details.

## 本地验证 · Local checks

使用 Node.js 22 或更新版本，在项目根目录运行下列命令。用浏览器打开终端显示的本地地址。

With Node.js 22 or newer, run these commands from the project root. Open the local address printed in your terminal.

```sh
npm test
npm start
```

## 从建议到合并 · From idea to merge

1. 搜索已有 Issue。较大改动先附草图或验收步骤。<br>
   Search existing issues. For larger changes, share a sketch or acceptance steps first.
2. Fork 仓库，为单一改动建分支。用虚构文本测试，保留免费体验、模拟支付和愿文仅在当前页面保存的设定。<br>
   Fork the repository and branch for one change. Use invented examples, keep the free path and simulated checkout, and keep wishes in page memory.
3. 提交 PR，关联 Issue，列出验证结果和未测项。原创贡献按项目的 MIT 许可提交。第三方材料保留原许可，授权不明时先提供来源链接。<br>
   Open a PR with the issue, results and untested cases. Submit original work under the project's MIT license. Retain third-party terms. If permission is unclear, share a source link first.
4. 维护者核对测试、来源和体验后合并。涉及宗教表达的修改，请熟悉相应传统的参与者协助校阅。<br>
   Maintainers review tests, sources and visitor experience before merging. Seek review from someone familiar with the relevant tradition for changes to religious content.

请遵守[社区行为准则](CODE_OF_CONDUCT.md)。 · Follow our [code of conduct](CODE_OF_CONDUCT.md).
