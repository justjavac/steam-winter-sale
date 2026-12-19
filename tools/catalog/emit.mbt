// Output writers: Fus data files, JSON API, CSV, OpenAPI, llms.txt and snapshots.

fn review_tone(pct : Int) -> String {
  if pct >= 90 {
    "great"
  } else if pct >= 80 {
    "good"
  } else if pct >= 60 {
    "mixed"
  } else {
    "low"
  }
}

fn deck_key(code : Int) -> String {
  if code == 3 {
    "verified"
  } else if code == 2 {
    "playable"
  } else if code == 1 {
    "unsupported"
  } else {
    ""
  }
}

fn str_array_json(items : Array[String]) -> Json {
  Json::array(items.map(fn(s) { jstring(s) }))
}

fn game_json(g : Game) -> Json {
  obj([
    ("rank", jnum(g.rank)),
    ("appid", jnum(g.appid)),
    ("name", jstring(g.name)),
    ("price", jnum(g.price)),
    ("price_text", jstring(format_price(g.price))),
    ("original_price", jnum(g.original_price)),
    ("original_price_text", jstring(format_price(g.original_price))),
    ("discount_percent", jnum(g.discount_percent)),
    ("review_label", jstring(g.review_label)),
    ("review_percent", jnum(g.review_percent)),
    ("review_count", jnum(g.review_count)),
    ("review_score", jnum(g.review_score)),
    ("review_count_text", jstring(format_count(g.review_count))),
    ("review_tone", jstring(review_tone(g.review_percent))),
    ("release_date", jstring(g.release_date)),
    ("release_year", jnum(g.release_year)),
    ("developers", jstring(g.developers)),
    ("publishers", jstring(g.publishers)),
    ("categories", str_array_json(g.categories)),
    ("zh_cn", jboolv(g.zh_cn)),
    ("zh_tw", jboolv(g.zh_tw)),
    ("steam_deck", jstring(deck_key(g.deck_code))),
    ("steam_deck_label", jstring(g.deck_label)),
    ("description", jstring(g.description)),
    ("header_image", jstring(g.header_image)),
    ("steam_url", jstring(g.steam_url)),
    ("score", jdbl(g.score)),
    ("quality", jdbl(g.quality)),
    ("popularity", jdbl(g.popularity)),
    ("discount_value", jdbl(g.discount_value)),
  ])
}

fn top_categories(games : Array[Game], limit : Int) -> Array[String] {
  let counts : Map[String, Int] = Map::new()
  for g in games {
    for c in g.categories {
      let n = match counts.get(c) {
        Some(v) => v
        None => 0
      }
      counts.set(c, n + 1)
    }
  }
  let pairs : Array[(String, Int)] = []
  for entry in counts {
    pairs.push(entry)
  }
  pairs.sort_by(fn(a, b) {
    if a.1 > b.1 {
      -1
    } else if a.1 < b.1 {
      1
    } else if a.0 < b.0 {
      -1
    } else if a.0 > b.0 {
      1
    } else {
      0
    }
  })
  let out : Array[String] = []
  for p in pairs {
    if out.length() < limit {
      out.push(p.0)
    }
  }
  out
}

fn tier_stats_json(games : Array[Game]) -> Json {
  let n = games.length()
  let mut sum_price = 0
  let mut sum_original = 0
  let mut sum_discount = 0
  let mut sum_review = 0
  let mut total_reviews = 0
  let mut zh_count = 0
  let mut deck_count = 0
  for g in games {
    sum_price += g.price
    sum_original += g.original_price
    sum_discount += g.discount_percent
    sum_review += g.review_percent
    total_reviews += g.review_count
    if g.zh_cn {
      zh_count += 1
    }
    if g.deck_code >= 2 {
      deck_count += 1
    }
  }
  let denom = if n > 0 { to_double_wrap(n) } else { 1.0 }
  let avg_price = round1(to_double_wrap(sum_price) / 100.0 / denom)
  let avg_original = round1(to_double_wrap(sum_original) / 100.0 / denom)
  let avg_discount = round_int(to_double_wrap(sum_discount) / denom)
  let avg_review = round1(to_double_wrap(sum_review) / denom)
  obj([
    ("count", jnum(n)),
    ("avg_price", jdbl(avg_price)),
    ("avg_original", jdbl(avg_original)),
    ("avg_discount", jnum(avg_discount)),
    ("avg_review_percent", jdbl(avg_review)),
    ("total_reviews", jnum(total_reviews)),
    ("zh_cn_count", jnum(zh_count)),
    ("deck_count", jnum(deck_count)),
    ("top_categories", str_array_json(top_categories(games, 4))),
  ])
}

fn tier_summary_json(t : TierDef, games : Array[Game]) -> Json {
  let stats = tier_stats_json(games)
  obj([
    ("index", jnum(t.index)),
    ("slug", jstring(t.slug)),
    ("label", jstring(t.label)),
    ("short_label", jstring(t.short_label)),
    ("range_min", jnum(t.range_min)),
    ("range_max", jnum(t.range_max)),
    ("range_text", jstring(t.range_text)),
    ("tagline", jstring(t.tagline)),
    ("intro", jstring(t.intro)),
    ("url", jstring("/tier/" + t.slug + "/")),
    ("stats", stats),
    ("top_categories", jget(stats, "top_categories")),
    ("top_games", Json::array(games[:3].map(fn(g) { jstring(g.name) }))),
  ])
}

fn tier_full_json(t : TierDef, games : Array[Game]) -> Json {
  let base = tier_summary_json(t, games)
  // Merge the games array into the summary object.
  match base {
    Object(m) => {
      m.set("games", Json::array(games.map(fn(g) { game_json(g) })))
      Json::object(m)
    }
    _ => base
  }
}

fn compute_meta(
  tiers : Array[Json],
  tier_games : Array[Array[Game]],
  generated_at : String,
  snapshot_date : String,
  candidate_count : Int,
  normalized_count : Int,
) -> Json {
  let mut sum_discount = 0
  let mut sum_review = 0
  let mut sum_price = 0
  let mut zh_count = 0
  let mut deck_count = 0
  let mut total_reviews = 0
  let mut total = 0
  for games in tier_games {
    for g in games {
      total += 1
      sum_discount += g.discount_percent
      sum_review += g.review_percent
      sum_price += g.price
      total_reviews += g.review_count
      if g.zh_cn {
        zh_count += 1
      }
      if g.deck_code >= 2 {
        deck_count += 1
      }
    }
  }
  let denom = if total > 0 { to_double_wrap(total) } else { 1.0 }
  let stats = obj([
    ("total_games", jnum(total)),
    ("tier_count", jnum(tiers.length())),
    ("unique_appids", jnum(total)),
    ("avg_price", jdbl(round1(to_double_wrap(sum_price) / 100.0 / denom))),
    ("avg_discount", jnum(round_int(to_double_wrap(sum_discount) / denom))),
    ("avg_review_percent", jdbl(round1(to_double_wrap(sum_review) / denom))),
    ("total_reviews", jnum(total_reviews)),
    ("total_reviews_text", jstring(format_count(total_reviews))),
    ("zh_cn_count", jnum(zh_count)),
    ("deck_count", jnum(deck_count)),
    ("candidate_appids", jnum(candidate_count)),
    ("normalized_games", jnum(normalized_count)),
  ])
  let sale = obj([
    ("name", jstring("2026 Steam 冬季特卖")),
    ("name_en", jstring("Steam Winter Sale 2026")),
    ("start", jstring("2026-12-18T02:00:00+08:00")),
    ("end", jstring("2027-01-05T02:00:00+08:00")),
    ("start_utc", jstring("2026-12-17T18:00:00Z")),
    ("end_utc", jstring("2027-01-04T18:00:00Z")),
    ("start_ts", jnum(sale_start_ts)),
    ("end_ts", jnum(sale_end_ts)),
    ("timezone", jstring("Asia/Shanghai")),
    ("currency", jstring("CNY")),
    ("region", jstring("CN")),
  ])
  obj([
    ("site_name", jstring("冬促百选")),
    ("site_url", jstring(site_url)),
    ("tagline", jstring("每档 100 款，11 档任你挑")),
    ("generated_at", jstring(generated_at)),
    ("snapshot_date", jstring(snapshot_date)),
    ("methodology_version", jstring("2026.12.1")),
    ("sale", sale),
    ("stats", stats),
    ("tiers", Json::array(tiers)),
    ("sources", obj([
      ("catalog", jstring("Steam 商店搜索（国区 CNY、简体中文）")),
      ("details", jstring("Steam IStoreBrowseService GetItems（国区 CNY、简体中文）")),
      ("sale_page", jstring("https://store.steampowered.com/")),
      ("note", jstring("价格与库存以 Steam 结算页为准；本站为非官方导购站，与 Valve 无关联。")),
    ])),
  ])
}

fn openapi_json() -> Json {
  let game_schema = obj([
    ("type", jstring("object")),
    ("required", str_array_json([
      "rank",
      "appid",
      "name",
      "price",
      "price_text",
      "discount_percent",
      "review_percent",
      "review_count",
      "steam_url",
    ])),
    ("properties", obj([
      ("rank", obj([("type", jstring("integer")), ("description", jstring("档内排名 1–100"))])),
      ("appid", obj([("type", jstring("integer"))])),
      ("name", obj([("type", jstring("string"))])),
      ("price", obj([("type", jstring("integer")), ("description", jstring("折后价，人民币分"))])),
      ("price_text", obj([("type", jstring("string")), ("example", jstring("¥7.00"))])),
      ("original_price", obj([("type", jstring("integer")), ("description", jstring("原价，人民币分"))])),
      ("discount_percent", obj([("type", jstring("integer"))])),
      ("review_label", obj([("type", jstring("string"))])),
      ("review_percent", obj([("type", jstring("integer"))])),
      ("review_count", obj([("type", jstring("integer"))])),
      ("review_tone", obj([("type", jstring("string")), ("enum", str_array_json(["great", "good", "mixed", "low"]))])),
      ("release_date", obj([("type", jstring("string")), ("format", jstring("date"))])),
      ("developers", obj([("type", jstring("string"))])),
      ("publishers", obj([("type", jstring("string"))])),
      ("categories", obj([("type", jstring("array")), ("items", obj([("type", jstring("string"))]))])),
      ("zh_cn", obj([("type", jstring("boolean"))])),
      ("steam_deck", obj([("type", jstring("string"))])),
      ("description", obj([("type", jstring("string"))])),
      ("header_image", obj([("type", jstring("string")), ("format", jstring("uri"))])),
      ("steam_url", obj([("type", jstring("string")), ("format", jstring("uri"))])),
      ("score", obj([("type", jstring("number")), ("description", jstring("综合推荐分，满分 1.0"))])),
    ])),
  ])
  let tier_schema = obj([
    ("type", jstring("object")),
    ("required", str_array_json(["index", "slug", "label", "range_text", "stats", "games"])),
    ("properties", obj([
      ("index", obj([("type", jstring("integer"))])),
      ("slug", obj([("type", jstring("string"))])),
      ("label", obj([("type", jstring("string"))])),
      ("range_text", obj([("type", jstring("string"))])),
      ("tagline", obj([("type", jstring("string"))])),
      ("intro", obj([("type", jstring("string"))])),
      ("stats", obj([("type", jstring("object"))])),
      ("games", obj([("type", jstring("array")), ("items", obj([("$ref", jstring("#/components/schemas/Game"))]))])),
    ])),
  ])
  obj([
    ("openapi", jstring("3.1.0")),
    ("info", obj([
      ("title", jstring("冬促百选 API")),
      ("version", jstring("1.0.0")),
      ("description", jstring("2026 Steam 冬季特卖 11 档 × 100 款游戏榜单的只读静态 API。所有文件为静态 JSON/CSV，无需鉴权。价格单位为人民币分，时间戳为 ISO-8601。")),
    ])),
    ("servers", Json::array([obj([("url", jstring(site_url))])])),
    ("paths", obj([
      ("/api/v1/index.json", obj([("get", obj([
        ("summary", jstring("站点元数据、活动时间、统计与全部档位摘要")),
        ("responses", obj([("200", obj([("description", jstring("OK"))]))])),
      ]))])),
      ("/api/v1/tiers/{slug}.json", obj([
        ("get", obj([
          ("summary", jstring("单个价格档及 100 款游戏")),
          ("parameters", Json::array([obj([
            ("name", jstring("slug")),
            ("in", jstring("path")),
            ("required", jboolv(true)),
            ("schema", obj([("type", jstring("string")), ("enum", str_array_json(["1-10", "10-20", "20-30", "30-40", "40-50", "50-60", "60-70", "70-80", "80-90", "90-100", "100-plus"]))])),
          ])])),
          ("responses", obj([("200", obj([
            ("description", jstring("OK")),
            ("content", obj([("application/json", obj([("schema", obj([("$ref", jstring("#/components/schemas/Tier"))]))]))])),
          ]))])),
        ])),
      ])),
      ("/api/v1/catalog.json", obj([("get", obj([
        ("summary", jstring("全部 1,100 款游戏及档位信息")),
        ("responses", obj([("200", obj([("description", jstring("OK"))]))])),
      ]))])),
      ("/api/v1/catalog.csv", obj([("get", obj([
        ("summary", jstring("全部 1,100 款游戏的 CSV 表格")),
        ("responses", obj([("200", obj([("description", jstring("OK"))]))])),
      ]))])),
      ("/api/v1/search-index.json", obj([("get", obj([
        ("summary", jstring("站内搜索使用的紧凑索引")),
        ("responses", obj([("200", obj([("description", jstring("OK"))]))])),
      ]))])),
      ("/api/v1/descriptions.json", obj([("get", obj([
        ("summary", jstring("按 appid 索引的游戏简介与发行商（详情抽屉懒加载）")),
        ("responses", obj([("200", obj([("description", jstring("OK"))]))])),
      ]))])),
    ])),
    ("components", obj([("schemas", obj([
      ("Game", game_schema),
      ("Tier", tier_schema),
    ]))])),
  ])
}

fn csv_row(fields : Array[String]) -> String {
  fields.map(fn(s) { csv_escape(s) }).join(",")
}

fn build_csv(tiers : Array[TierDef], tier_games : Array[Array[Game]]) -> String {
  let lines : Array[String] = []
  lines.push(
    "tier_slug,tier_label,rank,appid,name,price_cny,original_price_cny,discount_percent,review_label,review_percent,review_count,release_date,developers,publishers,categories,zh_cn,zh_tw,steam_deck,steam_url,header_image,description",
  )
  for i in 0..<tiers.length() {
    let t = tiers[i]
    for g in tier_games[i] {
      lines.push(
        csv_row([
          t.slug,
          t.label,
          g.rank.to_string(),
          g.appid.to_string(),
          g.name,
          format_price(g.price).replace(old="¥", new=""),
          format_price(g.original_price).replace(old="¥", new=""),
          g.discount_percent.to_string(),
          g.review_label,
          g.review_percent.to_string(),
          g.review_count.to_string(),
          g.release_date,
          g.developers,
          g.publishers,
          g.categories.join(" / "),
          if g.zh_cn { "true" } else { "false" },
          if g.zh_tw { "true" } else { "false" },
          deck_key(g.deck_code),
          g.steam_url,
          g.header_image,
          g.description,
        ]),
      )
    }
  }
  lines.join("\n") + "\n"
}

fn build_llms_index(tiers : Array[TierDef], summaries : Array[Json], meta : Json) -> String {
  let sb = StringBuilder(capacity=4096)
  sb.write_string("# 冬促百选 — 2026 Steam 冬季特卖价格档榜单\n\n")
  sb.write_string(
    "> 2026 Steam 冬季特卖（北京时间 2026-12-18 02:00 至 2027-01-05 02:00，国区人民币）导购站。按折后价分为 11 档，每档精选 100 款，共 1,100 款付费游戏；每款附折后价、原价、折扣、Steam 好评率、评测数、发售日期、分类、简中支持与 Steam 商店链接。\n\n",
  )
  sb.write_string("## 关键事实\n\n")
  sb.write_string("- 活动时间：2026-12-18 02:00 至 2027-01-05 02:00（北京时间，UTC+8）。\n")
  sb.write_string("- 价格档位：1–10、10–20、20–30、30–40、40–50、50–60、60–70、70–80、80–90、90–100、100 元以上；区间左闭右开，¥10.00 归入 10–20 档，¥100.00 归入 100 元以上档，¥1.00 以下不收录。\n")
  sb.write_string("- 收录规则：Steam 国区正在打折的付费游戏（type=game），排除 DLC、原声带、软件、免费游戏与捆绑包；每档恰好 100 款，全部 1,100 款 appid 唯一。\n")
  sb.write_string("- 排名方法：综合分 = 50% 口碑质量（贝叶斯平滑好评率）+ 25% 评测热度（对数评测数）+ 25% 折扣力度；同一开发商每档最多 6 款，不足 100 时按分数补足。\n")
  sb.write_string("- 数据更新时间：")
  sb.write_string(jstr(jget(meta, "generated_at")))
  sb.write_string("；数据快照：")
  sb.write_string(jstr(jget(meta, "snapshot_date")))
  sb.write_string("。\n")
  sb.write_string("- 价格与库存会变动，最终以 Steam 结算页为准；本站为非官方导购站，与 Valve 无关联。\n\n")
  sb.write_string("## 价格档页面\n\n")
  for i in 0..<tiers.length() {
    let t = tiers[i]
    sb.write_string("- [")
    sb.write_string(t.label)
    sb.write_string("（100 款）](")
    sb.write_string(site_url)
    sb.write_string("/tier/")
    sb.write_string(t.slug)
    sb.write_string("/): ")
    sb.write_string(t.tagline)
    sb.write_string("。")
    sb.write_string(t.range_text)
    sb.write_string("。\n")
  }
  sb.write_string("\n## 机器可读接口\n\n")
  sb.write_string("- [JSON API 索引](" + site_url + "/api/v1/index.json): 站点元数据、统计与档位摘要。\n")
  sb.write_string("- [完整游戏目录 JSON](" + site_url + "/api/v1/catalog.json): 全部 1,100 款游戏的结构化数据。\n")
  sb.write_string("- [完整游戏目录 CSV](" + site_url + "/api/v1/catalog.csv): 适合表格与数据处理的 UTF-8 CSV。\n")
  sb.write_string("- [OpenAPI 3.1 描述](" + site_url + "/api/v1/openapi.json): 所有静态端点的机器可读说明。\n")
  sb.write_string("- [站内搜索索引](" + site_url + "/api/v1/search-index.json): 紧凑的客户端搜索数据。\n")
  sb.write_string("- [完整 LLM 文本](" + site_url + "/llms-full.txt): 全部 1,100 款游戏的纯文本清单。\n")
  sb.write_string("- [站点地图](" + site_url + "/sitemap.xml) · [方法说明](" + site_url + "/methodology/) · [常见问题](" + site_url + "/faq/)\n\n")
  sb.write_string("## 说明页\n\n")
  sb.write_string("- [榜单方法与数据口径](" + site_url + "/methodology/): 数据来源、价格边界、评分公式、更新与免责声明。\n")
  sb.write_string("- [常见问题](" + site_url + "/faq/): 冬促时间、档位含义、如何选购与数据更新。\n")
  sb.write_string("\n## 引用\n\n")
  sb.write_string("引用本站数据时请注明：冬促百选（2026 Steam 冬季特卖价格档榜单），数据快照 ")
  sb.write_string(jstr(jget(meta, "snapshot_date")))
  sb.write_string("，")
  sb.write_string(site_url)
  sb.write_string("。\n")
  sb.to_string()
}

fn build_llms_full(tiers : Array[TierDef], tier_games : Array[Array[Game]], meta : Json) -> String {
  let sb = StringBuilder(capacity=524288)
  sb.write_string("# 冬促百选 — 2026 Steam 冬季特卖 11 档 × 100 款完整清单\n\n")
  sb.write_string(
    "> 数据快照：",
  )
  sb.write_string(jstr(jget(meta, "snapshot_date")))
  sb.write_string("；更新时间：")
  sb.write_string(jstr(jget(meta, "generated_at")))
  sb.write_string("。国区人民币折后价；每档 100 款，按综合推荐分排序。最终价格以 Steam 结算页为准。\n\n")
  for i in 0..<tiers.length() {
    let t = tiers[i]
    let games = tier_games[i]
    let stats = tier_stats_json(games)
    sb.write_string("## ")
    sb.write_string(t.label)
    sb.write_string("（")
    sb.write_string(t.range_text)
    sb.write_string("）— 100 款\n\n")
    sb.write_string("页面：")
    sb.write_string(site_url + "/tier/" + t.slug + "/")
    sb.write_string(" ｜ 平均折后价 ")
    let avg_price_cents = round_int(
      jdouble(jget(stats, "avg_price")) * 100.0,
    )
    sb.write_string(format_price(avg_price_cents))
    sb.write_string(" ｜ 平均折扣 ")
    sb.write_string(jint(jget(stats, "avg_discount")).to_string())
    sb.write_string("% ｜ 平均好评率 ")
    sb.write_string(jdouble(jget(stats, "avg_review_percent")).to_string())
    sb.write_string("% ｜ 简中 ")
    sb.write_string(jint(jget(stats, "zh_cn_count")).to_string())
    sb.write_string(" 款\n\n")
    sb.write_string(t.intro)
    sb.write_string("\n\n")
    for g in games {
      sb.write_string("### ")
      sb.write_string(g.rank.to_string())
      sb.write_string(". ")
      sb.write_string(g.name)
      sb.write_string("\n")
      sb.write_string("- 价格：")
      sb.write_string(format_price(g.price))
      sb.write_string("（原价 ")
      sb.write_string(format_price(g.original_price))
      sb.write_string("，-")
      sb.write_string(g.discount_percent.to_string())
      sb.write_string("%）\n")
      sb.write_string("- 评价：")
      sb.write_string(g.review_label)
      sb.write_string(" ")
      sb.write_string(g.review_percent.to_string())
      sb.write_string("%（")
      sb.write_string(g.review_count.to_string())
      sb.write_string(" 篇评测）\n")
      sb.write_string("- 发售：")
      sb.write_string(g.release_date)
      if g.developers != "" {
        sb.write_string(" ｜ 开发商：")
        sb.write_string(g.developers)
      }
      sb.write_string(" ｜ 简中：")
      sb.write_string(if g.zh_cn { "是" } else { "否" })
      if g.deck_label != "" {
        sb.write_string(" ｜ ")
        sb.write_string(g.deck_label)
      }
      sb.write_string("\n")
      if g.categories.length() > 0 {
        sb.write_string("- 分类：")
        sb.write_string(g.categories.join("、"))
        sb.write_string("\n")
      }
      sb.write_string("- Steam：")
      sb.write_string(g.steam_url)
      sb.write_string("\n")
      sb.write_string("- 简介：")
      sb.write_string(g.description)
      sb.write_string("\n\n")
    }
  }
  sb.to_string()
}

fn in_tier(price : Int, t : TierDef) -> Bool {
  if t.range_max == 0 {
    price >= t.range_min
  } else {
    price >= t.range_min && price < t.range_max
  }
}

async fn emit_all() -> Unit {
  let tiers = tier_defs()
  let appids = load_appids()
  if appids.length() == 0 {
    println("no appids found: run `refresh` after fetching search pages")
    return
  }
  let games = load_games(appids)
  let tier_games : Array[Array[Game]] = []
  let summaries : Array[Json] = []
  let full_tiers : Array[Json] = []
  let all_ids : Map[Int, Bool] = Map::new()
  let mut ok = true
  let mut total = 0
  println("\nTier selection:")
  for t in tiers {
    let candidates = games.filter(fn(g) { in_tier(g.price, t) })
    let picked = select_top100(candidates)
    println(
      "  \{t.slug}: \{candidates.length()} candidates -> \{picked.length()} picked",
    )
    if picked.length() != 100 {
      ok = false
    }
    for g in picked {
      if all_ids.contains(g.appid) {
        println("  duplicate appid across tiers: \{g.appid} \{g.name}")
        ok = false
      }
      all_ids.set(g.appid, true)
      if !in_tier(g.price, t) {
        println("  price out of tier: \{g.name} \{g.price}")
        ok = false
      }
      if g.rank < 1 || g.rank > 100 {
        ok = false
      }
      total += 1
    }
    tier_games.push(picked)
    summaries.push(tier_summary_json(t, picked))
    full_tiers.push(tier_full_json(t, picked))
  }
  println("selected total: \{total}, unique appids: \{all_ids.size()}")
  if !ok || total != 1100 || all_ids.size() != 1100 {
    println("VALIDATION FAILED — refusing to write catalog outputs")
    @env.exit(1)
    return
  }

  let now_sec : Int = (@env.now() / 1000).to_int()
  let generated_at = format_iso_beijing(now_sec)
  let snapshot_date = format_date(now_sec + 8 * 3600)
  let meta = compute_meta(
    summaries,
    tier_games,
    generated_at,
    snapshot_date,
    appids.length(),
    games.length(),
  )

  ensure_dir("_data")
  ensure_dir("content")
  ensure_dir("content/api/v1")
  ensure_dir("content/api/v1/tiers")
  ensure_dir("data/snapshots")

  // 1. Fus data sources.
  write_text_file("_data/tiers.json", Json::array(full_tiers).stringify())
  write_text_file("_data/meta.json", meta.stringify())

  // 2. Agent-friendly static API.
  let endpoints = obj([
    ("index", jstring("/api/v1/index.json")),
    ("catalog_json", jstring("/api/v1/catalog.json")),
    ("catalog_csv", jstring("/api/v1/catalog.csv")),
    ("search_index", jstring("/api/v1/search-index.json")),
    ("openapi", jstring("/api/v1/openapi.json")),
    ("tier_url_pattern", jstring("/api/v1/tiers/{slug}.json")),
    ("llms", jstring("/llms.txt")),
    ("llms_full", jstring("/llms-full.txt")),
    ("sitemap", jstring("/sitemap.xml")),
  ])
  let index_json = match meta {
    Object(m) => {
      m.set("endpoints", endpoints)
      m.set(
        "license",
        jstring("数据来自 Steam 公开商店页面；仅用于导购与信息展示，最终价格以 Steam 为准。"),
      )
      Json::object(m)
    }
    _ => meta
  }
  write_text_file("content/api/v1/index.json", index_json.stringify(indent=2))

  let catalog_tiers : Array[Json] = []
  for i in 0..<tiers.length() {
    let t = tiers[i]
    let picked = tier_games[i]
    let tier_api = tier_full_json(t, picked)
    write_text_file(
      "content/api/v1/tiers/\{t.slug}.json",
      tier_api.stringify(indent=2),
    )
    catalog_tiers.push(
      obj([
        ("slug", jstring(t.slug)),
        ("label", jstring(t.label)),
        ("range_text", jstring(t.range_text)),
        ("stats", tier_stats_json(picked)),
        ("games", Json::array(picked.map(fn(g) { game_json(g) }))),
      ]),
    )
  }
  let catalog_json = obj([
    ("site_name", jstring("冬促百选")),
    ("generated_at", jstring(generated_at)),
    ("snapshot_date", jstring(snapshot_date)),
    ("sale", jget(meta, "sale")),
    ("stats", jget(meta, "stats")),
    ("tiers", Json::array(catalog_tiers)),
  ])
  write_text_file("content/api/v1/catalog.json", catalog_json.stringify())
  write_text_file(
    "data/snapshots/catalog-\{snapshot_date}.json",
    catalog_json.stringify(),
  )

  // 3. CSV.
  write_text_file("content/api/v1/catalog.csv", build_csv(tiers, tier_games))

  // 4. Compact search index for the browser.
  let search_items : Array[Json] = []
  for i in 0..<tiers.length() {
    let t = tiers[i]
    for g in tier_games[i] {
      search_items.push(
        obj([
          ("a", jnum(g.appid)),
          ("n", jstring(g.name)),
          ("s", jstring(t.slug)),
          ("l", jstring(t.label)),
          ("p", jnum(g.price)),
          ("pt", jstring(format_price(g.price))),
          ("d", jnum(g.discount_percent)),
          ("r", jnum(g.review_percent)),
          ("c", jnum(g.review_count)),
          ("i", jstring(g.header_image)),
          ("g", jstring(g.categories.join(" "))),
          ("e", jstring(g.developers + " " + g.publishers)),
          ("z", jboolv(g.zh_cn)),
        ]),
      )
    }
  }
  write_text_file(
    "content/api/v1/search-index.json",
    Json::array(search_items).stringify(),
  )

  // 4b. Lazy-loaded descriptions keyed by appid (used by the in-page detail
  // drawer; kept out of the table rows to keep index.html small).
  let desc_items : Map[String, Json] = Map([])
  for i in 0..<tiers.length() {
    for g in tier_games[i] {
      desc_items.set(
        g.appid.to_string(),
        obj([
          ("d", jstring(g.description)),
          ("b", jstring(g.publishers)),
        ]),
      )
    }
  }
  write_text_file(
    "content/api/v1/descriptions.json",
    Json::object(desc_items).stringify(),
  )

  // 5. OpenAPI 3.1.
  write_text_file(
    "content/api/v1/openapi.json",
    openapi_json().stringify(indent=2),
  )

  // 6. llms.txt + llms-full.txt (the built-in Fus llms generator is off
  // because its template context does not expose `_data`; these files are
  // non-page content files and are copied verbatim by Fus).
  write_text_file("content/llms.txt", build_llms_index(tiers, summaries, meta))
  write_text_file(
    "content/llms-full.txt",
    build_llms_full(tiers, tier_games, meta),
  )

  let stats = jget(meta, "stats")
  println("\nCatalog written:")
  println("  generated_at: \{generated_at}")
  println("  total games: \{jint(jget(stats, "total_games"))}")
  println("  avg discount: \{jint(jget(stats, "avg_discount"))}%")
  println("  avg review: \{jdouble(jget(stats, "avg_review_percent"))}%")
  println("  zh-CN supported: \{jint(jget(stats, "zh_cn_count"))}/1100")
  println("  _data/tiers.json, _data/meta.json")
  println("  content/llms.txt, content/llms-full.txt")
  println("  content/api/v1/*.json, catalog.csv")
}
