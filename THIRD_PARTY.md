# 版本、署名与使用许可

《三国演义 · 山河人物志》将程序、古籍、图像、地图与字体装订在同一份 HTML 里。**[MIT](LICENSE) 适用于本项目的原创程序，不改变其他作品的许可。** 屏幕截图也包含下列作品，请保留相应署名。

离线时，打开页脚的 **版本与出处** 可查书目、处理方式、原页链接、字体许可及 MIT 全文。联网时可直接看[出处页](https://ctcrst.github.io/Sanguo_Atlas/#sources)。仓库中的 [sources.json](src/data/sources.json) 列出各来源的 `id`、用途与访问日期；[art.json](src/data/art.json) 逐幅记录文件名、图源、扫描页、题解或馆藏号。画中人物的名称是图像索引，不是对其真实容貌的鉴定。

## 正文、名录与导读

古籍原作已进入公有领域。感谢中文维基文库、中文维基百科各条目的贡献者。链接指向原条目，贡献者名单和历次修订可由条目的「查看历史」查阅。

- 罗贯中《[三國演義](https://zh.wikisource.org/wiki/三國演義)》，毛纶、毛宗岗评改系统的一百二十回本。另录《序》《[讀〈三國志〉法](https://zh.wikisource.org/wiki/三國演義/讀《三國志》法)》《凡例》。按总目编题，移除网页标记，将部分长段分段；卷内异题另注。
- 陈寿撰、裴松之注《[三國志（維基文庫點校本）](<https://zh.wikisource.org/wiki/三國志_(維基文庫點校本)>)》六十五卷。取正文与夹注的阅读层，建立卷内分传索引，未收入网页脚注跳标和校勘附件。陈寿正文、裴注所引诸家记述和小说演绎不能混为一种史料。
- 杜甫《[蜀相](https://zh.wikisource.org/wiki/蜀相)》《[八陣圖](https://zh.wikisource.org/wiki/八陣圖)》，苏轼《[念奴嬌](<https://zh.wikisource.org/wiki/念奴嬌_(蘇軾)>)》《[前赤壁賦](https://zh.wikisource.org/wiki/前赤壁賦)》《[後赤壁賦](https://zh.wikisource.org/wiki/後赤壁賦)》，关汉卿《[關大王獨赴單刀會](https://zh.wikisource.org/wiki/關大王獨赴單刀會)》。
- 人物名录参考维基百科贡献者的《[三國演義角色列表](https://zh.wikipedia.org/wiki/三國演義角色列表)》，取姓名、字号、籍贯及部分短注，合并异名并另加检索词、分组、身份、段落索引与小传。周边目录参考的其他条目见各卡片及 `sources.json`。
- 阅读层由繁体底本配以 [OpenCC](https://github.com/BYVoid/OpenCC) 辅助转写和字形校正。构建程序根据随仓库提供的两层正文重新编码字符对应关系，不打包 OpenCC 程序或原始词库。字形、断句与人名仍可能有歧异，请以链接所示底本复核。

维基项目贡献者的整理文字及其改编内容、本站编写的导读与整理数据（在受著作权保护的范围内）依 **[CC BY-SA 4.0 署名—相同方式共享](https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hans)** 分享。再利用时，请标明原作者及来源、提供许可链接、说明改动，并以相同或兼容许可分享改编内容。来源中的公有领域作品和单纯事实不因本项目而产生新的限制。

## 图像与舆图

古画与古刊本图像采用各来源页标注的公有领域材料。为适配单文件，按需作分幅、旋转、裁边、拼合、缩放、局部调色与 WebP 转换。图名据小说回目或画面拟定，并非逐字摹录题签。

| 收录 | 图源与处理 |
| --- | --- |
| 青绿山水与长卷 | 北宋王希孟《[千里江山图](<https://commons.wikimedia.org/wiki/File:Wang_Ximeng._A_Thousand_Li_of_Rivers_and_Mountains._(Complete,_51,3x1191,5_cm)._1113._Palace_museum,_Beijing.jpg>)》，故宫博物院藏。取全卷和局部作书页背景，并非三国时代实景。 |
| 每回两图 | 大魁堂《[三国志图像](https://commons.wikimedia.org/wiki/File:Romance_of_the_Three_Kingdoms_in_Illustrations_WDL11391.pdf)》，世界数字图书馆 WDL 11391。按扫描页拆为 240 幅。 |
| 明清刊图、人物绣像 | [明刊](<https://commons.wikimedia.org/wiki/Category:Illustrations_of_the_Romance_of_the_Three_Kingdoms_(Ming_Dynasty_edition)>)、[清刊](<https://commons.wikimedia.org/wiki/Category:Illustrations_of_the_Romance_of_the_Three_Kingdoms_(Qing_Dynasty_edition)>)、[《增像全图三国演义》卷一](<https://commons.wikimedia.org/wiki/File:NCL-9900011197_增像全圖三國演義_六十卷,_一二0回_v.1.pdf>)、[文德堂《绣像第一才子书》](https://archive.org/details/xiuxiangdiyicaiz188800)等。合绘中部分人物另取局部供索引使用。 |
| 国芳锦绘 | 歌川国芳《[通俗三国志](<https://commons.wikimedia.org/wiki/Category:Tsūzoku_Sangokushi_no_uchi_(A_Popular_Romance_of_the_Three_Kingdoms)_by_Utagawa_Kuniyoshi>)》三枚续，1853—1854 年，大英博物馆藏。按画面拼合 33 枚为 11 组；`panels` 保留各幅来源。 |
| 费祎塑像 | **Morio**，[Fei Yi 2016 Han Zhao Lie Miao](https://commons.wikimedia.org/wiki/File:Fei_Yi_2016_Han_Zhao_Lie_Miao.jpg)，2016 年 6 月 9 日摄于成都汉昭烈庙。缩放、裁切、转为 `x69.webp` 和 `x69face.webp`。原照及改编图均按 **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)** 分享。 |
| 程昱摹书 | 本志新绘，依据《三国志》卷十四的外貌记载及《三国演义》第三十六回的情节想象绘制，不是传世绣像。`cy.webp`、`cyface.webp` 按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 分享。 |
| 山河舆图 | Made with [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use)（公有领域）。地貌晕渲、水系、湖泊及海岸线来自来源 17—20。图中标的是约略位置，连接线示阅读次序，不代表古代实测路线、国界或唯一地望。 |

## 字体

标题使用前两款字体，正文使用设备上的中文字体，另以「山河补字」显示书中容易缺字的扩展汉字。三个 WOFF2 子集均按 SIL Open Font License 1.1 分发，完整版权及许可随文件提供：

- [Ma Shan Zheng · 马善政毛笔楷书](https://github.com/google/fonts/tree/main/ofl/mashanzheng) · [OFL](src/fonts/mashanzheng-OFL.txt)
- [ZCOOL XiaoWei · 站酷小薇体](https://github.com/google/fonts/tree/main/ofl/zcoolxiaowei) · [OFL](src/fonts/zcoolxiaowei-OFL.txt)
- **Shanhe Ext · 山河补字** · [OFL](src/fonts/shanheext-OFL.txt)。字形来自 GlyphWiki Project 的[花园明朝](https://glyphwiki.org/hanazono/)（[2017-09-04 原包](https://glyphwiki.org/hanazono/hanazono-20170904.zip)），取 HanaMinA、HanaMinB 中两部书用到的 52 个扩展汉字，保留字形与横竖排度量，合并、改名并转为 WOFF2。采用原包双许可中的 SIL OFL 1.1。

## 游戏、电视与其他作品

光荣《三國志》年表主要依据[光荣特库摩系列历史](https://www.gamecity.ne.jp/sangokushi40th/jp/history/)，智冠系列参见[《三国演义》系列资料](https://zh.wikipedia.org/wiki/三国演义系列)，1994 年电视剧分集参见[央视网目录](https://tv.cctv.com/2012/12/19/VIDA1355904363986430.shtml)。各版发行地区、平台与日期可能有别。这里提供书目式资料、评论、小说回目对照和外链，不是官方产品，未内置游戏程序、商业游戏素材、影视片段或音乐。名称、商标及作品权利归相应权利人；外部站点的内容和服务按各自条款提供。
