// Scoring, tiering and per-tier top-100 selection.

fn clamp01(x : Double) -> Double {
  if x < 0.0 {
    0.0
  } else if x > 1.0 {
    1.0
  } else {
    x
  }
}

fn score_game(g : Game) -> Unit {
  let n = to_double_wrap(g.review_count)
  let pct = to_double_wrap(g.review_percent)
  // Bayesian quality: shrink small review samples toward 70%.
  let q = (pct * n + 70.0 * 50.0) / (n + 50.0) / 100.0
  // Popularity on a log scale, 1M reviews ≈ 1.0.
  let pop = clamp01(@math.log10(n + 10.0) / 6.0)
  let disc = clamp01(to_double_wrap(g.discount_percent) / 100.0)
  g.quality = q
  g.popularity = pop
  g.discount_value = disc
  g.score = 0.5 * q + 0.25 * pop + 0.25 * disc
}

async fn load_games(appids : Array[Int]) -> Array[Game] {
  let games : Array[Game] = []
  let seen : Map[Int, Bool] = Map::new()
  let batch_size = 50
  let total_batches = (appids.length() + batch_size - 1) / batch_size
  for b in 0..<total_batches {
    let path = "data/raw/items/batch_\{pad4(b)}.json"
    match read_text_file(path) {
      Some(text) => {
        let parsed = @json.parse(text) catch { _ => continue }
        let items = jarr(jget(jget(parsed, "response"), "store_items"))
        for item in items {
          match parse_store_item(item) {
            Some(g) =>
              if !seen.contains(g.appid) {
                seen.set(g.appid, true)
                score_game(g)
                games.push(g)
              }
            None => ()
          }
        }
      }
      None => ()
    }
  }
  println("normalized games: \{games.length()} (from \{appids.length()} candidate appids)")
  games
}

fn cmp_game(a : Game, b : Game) -> Int {
  if a.score > b.score {
    -1
  } else if a.score < b.score {
    1
  } else if a.review_count > b.review_count {
    -1
  } else if a.review_count < b.review_count {
    1
  } else if a.appid < b.appid {
    -1
  } else if a.appid > b.appid {
    1
  } else {
    0
  }
}

fn select_top100(candidates : Array[Game]) -> Array[Game] {
  let sorted = candidates.copy()
  sorted.sort_by(cmp_game)
  let picked : Array[Game] = []
  let picked_ids : Map[Int, Bool] = Map::new()
  let dev_count : Map[String, Int] = Map::new()
  // Pass 1: keep the ranking diverse — at most 6 titles per developer.
  for g in sorted {
    if picked.length() >= 100 {
      break
    }
    let dev = if g.developers == "" { "(unknown)" } else { g.developers }
    let count = match dev_count.get(dev) {
      Some(c) => c
      None => 0
    }
    if count < 6 {
      dev_count.set(dev, count + 1)
      picked.push(g)
      picked_ids.set(g.appid, true)
    }
  }
  // Pass 2: if the diversity cap left us short, fill by raw score.
  if picked.length() < 100 {
    for g in sorted {
      if picked.length() >= 100 {
        break
      }
      if !picked_ids.contains(g.appid) {
        picked.push(g)
        picked_ids.set(g.appid, true)
      }
    }
  }
  for i in 0..<picked.length() {
    picked[i].rank = i + 1
  }
  picked
}
