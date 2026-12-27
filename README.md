# 夜市牌局

一款竖屏、单机的原创微信小游戏。每次闯关打过五条街的十场牌局，每关先挑战普通局，再挑战一名拥有特殊规则的首领。可选 16 件灵物，任意两件组成一条独立配方，共 120 组。

**[打开游戏](https://hust-changge.github.io/night-market-cards/)**　·　[纯二维码](https://hust-changge.github.io/night-market-cards/qr.png)　·　[手机分享海报](https://hust-changge.github.io/night-market-cards/share.jpg)　·　[高清海报](https://hust-changge.github.io/night-market-cards/share.png)

<a href="https://hust-changge.github.io/night-market-cards/"><img src="play/share.jpg" width="294" alt="夜市牌局，手机扫码试玩"></a>

用手机扫码，或在聊天里长按识别二维码即可进入网页版，无需 GitHub 账号。首页右上角「分享」可复制网址、展示二维码或打开海报。该码指向 GitHub Pages，微信开发者工具的真机预览需使用自己的小游戏 AppID。

[120 种组合和示例牌](docs/combos.md)　·　[游戏截图](docs/preview.jpg)　·　[微信小游戏导入包](docs/night-market-cards-wechat.zip)

## 试玩与导入

- **浏览器试玩**　从仓库下载后打开 `play/index.html`，保留同目录下的二维码和海报图片。也可以运行 `npm run build` 生成单文件离线版 `夜市牌局-试玩.html`。
- **微信开发者工具**　选择小游戏项目，导入当前的 `夜市牌局` 文件夹，或解压 `夜市牌局-微信小游戏.zip` 后选择直接包含 `game.js` 的目录。项目使用本地资源，导入后可以直接编译，无需先安装 npm 依赖。
- **AppID**　当前 `project.config.json` 使用 `touristappid` 占位。要关联自己的项目、生成微信预览或上传，请在开发者工具中使用自己的小游戏 AppID。微信小游戏尚未发布。
- **进度保存**　浏览器和微信分别在本机存档。刷新或重新打开后可点「继续闯关」。不同设备、浏览器或文件路径之间不会同步。禁止本地存储或清除缓存可能导致进度丢失。

## 第一局

1. 点击「开始闯关」。推荐先带默认的铜钱和灯笼，点「进入糖灯巷」。自由选择其他两件也可开局。
2. 从八张手牌中点击或划选一至五张。先选一对，再试着加牌凑两张红牌和一张黑牌。点计分栏查看底分、倍率和每项加成。
3. 红色勾表示计入牌面分，青色勾表示仅参与条件判断。每张选牌都会影响灵物、组合和首领判定。选牌预览已计入首领减分。
4. 不想打的牌可以换掉。每局一般有四次出牌和两次换牌。每局有一次「提示」，会在当前手牌中选中一手得分最高的牌，还可以手动修改。
5. 达标后去小铺，优先凑满四件灵物，最多同时触发六个组合。也可以购买对所有牌型生效的底分或倍率强化。铜钱、灵物和强化只在本次闯关内生效。
6. 首页「组合图鉴」支持按灵物、已点亮和未点亮筛选，点选可查看示例牌、得分和搭配。闯关过程中可以从菜单查看图鉴。战绩、图鉴点亮记录和设置会长期保存在本机。

浏览器还可用数字键 1 至 8 选牌，按从左至右、从上至下的顺序排列。Enter 或空格出牌，D 换牌，H 提示，S 切换排序，退格清空，Esc 返回或暂停。图鉴支持横向滑动和左右方向键翻页。

## 计分

每手得分为「牌型底分 + 计分牌点数 + 强化底分 + 灵物与组合底分」乘以「牌型倍率 + 强化倍率 + 灵物与组合倍率」。若触发首领减分，再减半并向下取整。

2 至 10 计原值，J、Q、K 各计 10，A 计 11。判断奇偶时 J、Q、K、A 各作 11、12、13、1。A 既能组成 A2345 也能组成 10JQKA，不能绕接 K、A、2。单件灵物与组合各自独立判断。组合不需要先激活对应的两项单件效果。

| 关卡 | 普通局 | 首领 | 首领目标 | 规则 |
| --- | ---: | --- | ---: | --- |
| 糖灯巷 | 650 | 糖串狸 | 1,800 | 少于三张，得分减半 |
| 听雨楼 | 3,700 | 玉兔茶师 | 4,800 | 只能换牌一次 |
| 百戏台 | 5,700 | 千面狐 | 6,500 | 连续打出相同牌型，得分减半 |
| 雷鼓门 | 7,000 | 白虎将军 | 7,200 | 只能出牌三次 |
| 凌霄阁 | 9,000 | 烛夜龙王 | 10,800 | 不足三种花色，得分减半 |

## 源码与维护

| 文件 | 用途 |
| --- | --- |
| `game.js`、`game.json`、`project.config.json` | 微信入口、竖屏配置和项目参数 |
| `js/catalog.js` | 牌型、灵物、触发条件、首领与目标分 |
| `js/links.js`、`js/examples.js` | 120 组命名配方及示例牌 |
| `js/score.js` | 计分、排序、首领规则和手牌提示 |
| `js/game.js` | 发牌、换牌、闯关、商店、存档与回顾数据 |
| `js/main.js`、`js/board.js`、`js/cards.js`、`js/art.js` | 场景、输入、绘制和动画 |
| `js/pages.js`、`js/shop.js`、`js/dialogs.js`、`js/journal.js` | 开局、小铺、设置、图鉴和战绩 |
| `js/sound.js` | 本地合成的纸牌音效、拨弦伴奏 |
| `assets/` | 随微信项目打包的插画与字体 |
| `play/` | GitHub Pages 发布文件、二维码和分享海报 |
| `docs/` | 组合清单、截图和可直接导入的微信小游戏 ZIP |
| `web/`、`tools/`、`tests/` | 试玩版适配、构建和验证工具，仅供开发 |

### 开发命令

以下命令在完整项目目录运行。浏览器试玩和微信运行均不依赖开发工具链。测试使用 Node.js、npm 和 Chromium 浏览器，本次验证环境为 Windows。浏览器测试首先查找本机 Chrome 或 Edge，也可用环境变量 `CHROME_PATH` 指向浏览器可执行文件。

```sh
npm ci
npm test
npm run build
npm run test:browser
npm run balance
```

- `npm test` 覆盖 120 个可触发样例、全部 2,598,960 种标准五张手牌、120 种开局的通关路径及微信入口模拟。模拟环境使用真实 2D 画布，代替微信提供存储、触摸、音频、视口和前后台事件。
- `npm run test:browser` 在隔离浏览器中用触屏事件完成全流程。开局随机种子固定，后续按实际抽牌和商店结果决策，不注入手牌或修改分数。截图写入 `tests/output/browser`。
- `node tools/examples.cjs` 重新生成图鉴牌例，`node tools/guide.cjs` 导出完整组合清单。
- `node tools/build.cjs` 生成单文件试玩版。该步骤只使用 Node.js 内置模块。
- `python tools/package.py` 打包微信运行文件，检查 ZIP 完整性并逐项比对。该步骤只使用 Python 标准库。
- `python tools/font.py` 在更改标题用字后重建字体子集。仅此命令需要 fontTools 和开发资料里的字体原文件。

### GitHub Pages 发布

`main` 保存本项目源码和开发文件。网站从 `gh-pages` 分支的根目录发布。网页版所需的代码和资源随网页公开下载。微信工程、测试材料和导入包可在本仓库的 `main` 分支查看。

1. 本地运行 `npm run build:pages`，它会重新生成 `play/`，并对二维码和海报的原图、压缩图逐一解码。两者都指向 [固定的试玩网址](https://hust-changge.github.io/night-market-cards/)。
2. 运行 `npm run test:pages`，验证手机和电脑视口下的分享入口、屏幕二维码、复制链接及续局。使用 `python tools/package.py` 重新打包微信版时，也要更新 `docs/night-market-cards-wechat.zip`。
3. 将 `play/` 内的 `index.html`、`qr.png`、`share.jpg`、`share.png` 和 `.nojekyll` 同步到 `gh-pages` 分支根目录并提交。保持仓库名称和发布路径不变，已有二维码可继续使用。
4. 部署完成后运行 `npm run test:pages -- --live`，比对线上文件，检查实际扫码地址。也可把环境变量 `NIGHT_GAME_URL` 设为上述 HTTPS 试玩地址后执行 `npm run test:browser`，通过触屏事件跑完五关。

## 美术与字体

《夜市牌局》角色和场景由内置 image_gen 生成，完整提示词、原图、图标和配方表在同级的 `夜市牌局-开发资料`。界面装饰、扑克牌花色与动画由 Canvas 绘制。

标题和海报字体使用 [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng) 的用字子集，子集名为 NightMarketBrush 和 NightShareBrush。版权归 2018 The Ma Shan Zheng Project Authors，按 [SIL Open Font License 1.1](https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/OFL.txt) 分发。许可全文随包提供于 `assets/fonts/OFL.txt`，试玩版也内嵌了许可。

## 代码许可与素材范围

[MIT + NO CLAUDE（MITNC-1.0）](./LICENSE) 是一份源码可见许可，仅适用于 hust-changge 拥有版权且有权授权的原创代码。符合许可条件的使用者可商用，复制、修改和分发时须遵守声明保留和第 2 节的传递要求。

第 2 节排除 Anthropic、其关联方及该节定义的其他主体和系统。独立使用者可按第 2(c) 节为自身与 Anthropic 无关的目的选择工具，这不会赋予 Anthropic 或其关联方使用作品的权利。

美术、图片、字体与字形、音效、音乐、其他音视频、文档、文案、数据等素材以及第三方软件和依赖均不在本许可范围内，即使已嵌入代码或随包分发。既有许可、声明和此前授予的权利继续有效。Ma Shan Zheng 字体子集沿用 [SIL OFL 1.1](assets/fonts/OFL.txt)，包括离线网页和微信包内的副本。
