// Steam storefront collection: search pages for candidate appids, then the
// public IStoreBrowseService batch endpoint for authoritative CN prices,
// reviews, assets, languages and release data.

let search_sources : Array[(String, String, String, Int)] = [
  ("relevance", "sort_by=_ASC", "", 50),
  ("reviews", "sort_by=Reviews_DESC", "", 30),
  ("price100", "sort_by=Price_DESC", "&maxprice=100", 18),
]

fn search_url(source : (String, String, String, Int), page : Int) -> String {
  let (_, sort, maxprice, _) = source
  let start = page * 100
  "https://store.steampowered.com/search/results/?query&start=\{start}&count=100&specials=1&category1=998\{maxprice}&\{sort}&cc=cn&l=schinese&infinite=1"
}

fn extract_appids(html : String) -> Array[Int] {
  let out : Array[Int] = []
  let needle = "data-ds-appid=\""
  let mut pos = 0
  while true {
    match find_from(html, needle, pos) {
      Some(i) => {
        let from = i + needle.length()
        let mut j = from
        while j < html.length() {
          match html.get(j) {
            Some(c) =>
              if c >= 48 && c <= 57 {
                j += 1
              } else {
                break
              }
            None => break
          }
        }
        if j > from {
          out.push(parse_int(html[from:j].to_string()))
        }
        pos = if j > i { j } else { i + 1 }
      }
      None => break
    }
  }
  out
}

async fn fetch_search_pages() -> Array[Int] {
  ensure_dir("data/raw/search")
  let seen : Map[Int, Bool] = Map::new()
  let appids : Array[Int] = []
  let mut fetched = 0
  let mut cached = 0
  for source in search_sources {
    let (name, _, _, pages) = source
    for page in 0..<pages {
      let path = "data/raw/search/\{name}_\{pad3(page)}.json"
      let mut text : String? = read_text_file(path)
      if text is None {
        let url = search_url(source, page)
        text = http_get_text(url)
        if text is Some(body) {
          write_text_file(path, body)
          fetched += 1
          @async.sleep(320)
        } else {
          println("search failed: \{name} page \{page}")
        }
      } else {
        cached += 1
      }
      match text {
        Some(body) => {
          let parsed = @json.parse(body) catch { _ => continue }
          let html = jstr(jget(parsed, "results_html"))
          let ids = extract_appids(html)
          for id in ids {
            if id > 0 && !seen.contains(id) {
              seen.set(id, true)
              appids.push(id)
            }
          }
        }
        None => ()
      }
    }
    println("search source \{name}: total unique appids so far \{appids.length()}")
  }
  println("search pages: \{fetched} fetched, \{cached} cached, \{appids.length()} unique appids")
  let arr = Json::array(appids.map(fn(id) { jnum(id) }))
  write_text_file("data/raw/appids.json", arr.stringify())
  appids
}

fn browse_url(batch : Array[Int]) -> String {
  let sb = StringBuilder(capacity=2048)
  sb.write_string(
    "{\"ids\":[",
  )
  let mut first = true
  for id in batch {
    if !first {
      sb.write_string(",")
    }
    first = false
    sb.write_string("{\"appid\":")
    sb.write_string(id.to_string())
    sb.write_string("}")
  }
  sb.write_string(
    "],\"context\":{\"language\":\"schinese\",\"country_code\":\"CN\"},\"data_request\":{\"include_basic_info\":true,\"include_assets\":true,\"include_reviews\":true,\"include_release\":true,\"include_platforms\":true,\"include_tag_count\":0,\"include_supported_languages\":true,\"include_all_purchase_options\":true}}",
  )
  "https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=" +
  url_encode(sb.to_string())
}

async fn fetch_item_batches(appids : Array[Int]) -> Unit {
  ensure_dir("data/raw/items")
  let batch_size = 50
  let total_batches = (appids.length() + batch_size - 1) / batch_size
  let mut fetched = 0
  let mut cached = 0
  let mut failed = 0
  for b in 0..<total_batches {
    let start = b * batch_size
    let end = if start + batch_size < appids.length() {
      start + batch_size
    } else {
      appids.length()
    }
    let batch : Array[Int] = []
    for i in start..<end {
      batch.push(appids[i])
    }
    let path = "data/raw/items/batch_\{pad4(b)}.json"
    if read_text_file(path) is Some(_) {
      cached += 1
      continue
    }
    let url = browse_url(batch)
    let text = http_get_text(url)
    match text {
      Some(body) => {
        // Only cache a response that actually carries store_items.
        let ok = @json.parse(body) catch { _ => Json::null() }
        let items = jget(jget(ok, "response"), "store_items")
        if jarr(items).length() > 0 {
          write_text_file(path, body)
          fetched += 1
          @async.sleep(160)
        } else {
          failed += 1
          println("browse batch \{b} returned no items")
        }
      }
      None => {
        failed += 1
        println("browse batch \{b} failed")
      }
    }
    if (b + 1) % 20 == 0 {
      println("browse batches: \{b + 1}/\{total_batches}")
    }
  }
  println("browse batches: \{fetched} fetched, \{cached} cached, \{failed} failed, \{total_batches} total")
}

async fn load_appids() -> Array[Int] {
  match read_text_file("data/raw/appids.json") {
    Some(text) => {
      let parsed = @json.parse(text) catch { _ => Json::null() }
      jarr(parsed).map(fn(j) { jint(j) })
    }
    None => []
  }
}
