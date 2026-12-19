# 冬促百选 — 2026 Steam 冬季特卖价格档榜单

11 个价格档 × 每档 100 款 = **1,100 款** Steam 国区折扣游戏。  
站点由 **MoonBit** 数据管线与 **Fus** 静态站引擎驱动，零 Node 运行时依赖。

- 线上域名：<https://steam-winter-sale.justjavac.com>（GitHub Pages，仓库 [`justjavac/steam-winter-sale`](https://github.com/justjavac/steam-winter-sale)）
- 数据快照：2026-12-19（冬促期间每日更新）
- 非 Valve 官方站点，与 Valve Corporation 无关联

## 特性

- **11 档价格，每档 100 款**：1–10 元到 90–100 元，再到 100 元以上；区间左闭右开，appid 全局唯一。
- **Vercel / GitHub 风格的单页表格**：浅色为默认、跟随系统深色模式；首页把 1,100 款渲染成一张密集列表，按 11 个价格档分组（吸顶分组条 + 吸顶表头，各档前 3 名金色序号），列含档内排名、游戏与头图、档位、折扣、现价 / 原价、评价、简中、Steam Deck、发售日、收藏 / 对比 / 复制 / Steam 直链。顶部档位标签在首页为客户端过滤（不刷新页面），档位页保留独立 URL 供 SEO 与直达。
- **手机端不再横滑**：≤640px 时表格行改为两行式布局（上行头图 + 名称 + 操作，下行档位 / 折扣 / 现价 / 原价 / 好评 / 简中 / Deck 一行可见），分组条在顶栏下方吸顶；≤900px 显示快捷导航条。
- **站内详情抽屉**：点击行、缩略图或游戏名打开右侧抽屉（手机为全屏），展示大头图、分类标签、价格、好评率、评测数、简中、Deck、档位与档内排名、发行商、官方简介（懒加载 `/api/v1/descriptions.json`）、**同开发商的其他上榜游戏**（最多 4 款，可直接切换）与 Steam / 收藏 / 对比 / 复制按钮；支持 `?game=appid` 深链与 `Esc` 关闭；`Ctrl/Cmd+点击` 游戏名仍直接打开 Steam。
- **游戏对比**：任意行加入对比（最多 4 款），底部托盘汇总，一键打开对比表（价格、原价、折扣、好评率、评测数、简中、Deck、发售日、开发商），并高亮最优价格 / 折扣 / 好评率。
- **可逛性强**：列表内搜索（游戏名、开发商、发行商、分类、appid）、筛选（简中 / 90%+ 好评 / Deck 可玩 / 单人 / 合作多人 / 收藏）、6 种排序、随机抽一款、复制榜位链接、收藏清单导出、回到顶部、全站搜索（`/` 或 `Ctrl/Cmd+K`，方向键 + 回车选择，匹配文字高亮，弹层底部常驻键盘提示，索引空闲预取）、行内倒计时；筛选 / 排序 / 搜索词 / 档位 / 详情同步到 URL，可刷新与分享。
- **SEO / GEO**：服务端渲染的静态 HTML、独立标题与描述、canonical、Open Graph、`ItemList` + `Product/Offer` + `BreadcrumbList` + `FAQPage` JSON-LD、`sitemap.xml`、AI 爬虫白名单 `robots.txt`。
- **AI-first / Agent-friendly**：`/llms.txt`、`/llms-full.txt`、`/api/v1/index.json`、`/api/v1/catalog.json`、`/api/v1/catalog.csv`、`/api/v1/tiers/{slug}.json`、`/api/v1/openapi.json`、`/api/v1/search-index.json`、`/api/v1/descriptions.json`。
- **性能与无障碍**：列表图标改用 CSS mask（`::before` + data-URI，首页不再有逐行内联 SVG，DOM 节点约 4.5 万、`<svg>` 仅剩 6 个静态图标）；缩略图改用 Steam `capsule_231x87.jpg`（约 5–13 KB，仅为 `header.jpg` 的 1/3），首屏前两张 `eager + fetchpriority=high`，其余 `lazy`，加载失败自动回退 `header.jpg` 再降级为占位；JS 按职责拆为 `core / table / overlays` 三个文件，CSS/JS 压缩并经 `preconnect` 预热 Steam CDN；简介移出表格行按需加载；表头与分组条吸顶、数值列右对齐、`aria-live` 结果计数、表格 `caption`、弹层焦点陷阱与关闭后焦点还原、移动端 34px 触控目标、筛选条溢出渐隐提示。
- **零 Node 构建链**：MoonBit 负责取数、清洗、评分与产物生成；Fus 负责 Jinja 模板、数据驱动页面、资源指纹、sitemap/robots 生成与校验。CSS 手写，JS 为原生脚本。

## 快速开始

环境要求：MoonBit 工具链（`moon`）与 Fus `0.4.0` 及以上。

```bash
# 1. 安装 / 升级 Fus
moon install justjavac/fus
fus version --json          # 期望 0.4.0+

# 2. 取数并生成榜单（结果已提交，可跳过；需要刷新价格时运行）
moon run tools/catalog --target native -- refresh

# 3. 校验并构建
fus check --root . --json
fus build --root . --json

# 4. 本地预览
fus run --root . --port 8000
```

也可以直接 `moon run tools/catalog --target native -- emit`，仅用 `data/raw/` 缓存重新分档、排名并生成 `_data/`、`content/api/`、`content/llms*.txt`。

> 如果本机 PATH 中的 `fus` 仍是旧版本，可从源码构建 0.4.0：  
> `git clone https://github.com/justjavac/fus && cd fus && moon build --target native --release`，然后直接调用 `_build/native/release/build/fus.exe`。

## 数据管线（MoonBit）

`tools/catalog/` 是一个独立的 MoonBit 可执行包，只依赖 `moonbitlang/core` 标准库（`async/http`、`async/fs`、`json`、`math`、`env`）：

| 命令 | 作用 |
|---|---|
| `fetch-search` | 抓取 Steam 搜索候选池：相关性 50 页、评测排序 30 页、百元以内价格降序 18 页；原始 JSON 缓存到 `data/raw/search/` |
| `fetch-items` | 用 `IStoreBrowseService/GetItems/v1` 按 50 个 appid 一批补全详情，缓存到 `data/raw/items/` |
| `emit` | 清洗过滤、分档、评分、校验并写出所有产物 |
| `refresh` | 依次执行以上三步 |

### 清洗与排名规则

- 候选：`specials=1`、`category1=998`（仅游戏）、`cc=cn`、`l=schinese`。
- 过滤：`type=game`、单款付费购买选项、折扣 > 0、已发售、评测数 ≥ 30、折后价 ≥ ¥1.00。
- 文本清洗：去除 HTML 标签并解码 `&amp;` 等实体（游戏名、开发商、发行商、简介统一处理），避免页面出现 `&amp;amp;`。
- 分档：`[1,10)`、`[10,20)` … `[90,100)`、`[100,+∞)`；¥10.00 归入 10–20，¥100.00 归入 100+。
- 评分：`Score = 0.5 × Q + 0.25 × P + 0.25 × D`
  - `Q`：贝叶斯平滑好评率 `(好评率 × 评测数 + 70 × 50) / (评测数 + 50) / 100`
  - `P`：`min(1, log10(评测数 + 10) / 6)`
  - `D`：折扣比例
- 多样性：同一开发商每档最多 6 款；不足 100 款时按分数补足。
- 校验：每档恰好 100 款、全局 appid 唯一、价格落在档位内；失败则拒绝写出产物。

### 为什么不用 Fus 内置 `llms` 生成器？

Fus 0.4.0 的 `llms` 生成器模板上下文只暴露 `site`、`base`、`pages`、`entries`，读不到 `_data/tiers.json`，无法输出 1,100 款完整游戏清单。因此本站关闭 `generate.llms`，由 MoonBit 管线直接生成 `content/llms.txt` 与 `content/llms-full.txt`；它们是 `content/` 下的非页面文件，由 Fus 原样复制到 `_site/`。`robots.txt` 与 `sitemap.xml` 仍由 Fus 生成，并通过 `_includes/robots.jinja`、`_includes/sitemap.jinja` 覆盖。

## 目录结构

```text
.
├── fus.config.yaml          # Fus 配置：数据、生成器、资源打包与指纹
├── moon.mod                 # MoonBit 模块
├── AGENTS.md                # Fus 受管 Agent 说明 + 项目约定
├── content/
│   ├── index.jinja          # 首页
│   ├── tier/*.jinja         # 11 个价格档页面（仅 front matter，由 _layouts/tier.jinja 渲染）
│   ├── methodology.md       # 榜单方法与数据口径
│   ├── faq.jinja            # 常见问题 + FAQPage JSON-LD
│   ├── 404.jinja
│   ├── llms.txt / llms-full.txt          # 管线生成
│   └── api/v1/**                         # 管线生成的静态 API / CSV / OpenAPI / 搜索索引 / 简介索引
├── _data/
│   ├── tiers.json           # 11 档 × 100 款（管线生成）
│   ├── meta.json            # 活动时间、统计、档位摘要（管线生成）
│   └── faq.json             # 常见问题（手写）
├── _layouts/                # base / home / tier / page
├── _includes/               # header / footer / game-row（含对比按钮与详情入口） / robots / sitemap
├── static/
│   ├── css/{base,table,pages}.css        # 打包为 app.css 并加指纹（主题变量 / 表格与工具栏 / 文档页）
│   ├── js/{core,table,overlays}.js       # 按职责拆分，打包为 app.js 并加指纹
│   ├── favicon.svg
│   └── og-default.png
├── tools/catalog/           # MoonBit 数据管线
└── data/                    # raw 缓存与 snapshots（raw 不入库）
```

## 部署

站点托管在 **GitHub Pages**，由 GitHub Actions 自动构建部署（`.github/workflows/pages.yml`）：

- **push 到 `main`**：安装 MoonBit 与 Fus（`moon install justjavac/fus`）→ `fus check` → `fus build` → 上传 `_site/` 为 Pages artifact → 部署到 GitHub Pages。
- **Pull Request**：只运行检查与构建，并把 `_site/` 作为 `site-preview` artifact 上传（保留 7 天），不影响线上。
- **手动触发**：Actions 页面选择 “Build and deploy to GitHub Pages” → Run workflow。

仓库 Pages 设置需为 **Source: GitHub Actions**（已通过 API 配置）。页面只引用打包并带指纹的 `app.<hash>.css` 与 `app.<hash>.js`；Fus 还会把 `static/` 源文件的指纹副本输出到 `_site/css/`、`_site/js/`（bundle 源，不被页面引用），CI 在构建后执行 `Prune unreferenced static copies` 步骤将其删除，并校验没有任何页面引用 `/css/` 或 `/js/` 路径。

### 自定义域名

- 站点域名：`https://steam-winter-sale.justjavac.com`
- 仓库内 `static/CNAME` 内容为 `steam-winter-sale.justjavac.com`，Fus 会原样复制到 `_site/CNAME`，随部署一起发布。
- 在 `justjavac.com` 的 DNS 服务商添加记录：`CNAME`，主机记录 `steam-winter-sale`，目标 `justjavac.github.io`；生效后 GitHub Pages 会自动签发 HTTPS 证书，建议开启 Enforce HTTPS。
- 若更换域名，需要同步修改三处并重新生成：`fus.config.yaml` 的 `site.url`、`tools/catalog/model.mbt` 的 `site_url`、`static/CNAME`，然后：

```bash
moon run tools/catalog --target native -- emit
fus check --root . --json && fus build --root . --json
```

### 跨域与缓存（API 静态文件）

JSON/CSV 端点无需鉴权，同源页面调用不受限制。GitHub Pages 不支持自定义响应头；如果希望浏览器内第三方 Agent 跨域读取 `/api/*`，可在前面套一层 Cloudflare（代理 + Transform Rule / Worker 添加 `Access-Control-Allow-Origin: *` 与 `Cache-Control`），或改用 Cloudflare Pages（添加 `_site/_headers`）：

```text
/api/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=300
```

### 定时更新数据

特卖期间建议每日刷新一次价格快照，本地执行后提交即可触发重新部署：

```bash
moon run tools/catalog --target native -- refresh   # fetch-search + fetch-items + emit
git add _data content/api content/llms.txt content/llms-full.txt data/snapshots
git commit -m "chore: refresh sale snapshot"
git push
```

`data/raw/` 缓存可跨构建复用：价格页仍需重新抓取，已抓过的详情批次会直接命中缓存；需要全量刷新时删除对应缓存目录即可。若要在 CI 中定时刷新，可新增一个 `schedule` 触发的 workflow 运行 `moon run tools/catalog --target native -- refresh` 并提交变更（需要 `contents: write` 权限）。

## 数据与免责声明

- 价格、折扣、评测、语言与 Steam Deck 状态来自 Steam 公开商店接口，版权归 Valve 及各权利人所有。
- 页面价格为数据快照价，可能随 Steam 调价而变化，**最终价格与交易条款以 Steam 结算页为准**。
- 本站不展示“史低”标签；不提供游戏销售、激活码或代购服务。
- 引用本站数据时请注明“冬促百选（2026 Steam 冬季特卖价格档榜单）”、数据快照日期与页面链接。

## License

代码采用 MIT License。Steam 名称、游戏图片、价格与评测数据归 Valve 及相应权利人所有。
