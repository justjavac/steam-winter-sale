# 冬促百选 — 2026 Steam 冬季特卖价格档榜单

把 2026 Steam 冬季特卖里值得买的国区折扣游戏，按折后价分成 11 个价格档，**每档 100 款，共 1,100 款**，放在一页表格里看完。

- 线上地址：<https://steam-winter-sale.justjavac.com>
- 数据快照：2026-12-19（冬促期间每日更新）
- 非 Valve 官方站点，与 Valve Corporation 无关联

## 能做什么

- **按预算逛**：1–10 元、10–20 元……一直到 90–100 元、100 元以上，11 个价格档每档 100 款。首页是一张按档分组的完整表格，点顶部档位标签即可只看某一档；每档也有独立页面（如 `/tier/10-20/`），方便收藏和分享。
- **一眼看清每款游戏**：档内排名、缩略图、折后价与原价、折扣、好评率与评测数、是否支持简体中文、Steam Deck 兼容状态、发售日，以及直达 Steam 商店的链接。
- **快速筛选**：列表内搜索游戏名、开发商、发行商或分类；按「简中 / 90%+ 好评 / Deck 可玩 / 单人 / 合作多人 / 收藏」筛选；支持综合推荐、价格、折扣、好评率、评测数等 6 种排序；没主意时可以「随机抽一款」。
- **游戏详情抽屉**：点任意一行（或缩略图、游戏名）在右侧展开详情（手机上为全屏），含大头图、分类标签、价格、评价、发行商、官方简介，以及**同开发商的其他上榜游戏**；`Ctrl/Cmd+点击` 游戏名仍直接打开 Steam。
- **横向对比**：把最多 4 款游戏加入对比，一键生成对比表（价格、原价、折扣、好评率、评测数、简中、Deck、发售日、开发商），并高亮最优价格、折扣与好评率。
- **收藏与分享**：收藏保存在本机浏览器，可导出为清单；筛选条件、搜索词、排序、档位与当前打开的游戏都会同步到地址栏，刷新或分享链接即可还原。
- **全局搜索**：按 `/` 或 `Ctrl/Cmd+K` 随时搜索全部 1,100 款游戏，支持方向键选择、回车打开、`Esc` 关闭。
- **手机友好、深浅色自适应**：手机上每款游戏以紧凑两行呈现，无需横向滑动；默认跟随系统浅色 / 深色模式，也可点页头右上角的图标手动切换（选择会被记住）；支持键盘操作与读屏。

## 榜单怎么来的

- 只收国区、折扣中、已发售、评测数不少于 30 的付费单机或联机游戏；同一开发商在每个价格档最多 6 款，避免刷屏。
- 综合推荐分 = 50% 好评质量（贝叶斯平滑）+ 25% 评测热度 + 25% 折扣力度。
- 完整口径、边界规则与免责说明见 [榜单方法与数据口径](https://steam-winter-sale.justjavac.com/methodology/)，常见问题见 [FAQ](https://steam-winter-sale.justjavac.com/faq/)。

## 开放数据（给开发者和 AI Agent）

本站的全部榜单与索引均为静态文件，无需鉴权，可直接抓取：

| 资源 | 地址 |
|---|---|
| 站点总览（llms.txt） | <https://steam-winter-sale.justjavac.com/llms.txt> |
| 完整清单（llms-full.txt） | <https://steam-winter-sale.justjavac.com/llms-full.txt> |
| API 索引 | <https://steam-winter-sale.justjavac.com/api/v1/index.json> |
| 全量目录（JSON / CSV） | <https://steam-winter-sale.justjavac.com/api/v1/catalog.json> · [catalog.csv](https://steam-winter-sale.justjavac.com/api/v1/catalog.csv) |
| 单个价格档 | `https://steam-winter-sale.justjavac.com/api/v1/tiers/{slug}.json`（slug 如 `1-10`、`100-plus`） |
| 搜索索引 | <https://steam-winter-sale.justjavac.com/api/v1/search-index.json> |
| 接口描述（OpenAPI 3.1） | <https://steam-winter-sale.justjavac.com/api/v1/openapi.json> |

## 数据与免责声明

- 价格、折扣、评测、语言与 Steam Deck 状态来自 Steam 公开商店接口，版权归 Valve 及各权利人所有。
- 页面价格为数据快照价，可能随 Steam 调价而变化，**最终价格与交易条款以 Steam 结算页为准**。
- 本站不提供游戏销售、激活码或代购服务，也不展示“史低”标签。
- 引用本站数据时请注明“冬促百选（2026 Steam 冬季特卖价格档榜单）”、数据快照日期与页面链接。

## License

代码采用 MIT License。Steam 名称、游戏图片、价格与评测数据归 Valve 及相应权利人所有。
