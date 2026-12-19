// CLI for the catalog pipeline.
//
//   moon run tools/catalog --target native -- refresh
//   moon run tools/catalog --target native -- fetch-search
//   moon run tools/catalog --target native -- fetch-items
//   moon run tools/catalog --target native -- emit

async fn main {
  let args = @env.args()
  let cmd = if args.length() > 1 { args[1] } else { "refresh" }
  match cmd {
    "fetch-search" => {
      let ids = fetch_search_pages()
      println("fetched \{ids.length()} candidate appids")
    }
    "fetch-items" => {
      let ids = load_appids()
      fetch_item_batches(ids)
    }
    "emit" => emit_all()
    "refresh" => {
      let ids = fetch_search_pages()
      fetch_item_batches(ids)
      emit_all()
    }
    "help" => {
      println("Usage: moon run tools/catalog --target native -- <refresh|fetch-search|fetch-items|emit>")
    }
    _ => {
      println("Unknown command: \{cmd}")
      println("Usage: moon run tools/catalog --target native -- <refresh|fetch-search|fetch-items|emit>")
      @env.exit(1)
    }
  }
}
