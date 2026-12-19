/* 冬促百选 — list table: favorites, filters, sorting, tier tabs, URL state, random pick, export. */
(function () {
  "use strict";

  var DC = (window.DC = window.DC || {});
  var FAV_KEY = "dongcu-baixuan-favs-v1";

  /* ---------------- Favorites ---------------- */

  function loadFavs() {
    try {
      var raw = window.localStorage.getItem(FAV_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.map(String) : [];
    } catch (err) {
      return [];
    }
  }

  var favSet = {};
  loadFavs().forEach(function (id) {
    favSet[String(id)] = true;
  });

  function saveFavs() {
    try {
      window.localStorage.setItem(FAV_KEY, JSON.stringify(Object.keys(favSet)));
    } catch (err) {
      /* localStorage may be unavailable in private mode; favorites stay in memory. */
    }
  }

  function favCount() {
    return Object.keys(favSet).length;
  }

  function syncFavUi() {
    var buttons = document.querySelectorAll(".fav-btn[data-fav]");
    Array.prototype.forEach.call(buttons, function (btn) {
      var active = !!favSet[String(btn.dataset.fav)];
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    var counters = document.querySelectorAll("[data-fav-count]");
    Array.prototype.forEach.call(counters, function (el) {
      el.textContent = String(favCount());
    });
  }

  DC.syncFavUi = syncFavUi;
  DC.favCount = favCount;

  /* ---------------- Tier toolbar ---------------- */

  var tierList = document.querySelector("[data-tier-list]");
  var applyFiltersRef = null;

  if (tierList) {
    var toolbar = document.querySelector("[data-tier-toolbar]");
    var cards = Array.prototype.slice.call(tierList.querySelectorAll(".game-row"));
    var groupRows = Array.prototype.slice.call(tierList.querySelectorAll(".group-row"));
    var origIndex = new Map();
    cards.forEach(function (card, i) {
      origIndex.set(card, i);
    });
    var isHome = document.body.classList.contains("page-home");
    var isTierPage = document.body.classList.contains("page-tier");
    var state = { filter: "all", query: "", sort: "rank", tier: "all" };
    var searchInput = toolbar ? toolbar.querySelector("[data-tier-search]") : null;
    var sortSelect = toolbar ? toolbar.querySelector("[data-tier-sort]") : null;
    var resultCount = document.querySelector("[data-result-count]");
    var exportFavsBtn = document.querySelector("[data-export-favs]");
    var emptyState = document.querySelector("[data-empty]");
    var emptyText = document.querySelector("[data-empty-text]");
    var emptyFavLink = document.querySelector("[data-empty-fav-link]");
    var chips = toolbar ? Array.prototype.slice.call(toolbar.querySelectorAll("[data-filter]")) : [];
    var tabs = isHome ? Array.prototype.slice.call(document.querySelectorAll("[data-tier-tab]")) : [];

    function matchesTier(card) {
      return state.tier === "all" || card.dataset.tier === state.tier;
    }

    function matchesFilter(card, filter) {
      var cats = card.dataset.cats || "";
      var review = Number(card.dataset.review || 0);
      var reviews = Number(card.dataset.reviews || 0);
      var deck = card.dataset.deck || "";
      if (filter === "all") return true;
      if (filter === "zh") return card.dataset.zh === "1";
      if (filter === "top") return review >= 90 && reviews >= 100;
      if (filter === "deck") return deck === "verified" || deck === "playable";
      if (filter === "single") return cats.indexOf("单人") !== -1;
      if (filter === "coop") return cats.indexOf("合作") !== -1 || cats.indexOf("多人") !== -1;
      if (filter === "fav") return !!favSet[String(card.dataset.appid)];
      return true;
    }

    function matchesQuery(card, query) {
      if (!query) return true;
      var haystack = [
        card.dataset.name || "",
        card.dataset.cats || "",
        card.dataset.appid || "",
        card.dataset.dev || ""
      ].join(" ").toLowerCase();
      return haystack.indexOf(query) !== -1;
    }

    function placeGroups() {
      groupRows.forEach(function (group) {
        var slug = group.dataset.group;
        var first = null;
        for (var i = 0; i < cards.length; i += 1) {
          if (cards[i].dataset.tier === slug) {
            first = cards[i];
            break;
          }
        }
        if (first) tierList.insertBefore(group, first);
      });
    }

    function restoreRankOrder() {
      var ordered = cards.slice().sort(function (a, b) {
        return origIndex.get(a) - origIndex.get(b);
      });
      ordered.forEach(function (card) {
        tierList.appendChild(card);
      });
      placeGroups();
    }

    function sortCards() {
      var sort = state.sort;
      if (sort === "rank") {
        restoreRankOrder();
        return;
      }
      var sorted = cards.slice().sort(function (a, b) {
        var av, bv;
        if (sort === "price-asc") {
          av = Number(a.dataset.price || 0); bv = Number(b.dataset.price || 0);
          if (av !== bv) return av - bv;
        } else if (sort === "price-desc") {
          av = Number(a.dataset.price || 0); bv = Number(b.dataset.price || 0);
          if (av !== bv) return bv - av;
        } else if (sort === "discount") {
          av = Number(a.dataset.discount || 0); bv = Number(b.dataset.discount || 0);
          if (av !== bv) return bv - av;
        } else if (sort === "review") {
          av = Number(a.dataset.review || 0); bv = Number(b.dataset.review || 0);
          if (av !== bv) return bv - av;
        } else if (sort === "reviews") {
          av = Number(a.dataset.reviews || 0); bv = Number(b.dataset.reviews || 0);
          if (av !== bv) return bv - av;
        }
        return origIndex.get(a) - origIndex.get(b);
      });
      sorted.forEach(function (card) {
        tierList.appendChild(card);
      });
    }

    function syncUrl() {
      var params = new URLSearchParams();
      if (state.query.trim()) params.set("q", state.query.trim());
      if (state.filter !== "all") params.set("filter", state.filter);
      if (state.sort !== "rank") params.set("sort", state.sort);
      if (isHome && state.tier !== "all") params.set("tier", state.tier);
      var qs = params.toString();
      var next = window.location.pathname + (qs ? "?" + qs : "");
      if (window.location.search !== (qs ? "?" + qs : "")) {
        window.history.replaceState(null, "", next + window.location.hash);
      }
    }

    function applyFilters() {
      var query = state.query.trim().toLowerCase();
      var visible = 0;
      var tierHasVisible = {};
      cards.forEach(function (card) {
        var show = matchesTier(card) && matchesFilter(card, state.filter) && matchesQuery(card, query);
        card.hidden = !show;
        if (show) {
          visible += 1;
          tierHasVisible[card.dataset.tier] = true;
        }
      });
      var groupsAllowed = state.sort === "rank" && state.tier === "all";
      groupRows.forEach(function (group) {
        group.hidden = !(groupsAllowed && !!tierHasVisible[group.dataset.group]);
      });
      if (resultCount) {
        resultCount.textContent = "显示 " + visible + " / " + cards.length + " 款";
      }
      if (emptyState) {
        emptyState.hidden = visible !== 0;
      }
      if (visible === 0) {
        var noFavs = state.filter === "fav" && favCount() === 0;
        if (emptyText) {
          if (noFavs) {
            emptyText.textContent = "还没有收藏。点击任意游戏右侧的收藏图标，就能把想买的加入「收藏」。";
          } else if (state.filter === "fav" && favCount() > 0) {
            emptyText.textContent = "当前条件下没有收藏的游戏，换个关键词或查看全部档位的收藏。";
          } else {
            emptyText.textContent = isTierPage ? "换个关键词，或清空筛选重新看看本档 100 款。" : "换个关键词，或清空筛选重新看看全部 1,100 款。";
          }
        }
        if (emptyFavLink) {
          emptyFavLink.hidden = !(isTierPage && state.filter === "fav" && favCount() > 0);
        }
      }
      if (exportFavsBtn) {
        exportFavsBtn.hidden = !(state.filter === "fav" && favCount() > 0);
      }
    }

    applyFiltersRef = applyFilters;
    DC.applyFilters = applyFilters;

    function setFilter(filter) {
      state.filter = filter;
      chips.forEach(function (chip) {
        var active = chip.dataset.filter === filter;
        chip.classList.toggle("is-active", active);
        chip.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
      syncUrl();
    }

    function setTier(slug) {
      state.tier = slug;
      tabs.forEach(function (tab) {
        var active = tab.dataset.tierTab === slug;
        tab.classList.toggle("is-active", active);
        if (active) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");
      });
      if (state.sort === "rank") restoreRankOrder();
      applyFilters();
      syncUrl();
    }

    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.classList.contains("is-active") ? "true" : "false");
      chip.addEventListener("click", function () {
        setFilter(chip.dataset.filter || "all");
      });
    });

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        var slug = tab.dataset.tierTab || "all";
        if (slug === state.tier) return;
        setTier(slug);
        var anchor = document.getElementById("tiers");
        if (anchor && window.scrollY > anchor.offsetTop + 120) {
          anchor.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    if (searchInput) {
      var debounceTimer = null;
      searchInput.addEventListener("input", function () {
        window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(function () {
          state.query = searchInput.value || "";
          applyFilters();
          syncUrl();
        }, 110);
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", function () {
        state.sort = sortSelect.value || "rank";
        sortCards();
        applyFilters();
        syncUrl();
      });
    }

    if (exportFavsBtn) {
      exportFavsBtn.addEventListener("click", function () {
        var lines = [];
        cards.forEach(function (card) {
          if (card.hidden || !favSet[String(card.dataset.appid)]) return;
          var priceEl = card.querySelector(".price-now");
          lines.push(
            "- " + card.dataset.name + "（" + (priceEl ? priceEl.textContent.trim() : "¥" + (Number(card.dataset.price) / 100)) +
            "，-" + card.dataset.discount + "%）" + window.location.origin + "/tier/" + card.dataset.tier + "/#app-" + card.dataset.appid
          );
        });
        if (!lines.length) {
          DC.toast("当前没有可导出的收藏");
          return;
        }
        DC.copyText("冬促百选 · 我的收藏（" + lines.length + " 款）\n" + lines.join("\n"), function () {
          DC.toast("已复制 " + lines.length + " 款收藏清单");
        }, function () {
          DC.toast("复制失败，请检查浏览器剪贴板权限");
        });
      });
    }

    var resetBtn = document.querySelector("[data-reset-filters]");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.query = "";
        state.sort = "rank";
        if (searchInput) searchInput.value = "";
        if (sortSelect) sortSelect.value = "rank";
        if (isHome && state.tier !== "all") {
          state.tier = "all";
          tabs.forEach(function (tab) {
            var active = tab.dataset.tierTab === "all";
            tab.classList.toggle("is-active", active);
            if (active) tab.setAttribute("aria-current", "page");
            else tab.removeAttribute("aria-current");
          });
        }
        sortCards();
        setFilter("all");
      });
    }

    function randomPick() {
      var visibleCards = cards.filter(function (card) {
        return !card.hidden;
      });
      if (!visibleCards.length) {
        DC.toast("当前筛选下没有可抽取的游戏");
        return;
      }
      var card = visibleCards[Math.floor(Math.random() * visibleCards.length)];
      cards.forEach(function (c) {
        c.classList.remove("is-picked");
      });
      card.classList.add("is-picked");
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      DC.toast("抽到 #" + card.dataset.rank + "：" + card.dataset.name);
      window.setTimeout(function () {
        card.classList.remove("is-picked");
      }, 3200);
    }

    Array.prototype.forEach.call(document.querySelectorAll("[data-random-pick]"), function (btn) {
      btn.addEventListener("click", randomPick);
    });

    /* Restore state from URL (?q=&filter=&sort=&tier=) */
    (function initFromUrl() {
      var params = new URLSearchParams(window.location.search);
      var q = params.get("q");
      if (q) {
        state.query = q;
        if (searchInput) searchInput.value = q;
      }
      var filter = params.get("filter");
      if (filter && ["all", "zh", "top", "deck", "single", "coop", "fav"].indexOf(filter) !== -1) {
        state.filter = filter;
        chips.forEach(function (chip) {
          var active = chip.dataset.filter === filter;
          chip.classList.toggle("is-active", active);
          chip.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }
      var sort = params.get("sort");
      if (sort && ["rank", "price-asc", "price-desc", "discount", "review", "reviews"].indexOf(sort) !== -1) {
        state.sort = sort;
        if (sortSelect) sortSelect.value = sort;
      }
      if (isHome) {
        var tier = params.get("tier");
        if (tier && tabs.some(function (t) { return t.dataset.tierTab === tier; })) {
          state.tier = tier;
          tabs.forEach(function (tab) {
            var active = tab.dataset.tierTab === tier;
            tab.classList.toggle("is-active", active);
            if (active) tab.setAttribute("aria-current", "page");
            else tab.removeAttribute("aria-current");
          });
        }
      }
      sortCards();
      applyFilters();
    })();
  }

  /* ---------------- Favorites & copy links (delegated) ---------------- */

  document.addEventListener("click", function (event) {
    var favBtn = event.target.closest ? event.target.closest(".fav-btn[data-fav]") : null;
    if (favBtn) {
      event.preventDefault();
      var id = String(favBtn.dataset.fav);
      if (favSet[id]) {
        delete favSet[id];
        DC.toast("已取消收藏");
      } else {
        favSet[id] = true;
        DC.toast("已收藏（共 " + favCount() + " 款），可在「收藏」中查看");
      }
      saveFavs();
      syncFavUi();
      if (typeof applyFiltersRef === "function") applyFiltersRef();
      return;
    }

    var copyBtn = event.target.closest ? event.target.closest("[data-copy]") : null;
    if (copyBtn) {
      event.preventDefault();
      var path = copyBtn.dataset.copy || "";
      DC.copyText(window.location.origin + path, function () {
        DC.toast("榜位链接已复制");
      }, function () {
        DC.toast("复制失败，请手动复制地址栏链接");
      });
    }
  });

  syncFavUi();
})();
