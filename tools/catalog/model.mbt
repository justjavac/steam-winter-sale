// Normalized game record, tier definitions and store-item parsing.

struct Game {
  appid : Int
  name : String
  price : Int
  original_price : Int
  discount_percent : Int
  review_label : String
  review_percent : Int
  review_count : Int
  review_score : Int
  release_ts : Int
  release_date : String
  release_year : Int
  developers : String
  publishers : String
  categories : Array[String]
  zh_cn : Bool
  zh_tw : Bool
  deck_code : Int
  deck_label : String
  description : String
  header_image : String
  steam_url : String
  mut score : Double
  mut quality : Double
  mut popularity : Double
  mut discount_value : Double
  mut rank : Int
}

struct TierDef {
  index : Int
  slug : String
  label : String
  short_label : String
  range_min : Int
  range_max : Int
  range_text : String
  tagline : String
  intro : String
}

let site_url : String = "https://steam-winter-sale.justjavac.com"
let sale_start_ts : Int = 1797530400
let sale_end_ts : Int = 1799085600
let max_release_ts : Int = 1797724800

fn tier_defs() -> Array[TierDef] {
  [
    {
      index: 0,
      slug: "1-10",
      label: "1–10 元",
      short_label: "¥1–10",
      range_min: 100,
      range_max: 1000,
      range_text: "¥1.00–¥9.99",
      tagline: "十块钱，买一段好时光",
      intro: "十块钱能买到什么？这一档藏着大量口碑惊人的老牌神作与独立精品：一杯奶茶的预算，就能把 Left 4 Dead 2、INSIDE、Portal 2 这样的经典带回家。",
    },
    {
      index: 1,
      slug: "10-20",
      label: "10–20 元",
      short_label: "¥10–20",
      range_min: 1000,
      range_max: 2000,
      range_text: "¥10.00–¥19.99",
      tagline: "性价比最密集的甜点区",
      intro: "一顿简餐的预算，是全场性价比最密集的区间：3A 史低、独立神作与联机常青树扎堆，底特律：化身为人、GRIS、冰汽时代都在这里。",
    },
    {
      index: 2,
      slug: "20-30",
      label: "20–30 元",
      short_label: "¥20–30",
      range_min: 2000,
      range_max: 3000,
      range_text: "¥20.00–¥29.99",
      tagline: "高分独游与经典 3A 的主场",
      intro: "三十元档开始出现大量高分独游与经典 3A：星露谷物语、Hollow Knight、Titanfall 2、文明 VI 都在这个区间，口碑与折扣兼得，最适合囤货。",
    },
    {
      index: 3,
      slug: "30-40",
      label: "30–40 元",
      short_label: "¥30–40",
      range_min: 3000,
      range_max: 4000,
      range_text: "¥30.00–¥39.99",
      tagline: "一顿外卖，换几十小时快乐",
      intro: "三十多块的预算，已经能拿下双人成行、神界：原罪 2、生化危机 2 这类口碑大作，也有深岩银河、怪物猎人：世界这样能玩上几百小时的联机常青树。",
    },
    {
      index: 4,
      slug: "40-50",
      label: "40–50 元",
      short_label: "¥40–50",
      range_min: 4000,
      range_max: 5000,
      range_text: "¥40.00–¥49.99",
      tagline: "准 3A 与年度游戏的折扣带",
      intro: "五十元档是准 3A 与高分独游的主场：生化危机 4、死亡搁浅导演剪辑版、刺客信条：奥德赛、死亡细胞，想玩点大的又不想花太多，从这里挑。",
    },
    {
      index: 5,
      slug: "50-60",
      label: "50–60 元",
      short_label: "¥50–60",
      range_min: 5000,
      range_max: 6000,
      range_text: "¥50.00–¥59.99",
      tagline: "耐玩度拉满的一档",
      intro: "五六十元档常见高分策略、模拟与日系名作：Half-Life: Alyx、CLANNAD、十字军之王 III、Hi-Fi RUSH、人中之龙 8，体量与耐玩度都明显上一个台阶。",
    },
    {
      index: 6,
      slug: "60-70",
      label: "60–70 元",
      short_label: "¥60–70",
      range_min: 6000,
      range_max: 7000,
      range_text: "¥60.00–¥69.99",
      tagline: "七十元以内摸到体量大作",
      intro: "七十元以内，已经能摸到 Red Dead Redemption 2、天国：拯救 2、全面战争：战锤 2 这类大体量作品；对想补一款能玩整个冬天的玩家，这一档很稳。",
    },
    {
      index: 7,
      slug: "70-80",
      label: "70–80 元",
      short_label: "¥70–80",
      range_min: 7000,
      range_max: 8000,
      range_text: "¥70.00–¥79.99",
      tagline: "当季热门与长线大作",
      intro: "七八十元档是当季热门大作与长线运营游戏的主战场：巫师 3 重制版、幻兽帕鲁、极限竞速：地平线 5、GTA V 增强版，折扣一到就值得出手。",
    },
    {
      index: 8,
      slug: "80-90",
      label: "80–90 元",
      short_label: "¥80–90",
      range_min: 8000,
      range_max: 9000,
      range_text: "¥80.00–¥89.99",
      tagline: "日系 RPG 与开放世界扎堆",
      intro: "九十元以内，女神异闻录 5 皇家版、赛博朋克 2077、真·女神转生 V Vengeance 等日系角色扮演与开放世界大作扎堆，适合挑一款认真通关。",
    },
    {
      index: 9,
      slug: "90-100",
      label: "90–100 元",
      short_label: "¥90–100",
      range_min: 9000,
      range_max: 10000,
      range_text: "¥90.00–¥99.99",
      tagline: "百元关口，精品云集",
      intro: "百元关口的精品档：骑马与砍杀 II、仁王 2 完全版、碧蓝幻想 Relink、幸福工厂、AI LIMIT 无限机兵，差几块钱就能拿下体量扎实的作品。",
    },
    {
      index: 10,
      slug: "100-plus",
      label: "100 元以上",
      short_label: "¥100+",
      range_min: 10000,
      range_max: 0,
      range_text: "¥100.00 以上",
      tagline: "不拼低价，拼体量与口碑",
      intro: "一百元以上不拼低价，拼的是体量与口碑：黑神话：悟空、艾尔登法环、博德之门 3、只狼、双影奇境，年度大作与必玩经典都在这一档。",
    },
  ]
}

fn tier_slug_for_price(price : Int) -> String? {
  if price < 100 {
    None
  } else if price < 1000 {
    Some("1-10")
  } else if price < 10000 {
    let lo = price / 1000 * 10
    Some(lo.to_string() + "-" + (lo + 10).to_string())
  } else {
    Some("100-plus")
  }
}

fn strip_html(input : String) -> String {
  let buf = StringBuilder(capacity=input.length())
  let mut in_tag = false
  for i in 0..<input.length() {
    match input.get(i) {
      Some(c) => {
        let code = c.to_int()
        if code == 60 {
          in_tag = true
        } else if code == 62 {
          in_tag = false
        } else if !in_tag {
          buf.write_string(input[i:i + 1].to_string())
        }
      }
      None => ()
    }
  }
  let text = buf.to_string()
    .replace_all(old="&amp;", new="&")
    .replace_all(old="&quot;", new="\"")
    .replace_all(old="&#39;", new="'")
    .replace_all(old="&lt;", new="<")
    .replace_all(old="&gt;", new=">")
    .replace_all(old="\r", new=" ")
    .replace_all(old="\n", new=" ")
    .replace_all(old="\t", new=" ")
    .replace_all(old="  ", new=" ")
  text.trim().to_string()
}

fn unescape_entities(input : String) -> String {
  input
    .replace_all(old="&amp;", new="&")
    .replace_all(old="&quot;", new="\"")
    .replace_all(old="&#39;", new="'")
    .replace_all(old="&#x27;", new="'")
    .replace_all(old="&lt;", new="<")
    .replace_all(old="&gt;", new=">")
}

fn join_names(j : Json) -> String {
  let names : Array[String] = []
  for x in jarr(j) {
    let name = unescape_entities(jstr(jget(x, "name")).trim().to_string())
    if name.length() > 0 && names.length() < 3 {
      names.push(name)
    }
  }
  names.join(" / ")
}

fn int_in_array(arr : Array[Json], target : Int) -> Bool {
  for x in arr {
    if jint(x) == target {
      return true
    }
  }
  false
}

fn collect_categories(item : Json) -> Array[String] {
  let cats = jget(item, "categories")
  let players = jarr(jget(cats, "supported_player_categoryids"))
  let features = jarr(jget(cats, "feature_categoryids"))
  let controllers = jarr(jget(cats, "controller_categoryids"))
  let out : Array[String] = []
  // Priority order: player modes first, then controller/feature flags.
  let player_map : Array[(Int, String)] = [
    (2, "单人"),
    (1, "多人"),
    (9, "合作"),
    (38, "在线合作"),
    (39, "同屏合作"),
    (24, "同屏/分屏"),
    (48, "局域网"),
  ]
  for pair in player_map {
    if int_in_array(players, pair.0) {
      out.push(pair.1)
    }
  }
  if int_in_array(controllers, 28) || int_in_array(features, 28) {
    out.push("手柄")
  }
  if int_in_array(features, 22) {
    out.push("成就")
  }
  if int_in_array(features, 23) {
    out.push("云存档")
  }
  if int_in_array(features, 44) {
    out.push("远程同乐")
  }
  // Keep cards compact.
  if out.length() > 4 {
    out[:4].to_array()
  } else {
    out
  }
}

fn deck_info(code : Int) -> (String, String) {
  if code == 3 {
    ("verified", "Deck 已验证")
  } else if code == 2 {
    ("playable", "Deck 可玩")
  } else if code == 1 {
    ("unsupported", "Deck 不支持")
  } else {
    ("", "")
  }
}

fn parse_store_item(item : Json) -> Game? {
  if jint(jget(item, "success")) != 1 {
    return None
  }
  if !jbool(jget(item, "visible")) {
    return None
  }
  // type 0 = game; 6 = software; DLC / soundtrack / video are other values.
  if jint(jget(item, "type")) != 0 {
    return None
  }
  let appid = jint(jget(item, "id"))
  let name = unescape_entities(jstr(jget(item, "name")).trim().to_string())
  if appid <= 0 || name.length() == 0 {
    return None
  }
  let best = jget(item, "best_purchase_option")
  if best is Null {
    return None
  }
  let price = jint(jget(best, "final_price_in_cents"))
  let original = jint(jget(best, "original_price_in_cents"))
  let discount = jint(jget(best, "discount_pct"))
  let included = jint(jget(best, "included_game_count"))
  if price < 100 || original <= price || discount <= 0 {
    return None
  }
  if included > 1 {
    return None
  }
  let release = jget(item, "release")
  let release_ts = jint(jget(release, "steam_release_date"))
  if release_ts <= 0 || release_ts > max_release_ts {
    return None
  }
  let reviews = jget(item, "reviews")
  let mut summary = jget(reviews, "summary_language_specific")
  if jint(jget(summary, "review_count")) <= 0 {
    summary = jget(reviews, "summary_filtered")
  }
  let review_count = jint(jget(summary, "review_count"))
  let review_percent = jint(jget(summary, "percent_positive"))
  if review_count < 30 || review_percent <= 0 {
    return None
  }
  let mut review_label = jstr(jget(summary, "review_score_label"))
  if review_label.length() == 0 {
    review_label = "玩家评测"
  }
  let review_score = jint(jget(summary, "review_score"))
  let basic = jget(item, "basic_info")
  let mut description = strip_html(jstr(jget(basic, "short_description")))
  if description.length() == 0 {
    description = "Steam 冬季特卖折扣游戏，点击前往商店查看详细介绍。"
  }
  let developers = join_names(jget(basic, "developers"))
  let publishers = join_names(jget(basic, "publishers"))
  let categories = collect_categories(item)
  let mut zh_cn = false
  let mut zh_tw = false
  for lang in jarr(jget(item, "supported_languages")) {
    if jbool(jget(lang, "supported")) {
      let el = jint(jget(lang, "elanguage"))
      if el == 6 {
        zh_cn = true
      }
      if el == 7 {
        zh_tw = true
      }
    }
  }
  let deck_code = jint(jget(jget(item, "platforms"), "steam_deck_compat_category"))
  let (deck_key, deck_label) = deck_info(deck_code)
  let header_image = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" +
    appid.to_string() +
    "/header.jpg"
  let steam_url = "https://store.steampowered.com/app/" + appid.to_string() + "/"
  Some({
    appid,
    name,
    price,
    original_price: original,
    discount_percent: discount,
    review_label,
    review_percent,
    review_count,
    review_score,
    release_ts,
    release_date: format_date(release_ts),
    release_year: year_of(release_ts),
    developers,
    publishers,
    categories,
    zh_cn,
    zh_tw,
    deck_code,
    deck_label: if deck_key == "" { "" } else { deck_label },
    description,
    header_image,
    steam_url,
    score: 0.0,
    quality: 0.0,
    popularity: 0.0,
    discount_value: 0.0,
    rank: 0,
  })
}
