/* 冬促百选 — progressive enhancement: countdown, table toolbar, drawer, compare, favorites, search. */
(function () {
  "use strict";

  var FAV_KEY = "dongcu-baixuan-favs-v1";
  var COMPARE_KEY = "dongcu-baixuan-compare-v1";
  var toastTimer = null;
  var toastEl = document.getElementById("toast");

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2200);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function copyText(text, done, fail) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done, fail);
      });
    } else {
      fallbackCopy(text, done, fail);
    }
  }

  function fallbackCopy(text, done, fail) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      done();
    } catch (err) {
      if (fail) fail();
    }
    document.body.removeChild(ta);
  }

  function trapFocus(container, event) {
    if (!container) return;
    var focusables = Array.prototype.slice.call(
      container.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return el.offsetParent !== null;
    });
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function imgUrl(appid) {
    return "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" + appid + "/header.jpg";
  }

  function steamUrl(appid) {
    return "https://store.steampowered.com/app/" + appid + "/";
  }

  function deckLabel(code) {
    if (code === "verified") return "已验证";
    if (code === "playable") return "可玩";
    if (code === "unsupported") return "不支持";
    return "—";
  }

  /* ---------------- Countdown & sale banner ---------------- */

  var countdown = document.getElementById("sale-countdown");
  var saleEndTs = 0;
  if (countdown) {
    var startTs = Number(countdown.dataset.startTs || 0) * 1000;
    saleEndTs = Number(countdown.dataset.endTs || 0) * 1000;
    var cells = {
      days: countdown.querySelector('[data-cd="days"]'),
      hours: countdown.querySelector('[data-cd="hours"]'),
      minutes: countdown.querySelector('[data-cd="minutes"]'),
      seconds: countdown.querySelector('[data-cd="seconds"]')
    };
    var cdLabel = countdown.querySelector("[data-cd-label]");
    var pad = function (n) {
      return n < 10 ? "0" + n : String(n);
    };
    var tick = function () {
      var now = Date.now();
      var target = saleEndTs;
      var label = "距离冬促结束";
      if (now < startTs) {
        target = startTs;
        label = "距离冬促开始";
      }
      var diff = Math.max(0, target - now);
      if (now >= saleEndTs) {
        diff = 0;
        label = "冬促已结束";
      }
      var totalSeconds = Math.floor(diff / 1000);
      var days = Math.floor(totalSeconds / 86400);
      var hours = Math.floor((totalSeconds % 86400) / 3600);
      var minutes = Math.floor((totalSeconds % 3600) / 60);
      var seconds = totalSeconds % 60;
      if (cells.days) cells.days.textContent = String(days);
      if (cells.hours) cells.hours.textContent = pad(hours);
      if (cells.minutes) cells.minutes.textContent = pad(minutes);
      if (cells.seconds) cells.seconds.textContent = pad(seconds);
      if (cdLabel) cdLabel.textContent = label;
    };
    tick();
    window.setInterval(tick, 1000);
  }

  var saleBanner = document.querySelector("[data-sale-banner]");
  if (saleBanner && saleEndTs && Date.now() >= saleEndTs) {
    saleBanner.hidden = false;
  }

  /* ---------------- Snapshot freshness ---------------- */

  Array.prototype.forEach.call(document.querySelectorAll("[data-snapshot-date]"), function (el) {
    var iso = el.getAttribute("data-generated-at");
    if (!iso) return;
    var t = Date.parse(iso);
    if (isNaN(t)) return;
    var mins = Math.max(0, Math.round((Date.now() - t) / 60000));
    var rel;
    if (mins < 2) rel = "刚刚更新";
    else if (mins < 60) rel = mins + " 分钟前更新";
    else if (mins < 1440) rel = Math.round(mins / 60) + " 小时前更新";
    else rel = Math.round(mins / 1440) + " 天前更新";
    el.textContent = "数据快照 " + el.getAttribute("data-snapshot-date") + "（" + rel + "）";
  });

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

    function restoreRankOrder() {
      var ordered = cards.slice().sort(function (a, b) {
        return origIndex.get(a) - origIndex.get(b);
      });
      ordered.forEach(function (card) {
        tierList.appendChild(card);
      });
      placeGroups();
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
    window.__applyTierFilters = applyFilters;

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
          var name = card.dataset.name;
          lines.push(
            "- " + name + "（" + (priceEl ? priceEl.textContent.trim() : "¥" + (Number(card.dataset.price) / 100)) +
            "，-" + card.dataset.discount + "%）" + window.location.origin + "/tier/" + card.dataset.tier + "/#app-" + card.dataset.appid
          );
        });
        if (!lines.length) {
          toast("当前没有可导出的收藏");
          return;
        }
        copyText("冬促百选 · 我的收藏（" + lines.length + " 款）\n" + lines.join("\n"), function () {
          toast("已复制 " + lines.length + " 款收藏清单");
        }, function () {
          toast("复制失败，请检查浏览器剪贴板权限");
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
        toast("当前筛选下没有可抽取的游戏");
        return;
      }
      var card = visibleCards[Math.floor(Math.random() * visibleCards.length)];
      cards.forEach(function (c) {
        c.classList.remove("is-picked");
      });
      card.classList.add("is-picked");
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      toast("抽到 #" + card.dataset.rank + "：" + card.dataset.name);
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
        toast("已取消收藏");
      } else {
        favSet[id] = true;
        toast("已收藏（共 " + favCount() + " 款），可在「收藏」中查看");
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
      var url = window.location.origin + path;
      copyText(url, function () {
        toast("榜位链接已复制");
      }, function () {
        toast("复制失败，请手动复制地址栏链接");
      });
    }
  });

  /* ---------------- Detail drawer ---------------- */

  var drawer = document.getElementById("detail-drawer");
  var drawerBody = document.getElementById("drawer-body");
  var descCache = null;
  var descLoading = false;
  var drawerFocusReturn = null;

  function loadDescriptions(callback) {
    if (descCache) {
      callback(descCache);
      return;
    }
    if (descLoading) return;
    descLoading = true;
    fetch("/api/v1/descriptions.json")
      .then(function (res) { return res.json(); })
      .then(function (data) {
        descCache = data && typeof data === "object" ? data : {};
        descLoading = false;
        callback(descCache);
      })
      .catch(function () {
        descLoading = false;
        callback({});
      });
  }

  function openDetail(appid) {
    if (!drawer || !drawerBody) return;
    var row = document.getElementById("app-" + appid);
    if (!row) return;
    var d = row.dataset;
    var zh = d.zh === "1";
    var deck = deckLabel(d.deck);
    var cats = (d.cats || "").split("|").filter(Boolean);
    var reviewLabel = row.querySelector(".review-line span:nth-child(2)");
    var reviewText = (reviewLabel ? reviewLabel.textContent : "") + " " + d.review + "%";
    var countText = row.querySelector(".review-count");
    drawerBody.innerHTML =
      '<img class="drawer__hero" src="' + escapeHtml(imgUrl(d.appid)) + '" alt="" width="460" height="215" onerror="this.style.display=\'none\'">' +
      '<h2 class="drawer__title" id="drawer-title">' + escapeHtml(d.name) + "</h2>" +
      '<p class="drawer__sub">' + escapeHtml(d.dev || "未知开发商") + " · " + escapeHtml(d.release) +
        (cats.length ? " · " + escapeHtml(cats.join(" / ")) : "") + "</p>" +
      '<div class="drawer__price">' +
        '<span class="drawer__price-now">' + escapeHtml(row.querySelector(".price-now").textContent.trim()) + "</span>" +
        '<span class="drawer__price-was">' + escapeHtml(d.orig || "") + "</span>" +
        '<span class="drawer__off">-' + escapeHtml(d.discount) + "%</span>" +
      "</div>" +
      '<dl class="drawer__facts">' +
        '<div class="drawer__fact"><dt>玩家评价</dt><dd>' + escapeHtml(reviewText) + "</dd></div>" +
        '<div class="drawer__fact"><dt>评测数量</dt><dd>' + escapeHtml(countText ? countText.textContent.trim() : d.reviews + " 篇") + "</dd></div>" +
        '<div class="drawer__fact"><dt>简体中文</dt><dd>' + (zh ? "支持" : "不支持") + "</dd></div>" +
        '<div class="drawer__fact"><dt>Steam Deck</dt><dd>' + escapeHtml(deck) + "</dd></div>" +
        '<div class="drawer__fact"><dt>价格档位</dt><dd>' + escapeHtml(row.querySelector(".tier-badge") ? row.querySelector(".tier-badge").textContent.trim() : d.tier) + " 档</dd></div>" +
        '<div class="drawer__fact"><dt>档内排名</dt><dd>#' + escapeHtml(d.rank) + "</dd></div>" +
      "</dl>" +
      '<h3 class="drawer__section-title">官方简介</h3>' +
      '<p class="drawer__desc" data-drawer-desc>正在加载简介…</p>' +
      '<div class="drawer__actions">' +
        '<a class="btn btn--primary" href="' + escapeHtml(steamUrl(d.appid)) + '" target="_blank" rel="noopener nofollow">前往 Steam 商店 ↗</a>' +
        '<button class="btn fav-btn" type="button" data-fav="' + escapeHtml(d.appid) + '" aria-pressed="false">收藏</button>' +
        '<button class="btn compare-btn" type="button" data-compare="' + escapeHtml(d.appid) + '" aria-pressed="false">加入对比</button>' +
        '<button class="btn copy-btn" type="button" data-copy="/tier/' + escapeHtml(d.tier) + '/#app-' + escapeHtml(d.appid) + '">复制榜位链接</button>' +
      "</div>";
    drawer.hidden = false;
    document.body.style.overflow = "hidden";
    drawerFocusReturn = document.activeElement;
    syncFavUi();
    syncCompareUi();
    var closeBtn = drawer.querySelector(".drawer__close");
    if (closeBtn) closeBtn.focus();
    loadDescriptions(function (map) {
      var el = drawer.querySelector("[data-drawer-desc]");
      if (!el || drawer.hidden) return;
      var entry = map[String(appid)];
      var text = entry && entry.d ? entry.d : "";
      if (!text) {
        el.textContent = "这款游戏没有提供官方简介，可前往 Steam 商店查看详细介绍。";
        return;
      }
      el.textContent = text;
      if (entry && entry.b) {
        var sub = drawer.querySelector(".drawer__sub");
        if (sub && entry.b && sub.textContent.indexOf("发行") === -1) {
          sub.textContent += " · 发行：" + entry.b;
        }
      }
    });
    var params = new URLSearchParams(window.location.search);
    params.set("game", String(appid));
    window.history.replaceState(null, "", window.location.pathname + "?" + params.toString() + window.location.hash);
  }

  function closeDetail() {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    document.body.style.overflow = "";
    var params = new URLSearchParams(window.location.search);
    params.delete("game");
    var qs = params.toString();
    window.history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : "") + window.location.hash);
    if (drawerFocusReturn && drawerFocusReturn.focus) {
      drawerFocusReturn.focus();
    }
    drawerFocusReturn = null;
  }

  document.addEventListener("click", function (event) {
    if (!drawer || drawer.hidden) return;
    if (event.target.closest && event.target.closest("[data-drawer-close]")) {
      closeDetail();
    }
  });

  document.addEventListener("click", function (event) {
    var detailBtn = event.target.closest ? event.target.closest("[data-detail]") : null;
    if (detailBtn) {
      event.preventDefault();
      openDetail(String(detailBtn.dataset.detail));
      return;
    }
    var link = event.target.closest ? event.target.closest("a[data-detail-link]") : null;
    if (link) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openDetail(String(link.dataset.detailLink));
      return;
    }
    var row = event.target.closest ? event.target.closest("tr.game-row") : null;
    if (row && !event.target.closest("a, button")) {
      openDetail(String(row.dataset.appid));
    }
  });

  /* ---------------- Compare tray & modal ---------------- */

  var compareTray = document.getElementById("compare-tray");
  var compareItems = document.getElementById("compare-items");
  var compareCountEl = document.querySelector("[data-compare-count]");
  var compareOpenBtn = document.querySelector("[data-compare-open]");
  var compareClearBtn = document.querySelector("[data-compare-clear]");
  var compareModal = document.getElementById("compare-modal");
  var compareBody = document.getElementById("compare-body");
  var compareFocusReturn = null;

  function loadCompare() {
    try {
      var raw = window.sessionStorage.getItem(COMPARE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.map(String) : [];
    } catch (err) {
      return [];
    }
  }

  var compareIds = loadCompare().filter(function (id) {
    return !!document.getElementById("app-" + id);
  });

  function saveCompare() {
    try {
      window.sessionStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds));
    } catch (err) {
      /* sessionStorage unavailable; compare stays in memory. */
    }
  }

  function syncCompareUi() {
    var buttons = document.querySelectorAll(".compare-btn[data-compare]");
    Array.prototype.forEach.call(buttons, function (btn) {
      var active = compareIds.indexOf(String(btn.dataset.compare)) !== -1;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      if (btn.classList.contains("icon-btn")) {
        btn.title = active ? "移出对比" : "加入对比";
      } else {
        btn.textContent = active ? "已加入对比" : "加入对比";
      }
    });
  }

  function renderCompareTray() {
    if (!compareTray) return;
    compareTray.hidden = compareIds.length === 0;
    document.body.classList.toggle("has-compare-tray", compareIds.length > 0);
    if (compareCountEl) compareCountEl.textContent = String(compareIds.length);
    if (compareOpenBtn) compareOpenBtn.disabled = compareIds.length < 2;
    if (compareItems) {
      compareItems.innerHTML = compareIds.map(function (id) {
        var row = document.getElementById("app-" + id);
        var name = row ? row.dataset.name : id;
        return '<span class="compare-chip"><span>' + escapeHtml(name) + '</span><button type="button" data-compare-remove="' + escapeHtml(id) + '" aria-label="移除 ' + escapeHtml(name) + '">×</button></span>';
      }).join("");
    }
  }

  function toggleCompare(id) {
    var idx = compareIds.indexOf(id);
    if (idx !== -1) {
      compareIds.splice(idx, 1);
    } else {
      if (compareIds.length >= 4) {
        toast("最多同时对比 4 款游戏");
        return;
      }
      compareIds.push(id);
      toast("已加入对比（" + compareIds.length + "/4）");
    }
    saveCompare();
    syncCompareUi();
    renderCompareTray();
  }

  document.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-compare]") : null;
    if (btn) {
      event.preventDefault();
      toggleCompare(String(btn.dataset.compare));
      return;
    }
    var removeBtn = event.target.closest ? event.target.closest("[data-compare-remove]") : null;
    if (removeBtn) {
      event.preventDefault();
      toggleCompare(String(removeBtn.dataset.compareRemove));
    }
  });

  function openCompare() {
    if (!compareModal || !compareBody) return;
    var rows = compareIds.map(function (id) {
      return document.getElementById("app-" + id);
    }).filter(Boolean);
    if (rows.length < 2) {
      toast("至少选择 2 款游戏才能对比");
      return;
    }
    var minPrice = Math.min.apply(null, rows.map(function (r) { return Number(r.dataset.price); }));
    var maxDiscount = Math.max.apply(null, rows.map(function (r) { return Number(r.dataset.discount); }));
    var maxReview = Math.max.apply(null, rows.map(function (r) { return Number(r.dataset.review); }));
    function cell(value, best, cls) {
      return '<td class="' + (cls || "") + (best ? " c-best" : "") + '">' + value + "</td>";
    }
    var head = rows.map(function (r) {
      return '<th scope="col"><img src="' + escapeHtml(imgUrl(r.dataset.appid)) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"><a class="c-name" href="' + escapeHtml(steamUrl(r.dataset.appid)) + '" target="_blank" rel="noopener nofollow">' + escapeHtml(r.dataset.name) + "</a></th>";
    }).join("");
    var html = '<table class="compare-table"><thead><tr><th scope="col">对比项</th>' + head + "</tr></thead><tbody>";
    html += "<tr><th scope=\"row\">档位</th>" + rows.map(function (r) {
      var badge = r.querySelector(".tier-badge");
      return cell(escapeHtml(badge ? badge.textContent.trim() : r.dataset.tier) + " 档");
    }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">折后价</th>" + rows.map(function (r) {
      return cell(escapeHtml(r.querySelector(".price-now").textContent.trim()), Number(r.dataset.price) === minPrice);
    }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">原价</th>" + rows.map(function (r) { return cell(escapeHtml(r.dataset.orig || "—")); }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">折扣</th>" + rows.map(function (r) {
      return cell("-" + escapeHtml(r.dataset.discount) + "%", Number(r.dataset.discount) === maxDiscount);
    }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">好评率</th>" + rows.map(function (r) {
      return cell(escapeHtml(r.dataset.review) + "%", Number(r.dataset.review) === maxReview);
    }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">评测数</th>" + rows.map(function (r) {
      var c = r.querySelector(".review-count");
      return cell(escapeHtml(c ? c.textContent.trim() : r.dataset.reviews));
    }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">简体中文</th>" + rows.map(function (r) { return cell(r.dataset.zh === "1" ? "支持" : "不支持"); }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">Steam Deck</th>" + rows.map(function (r) { return cell(escapeHtml(deckLabel(r.dataset.deck))); }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">发售日</th>" + rows.map(function (r) { return cell(escapeHtml(r.dataset.release)); }).join("") + "</tr>";
    html += "<tr><th scope=\"row\">开发商</th>" + rows.map(function (r) { return cell(escapeHtml(r.dataset.dev || "—")); }).join("") + "</tr>";
    html += "</tbody></table>";
    compareBody.innerHTML = html;
    compareModal.hidden = false;
    document.body.style.overflow = "hidden";
    compareFocusReturn = document.activeElement;
    var closeBtn = compareModal.querySelector(".icon-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeCompare() {
    if (!compareModal || compareModal.hidden) return;
    compareModal.hidden = true;
    document.body.style.overflow = "";
    if (compareFocusReturn && compareFocusReturn.focus) compareFocusReturn.focus();
    compareFocusReturn = null;
  }

  if (compareOpenBtn) {
    compareOpenBtn.addEventListener("click", openCompare);
  }
  if (compareClearBtn) {
    compareClearBtn.addEventListener("click", function () {
      compareIds = [];
      saveCompare();
      syncCompareUi();
      renderCompareTray();
    });
  }
  if (compareModal) {
    compareModal.addEventListener("click", function (event) {
      if (event.target.closest && event.target.closest("[data-compare-close]")) {
        closeCompare();
      }
    });
  }
  renderCompareTray();

  /* ---------------- Global search ---------------- */

  var modal = document.getElementById("search-modal");
  var searchInputGlobal = document.getElementById("global-search-input");
  var searchResults = document.getElementById("search-results");
  var searchIndex = null;
  var searchLoading = false;
  var searchActive = -1;
  var searchFocusReturn = null;

  function loadSearchIndex() {
    if (searchIndex || searchLoading) return;
    searchLoading = true;
    fetch("/api/v1/search-index.json")
      .then(function (res) { return res.json(); })
      .then(function (data) {
        searchIndex = Array.isArray(data) ? data : [];
        searchLoading = false;
        if (modal && !modal.hidden) renderSearch(searchInputGlobal ? searchInputGlobal.value : "");
      })
      .catch(function () {
        searchLoading = false;
        if (searchResults) {
          searchResults.innerHTML = '<div class="search-results__empty">索引加载失败，请稍后重试。</div>';
        }
      });
  }

  function openSearch() {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    searchFocusReturn = document.activeElement;
    if (!searchIndex && !searchLoading) {
      searchResults.innerHTML = '<div class="search-results__empty">正在加载 1,100 款游戏索引…</div>';
      loadSearchIndex();
    }
    window.setTimeout(function () {
      if (searchInputGlobal) searchInputGlobal.focus();
    }, 30);
    renderSearch(searchInputGlobal ? searchInputGlobal.value : "");
  }

  function closeSearch() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (searchFocusReturn && searchFocusReturn.focus) searchFocusReturn.focus();
    searchFocusReturn = null;
  }

  function setSearchActive(idx) {
    if (!searchResults) return;
    var hits = searchResults.querySelectorAll(".search-result");
    if (!hits.length) {
      searchActive = -1;
      return;
    }
    if (idx < 0) idx = hits.length - 1;
    if (idx >= hits.length) idx = 0;
    searchActive = idx;
    Array.prototype.forEach.call(hits, function (hit, i) {
      hit.classList.toggle("is-active", i === idx);
    });
    var active = hits[idx];
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
  }

  function renderSearch(query) {
    if (!searchResults) return;
    searchActive = -1;
    if (!searchIndex) return;
    var q = String(query || "").trim().toLowerCase();
    if (!q) {
      searchResults.innerHTML = '<div class="search-results__empty">输入游戏名、开发商或分类关键词开始搜索，例如：双人成行、Hades、Valve、合作。</div>';
      return;
    }
    var terms = q.split(/\s+/).filter(Boolean);
    var hits = searchIndex.filter(function (item) {
      var haystack = (item.n + " " + (item.e || "") + " " + item.g + " " + item.l + " " + item.a).toLowerCase();
      return terms.every(function (term) {
        return haystack.indexOf(term) !== -1;
      });
    });
    hits.sort(function (a, b) {
      var an = String(a.n || "").toLowerCase();
      var bn = String(b.n || "").toLowerCase();
      var aStarts = an.indexOf(q) === 0 ? 1 : 0;
      var bStarts = bn.indexOf(q) === 0 ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;
      return Number(b.c || 0) - Number(a.c || 0);
    });
    hits = hits.slice(0, 14);
    if (!hits.length) {
      searchResults.innerHTML = '<div class="search-results__empty">没有找到匹配「' + escapeHtml(query) + '」的游戏，换个关键词试试。</div>';
      return;
    }
    searchResults.innerHTML = hits.map(function (item, i) {
      return (
        '<a class="search-result" href="/tier/' + encodeURIComponent(item.s) + '/#app-' + item.a + '" data-search-hit="' + i + '">' +
          '<img src="' + escapeHtml(item.i) + '" alt="" width="112" height="52" loading="lazy">' +
          '<span class="search-result__info">' +
            '<span class="search-result__name">' + escapeHtml(item.n) + '</span>' +
            '<span class="search-result__meta"><span>' + escapeHtml(item.l) + '档</span><span>' + (item.r || 0) + '% 好评</span><span>' + (item.d || 0) + '% OFF</span>' + (item.z ? '<span>简中</span>' : '') + '</span>' +
          '</span>' +
          '<span class="search-result__price">' + escapeHtml(item.pt) + '<small>去榜单看看 →</small></span>' +
        '</a>'
      );
    }).join("");
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-search-open]"), function (btn) {
    btn.addEventListener("click", openSearch);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-search-close]"), function (btn) {
    btn.addEventListener("click", closeSearch);
  });
  if (searchInputGlobal) {
    searchInputGlobal.addEventListener("input", function () {
      renderSearch(searchInputGlobal.value);
    });
    searchInputGlobal.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSearchActive(searchActive + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSearchActive(searchActive - 1);
      } else if (event.key === "Enter") {
        var hits = searchResults ? searchResults.querySelectorAll(".search-result") : [];
        var target = hits[searchActive >= 0 ? searchActive : 0];
        if (target) {
          event.preventDefault();
          window.location.href = target.getAttribute("href");
        }
      }
    });
  }
  if (searchResults) {
    searchResults.addEventListener("mouseover", function (event) {
      var hit = event.target.closest ? event.target.closest(".search-result") : null;
      if (hit && hit.dataset.searchHit !== undefined) {
        setSearchActive(Number(hit.dataset.searchHit));
      }
    });
  }
  if (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target && event.target.closest && event.target.closest("[data-search-hit]")) {
        closeSearch();
      }
    });
  }

  /* Prefetch the search index when the browser is idle */
  function prefetchSearch() {
    loadSearchIndex();
  }
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(prefetchSearch, { timeout: 4000 });
  } else {
    window.setTimeout(prefetchSearch, 2500);
  }

  /* ---------------- Keyboard shortcuts ---------------- */

  document.addEventListener("keydown", function (event) {
    var tag = (event.target && event.target.tagName) || "";
    var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (event.target && event.target.isContentEditable);

    if (event.key === "Escape") {
      if (compareModal && !compareModal.hidden) {
        closeCompare();
        return;
      }
      if (drawer && !drawer.hidden) {
        closeDetail();
        return;
      }
      if (modal && !modal.hidden) {
        closeSearch();
        return;
      }
    }
    if (event.key === "Tab") {
      if (compareModal && !compareModal.hidden) {
        trapFocus(compareModal.querySelector(".compare-modal__panel"), event);
        return;
      }
      if (drawer && !drawer.hidden) {
        trapFocus(drawer.querySelector(".drawer__panel"), event);
        return;
      }
      if (modal && !modal.hidden) {
        trapFocus(modal.querySelector(".search-modal__panel"), event);
        return;
      }
    }
    if ((event.key === "/" && !typing) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
      event.preventDefault();
      if (modal && !modal.hidden) {
        if (searchInputGlobal) searchInputGlobal.focus();
      } else {
        openSearch();
      }
    }
  });

  /* ---------------- Back to top ---------------- */

  var toTopBtn = document.querySelector("[data-to-top]");
  if (toTopBtn) {
    var updateToTop = function () {
      toTopBtn.hidden = window.scrollY < 900;
    };
    window.addEventListener("scroll", updateToTop, { passive: true });
    toTopBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    updateToTop();
  }

  /* ---------------- Image fallback ---------------- */

  document.addEventListener("error", function (event) {
    var t = event.target;
    if (t && t.classList && t.classList.contains("game-cell__thumb")) {
      var wrap = t.closest(".game-thumb");
      if (wrap) wrap.classList.add("is-failed");
    }
  }, true);

  /* ---------------- Hash highlight & ?game= deep link ---------------- */

  function highlightHash() {
    var hash = window.location.hash;
    if (!hash || hash.indexOf("#app-") !== 0) return;
    var target = document.getElementById(hash.slice(1));
    if (!target) return;
    window.setTimeout(function () {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.classList.add("is-picked");
      window.setTimeout(function () {
        target.classList.remove("is-picked");
      }, 2800);
    }, 180);
  }

  syncFavUi();
  syncCompareUi();
  highlightHash();
  window.addEventListener("hashchange", highlightHash);

  (function openGameFromUrl() {
    var params = new URLSearchParams(window.location.search);
    var game = params.get("game");
    if (game && document.getElementById("app-" + game)) {
      window.setTimeout(function () {
        openDetail(String(game));
      }, 60);
    }
  })();
})();
