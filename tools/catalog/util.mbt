// Small shared helpers for the catalog pipeline.

fn jget(j : Json, key : String) -> Json {
  match j {
    Object(m) =>
      match m.get(key) {
        Some(v) => v
        None => Json::null()
      }
    _ => Json::null()
  }
}

fn jidx(j : Json, idx : Int) -> Json {
  match j {
    Array(items) =>
      if idx >= 0 && idx < items.length() {
        items[idx]
      } else {
        Json::null()
      }
    _ => Json::null()
  }
}

fn jstr(j : Json) -> String {
  match j {
    String(s) => s
    _ => ""
  }
}

fn jint(j : Json) -> Int {
  match j {
    Number(x, ..) => x.to_int()
    String(s) => parse_int(s)
    _ => 0
  }
}

fn jdouble(j : Json) -> Double {
  match j {
    Number(x, ..) => x
    String(s) => to_double_wrap(parse_int(s))
    _ => 0.0
  }
}

fn jbool(j : Json) -> Bool {
  match j {
    True => true
    _ => false
  }
}

fn jarr(j : Json) -> Array[Json] {
  match j {
    Array(items) => items
    _ => []
  }
}

fn obj(pairs : Array[(String, Json)]) -> Json {
  let m : Map[String, Json] = Map::new()
  for p in pairs {
    m.set(p.0, p.1)
  }
  Json::object(m)
}

fn jnum(i : Int) -> Json {
  Json::number(to_double_wrap(i))
}

fn jdbl(x : Double) -> Json {
  // Keep scores readable in JSON output.
  let rounded = (x * 1000.0 + 0.5).to_int()
  Json::number(to_double_wrap(rounded) / 1000.0)
}

fn jstring(s : String) -> Json {
  Json::string(s)
}

fn jboolv(b : Bool) -> Json {
  if b {
    Json::boolean(true)
  } else {
    Json::boolean(false)
  }
}

fn parse_int(s : String) -> Int {
  let mut n = 0
  let mut i = 0
  let mut neg = false
  if s.length() > 0 && s.get(0) == Some(45) {
    neg = true
    i = 1
  }
  while i < s.length() {
    match s.get(i) {
      Some(c) =>
        if c >= 48 && c <= 57 {
          n = n * 10 + (c.to_int() - 48)
        } else {
          break
        }
      None => break
    }
    i += 1
  }
  if neg {
    -n
  } else {
    n
  }
}

fn find_from(s : String, sub : String, start : Int) -> Int? {
  if start >= s.length() {
    return None
  }
  match s[start:].find(sub) {
    Some(pos) => Some(pos + start)
    None => None
  }
}

fn slice_between(s : String, a : String, b : String) -> String {
  match s.find(a) {
    Some(i) => {
      let from = i + a.length()
      match find_from(s, b, from) {
        Some(j) => s[from:j].to_string()
        None => ""
      }
    }
    None => ""
  }
}

fn pad2(n : Int) -> String {
  if n < 10 {
    "0" + n.to_string()
  } else {
    n.to_string()
  }
}

fn pad3(n : Int) -> String {
  if n < 10 {
    "00" + n.to_string()
  } else if n < 100 {
    "0" + n.to_string()
  } else {
    n.to_string()
  }
}

fn pad4(n : Int) -> String {
  if n < 10 {
    "000" + n.to_string()
  } else if n < 100 {
    "00" + n.to_string()
  } else if n < 1000 {
    "0" + n.to_string()
  } else {
    n.to_string()
  }
}

fn civil_from_days(z0 : Int) -> (Int, Int, Int) {
  let z = z0 + 719468
  let era = (if z >= 0 { z } else { z - 146096 }) / 146097
  let doe = z - era * 146097
  let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365
  let y = yoe + era * 400
  let doy = doe - (365 * yoe + yoe / 4 - yoe / 100)
  let mp = (5 * doy + 2) / 153
  let d = doy - (153 * mp + 2) / 5 + 1
  let m = mp + (if mp < 10 { 3 } else { -9 })
  let y2 = y + (if m <= 2 { 1 } else { 0 })
  (y2, m, d)
}

fn date_parts(secs : Int) -> (Int, Int, Int, Int, Int, Int) {
  let days = secs / 86400
  let rem = secs % 86400
  let (y, m, d) = civil_from_days(days)
  let hh = rem / 3600
  let mm = (rem % 3600) / 60
  let ss = rem % 60
  (y, m, d, hh, mm, ss)
}

fn format_date(secs : Int) -> String {
  let (y, m, d, _, _, _) = date_parts(secs)
  pad4(y) + "-" + pad2(m) + "-" + pad2(d)
}

fn year_of(secs : Int) -> Int {
  let (y, _, _, _, _, _) = date_parts(secs)
  y
}

fn format_iso_beijing(secs_utc : Int) -> String {
  let secs = secs_utc + 8 * 3600
  let (y, m, d, hh, mm, ss) = date_parts(secs)
  pad4(y) +
  "-" +
  pad2(m) +
  "-" +
  pad2(d) +
  "T" +
  pad2(hh) +
  ":" +
  pad2(mm) +
  ":" +
  pad2(ss) +
  "+08:00"
}

fn format_price(cents : Int) -> String {
  let yuan = cents / 100
  let fen = cents % 100
  "¥" + yuan.to_string() + "." + pad2(fen)
}

fn format_count(n : Int) -> String {
  if n >= 10000 {
    let wan = n / 10000
    let rem = (n % 10000) / 1000
    if rem == 0 {
      wan.to_string() + " 万"
    } else {
      wan.to_string() + "." + rem.to_string() + " 万"
    }
  } else if n >= 1000 {
    // 1,234 style grouping.
    let thousands = n / 1000
    let rest = n % 1000
    thousands.to_string() + "," + pad3(rest)
  } else {
    n.to_string()
  }
}

fn round_int(x : Double) -> Int {
  if x >= 0.0 {
    (x + 0.5).to_int()
  } else {
    (x - 0.5).to_int()
  }
}

fn round1(x : Double) -> Double {
  to_double_wrap(round_int(x * 10.0)) / 10.0
}

fn url_encode(s : String) -> String {
  let hex = "0123456789ABCDEF"
  let buf = StringBuilder(capacity=s.length() * 2)
  for i in 0..<s.length() {
    match s.get(i) {
      Some(code) => {
        let c = code.to_int()
        let safe = (c >= 65 && c <= 90) ||
          (c >= 97 && c <= 122) ||
          (c >= 48 && c <= 57) ||
          c == 45 ||
          c == 95 ||
          c == 46 ||
          c == 126
        if safe {
          buf.write_string(s[i:i + 1].to_string())
        } else {
          buf.write_string("%")
          let hi = (c >> 4) & 15
          let lo = c & 15
          buf.write_string(hex[hi:hi + 1].to_string())
          buf.write_string(hex[lo:lo + 1].to_string())
        }
      }
      None => ()
    }
  }
  buf.to_string()
}

fn csv_escape(s : String) -> String {
  let needs_quote = s.find(",") is Some(_) ||
    s.find("\"") is Some(_) ||
    s.find("\n") is Some(_) ||
    s.find("\r") is Some(_)
  if needs_quote {
    "\"" + s.replace_all(old="\"", new="\"\"") + "\""
  } else {
    s
  }
}

async fn http_get_text(url : String) -> String? {
  for attempt in 0..<4 {
    let got = @http.get(url) catch {
      _ => {
        @async.sleep(700 + attempt * 500)
        continue
      }
    }
    let (resp, body) = got
    if resp.code == 200 {
      let text = body.text() catch {
        _ => {
          @async.sleep(700 + attempt * 500)
          continue
        }
      }
      return Some(text)
    }
    @async.sleep(700 + attempt * 500)
  }
  None
}

async fn ensure_dir(path : String) -> Unit {
  @fs.mkdir(path, recursive=true, allow_existing=true) catch {
    _ => ()
  }
}

async fn write_text_file(path : String, content : String) -> Unit {
  @fs.write_text(path, content) catch {
    e => println("write failed: \{path}: \{e}")
  }
}

async fn read_text_file(path : String) -> String? {
  let text = @fs.read_text(path) catch { _ => return None }
  if text.length() == 0 {
    None
  } else {
    Some(text)
  }
}

fn to_double_wrap(i : Int) -> Double {
  i.to_double()
}
