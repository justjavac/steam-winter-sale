/* 冬促百选 — overlays: detail drawer, compare tray/modal, global search, keyboard shortcuts. */
(function () {
  "use strict";

  var DC = window.DC || {};
  var toast = DC.toast;
  var escapeHtml = DC.escapeHtml;
  var trapFocus = DC.trapFocus;
  var imgUrl = DC.imgUrl;
  var capsuleUrl = DC.capsuleUrl;
  var steamUrl = DC.steamUrl;
  var deckLabel = DC.deckLabel;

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

  function sameDeveloperHtml(row) {
    var dev = row.dataset.dev;
    if (!dev) return "";
    var peers = [];
    var rows = document.querySelectorAll("tbody[data-tier-list] tr.game-row");
    for (var i = 0; i < rows.length && peers.length < 4; i += 1) {
      var r = rows[i];
      if (r === row || r.dataset.dev !== dev) continue;
      peers.push(
        '<button class="drawer__more-item" type="button" data-detail="' + escapeHtml(r.dataset.appid) + '">' +
          '<img src="' + escapeHtml(capsuleUrl(r.dataset.appid)) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' +
          "<span>" + escapeHtml(r.dataset.name) + "</span>" +
          "<em>" + escapeHtml(r.querySelector(".price-now") ? r.querySelector(".price-now").textContent.trim() : "") + "</em>" +
        "</button>"
      );
    }
    if (!peers.length) return "";
    return '<h3 class="drawer__section-title">同开发商的其他上榜游戏</h3><div class="drawer__more">' + peers.join("") + "</div>";
  }

  function openDetail(appid) {
    if (!drawer || !drawerBody) return;
    var row = document.getElementById("app-" + appid);
    if (!row) return;
    var d = row.dataset;
    var zh = d.zh === "1";
    var cats = (d.cats || "").split("|").filter(Boolean);
    var reviewLabel = row.querySelector(".review-line span:nth-child(2)");
    var reviewText = (reviewLabel ? reviewLabel.textContent : "") + " " + d.review + "%";
    var countText = row.querySelector(".review-count");
    var tierBadge = row.querySelector(".tier-badge");
    var priceNow = row.querySelector(".price-now");

    drawerBody.innerHTML =
      '<img class="drawer__hero" src="' + escapeHtml(imgUrl(d.appid)) + '" alt="" width="460" height="215" onerror="this.style.display=\'none\'">' +
      '<h2 class="drawer__title" id="drawer-title">' + escapeHtml(d.name) + "</h2>" +
      '<p class="drawer__sub">' + escapeHtml(d.dev || "未知开发商") + " · " + escapeHtml(d.release) + "</p>" +
      (cats.length ? '<div class="drawer__tags">' + cats.map(function (c) { return '<span class="chip">' + escapeHtml(c) + "</span>"; }).join("") + "</div>" : "") +
      '<div class="drawer__price">' +
        '<span class="drawer__price-now">' + escapeHtml(priceNow ? priceNow.textContent.trim() : "") + "</span>" +
        '<span class="drawer__price-was">' + escapeHtml(d.orig || "") + "</span>" +
        '<span class="drawer__off">-' + escapeHtml(d.discount) + "%</span>" +
      "</div>" +
      '<dl class="drawer__facts">' +
        '<div class="drawer__fact"><dt>玩家评价</dt><dd>' + escapeHtml(reviewText) + "</dd></div>" +
        '<div class="drawer__fact"><dt>评测数量</dt><dd>' + escapeHtml(countText ? countText.textContent.trim() : d.reviews + " 篇") + "</dd></div>" +
        '<div class="drawer__fact"><dt>简体中文</dt><dd>' + (zh ? "支持" : "不支持") + "</dd></div>" +
        '<div class="drawer__fact"><dt>Steam Deck</dt><dd>' + escapeHtml(deckLabel(d.deck)) + "</dd></div>" +
        '<div class="drawer__fact"><dt>价格档位</dt><dd>' + escapeHtml(tierBadge ? tierBadge.textContent.trim() : d.tier) + " 档</dd></div>" +
        '<div class="drawer__fact"><dt>档内排名</dt><dd>#' + escapeHtml(d.rank) + "</dd></div>" +
        '<div class="drawer__fact drawer__fact--wide"><dt>发行商</dt><dd data-drawer-pub>—</dd></div>' +
      "</dl>" +
      '<h3 class="drawer__section-title">官方简介</h3>' +
      '<p class="drawer__desc" data-drawer-desc>正在加载简介…</p>' +
      '<div class="drawer__actions">' +
        '<a class="btn btn--primary" href="' + escapeHtml(steamUrl(d.appid)) + '" target="_blank" rel="noopener nofollow">前往 Steam 商店 ↗</a>' +
        '<button class="btn fav-btn" type="button" data-fav="' + escapeHtml(d.appid) + '" aria-pressed="false">收藏</button>' +
        '<button class="btn compare-btn" type="button" data-compare="' + escapeHtml(d.appid) + '" aria-pressed="false">加入对比</button>' +
        '<button class="btn copy-btn" type="button" data-copy="/tier/' + escapeHtml(d.tier) + '/#app-' + escapeHtml(d.appid) + '">复制榜位链接</button>' +
      "</div>" +
      sameDeveloperHtml(row);

    drawer.hidden = false;
    document.body.style.overflow = "hidden";
    drawerFocusReturn = document.activeElement;
    if (DC.syncFavUi) DC.syncFavUi();
    if (DC.syncCompareUi) DC.syncCompareUi();
    var closeBtn = drawer.querySelector(".drawer__close");
    if (closeBtn) closeBtn.focus();

    loadDescriptions(function (map) {
      if (drawer.hidden) return;
      var el = drawer.querySelector("[data-drawer-desc]");
      var pub = drawer.querySelector("[data-drawer-pub]");
      var entry = map[String(appid)];
      if (pub) pub.textContent = entry && entry.b ? entry.b : "—";
      if (!el) return;
      var text = entry && entry.d ? entry.d : "";
      el.textContent = text || "这款游戏没有提供官方简介，可前往 Steam 商店查看详细介绍。";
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
    if (drawerFocusReturn && drawerFocusReturn.focus) drawerFocusReturn.focus();
    drawerFocusReturn = null;
  }

  document.addEventListener("click", function (event) {
    if (!drawer || drawer.hidden) return;
    if (event.target.closest && event.target.closest("[data-drawer-close]")) closeDetail();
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

  var COMPARE_KEY = "dongcu-baixuan-compare-v1";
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

  DC.syncCompareUi = syncCompareUi;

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
    function cell(value, best) {
      return '<td class="' + (best ? "c-best" : "") + '">' + value + "</td>";
    }
    var head = rows.map(function (r) {
      return '<th scope="col"><img src="' + escapeHtml(imgUrl(r.dataset.appid)) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"><a class="c-name" href="' + escapeHtml(steamUrl(r.dataset.appid)) + '" target="_blank" rel="noopener nofollow">' + escapeHtml(r.dataset.name) + "</a></th>";
    }).join("");
    var html = '<table class="compare-table"><thead><tr><th scope="col">对比项</th>' + head + "</tr></thead><tbody>";
    html += '<tr><th scope="row">档位</th>' + rows.map(function (r) {
      var badge = r.querySelector(".tier-badge");
      return cell(escapeHtml(badge ? badge.textContent.trim() : r.dataset.tier) + " 档");
    }).join("") + "</tr>";
    html += '<tr><th scope="row">折后价</th>' + rows.map(function (r) {
      return cell(escapeHtml(r.querySelector(".price-now").textContent.trim()), Number(r.dataset.price) === minPrice);
    }).join("") + "</tr>";
    html += '<tr><th scope="row">原价</th>' + rows.map(function (r) { return cell(escapeHtml(r.dataset.orig || "—")); }).join("") + "</tr>";
    html += '<tr><th scope="row">折扣</th>' + rows.map(function (r) {
      return cell("-" + escapeHtml(r.dataset.discount) + "%", Number(r.dataset.discount) === maxDiscount);
    }).join("") + "</tr>";
    html += '<tr><th scope="row">好评率</th>' + rows.map(function (r) {
      return cell(escapeHtml(r.dataset.review) + "%", Number(r.dataset.review) === maxReview);
    }).join("") + "</tr>";
    html += '<tr><th scope="row">评测数</th>' + rows.map(function (r) {
      var c = r.querySelector(".review-count");
      return cell(escapeHtml(c ? c.textContent.trim() : r.dataset.reviews));
    }).join("") + "</tr>";
    html += '<tr><th scope="row">简体中文</th>' + rows.map(function (r) { return cell(r.dataset.zh === "1" ? "支持" : "不支持"); }).join("") + "</tr>";
    html += '<tr><th scope="row">Steam Deck</th>' + rows.map(function (r) { return cell(escapeHtml(deckLabel(r.dataset.deck))); }).join("") + "</tr>";
    html += '<tr><th scope="row">发售日</th>' + rows.map(function (r) { return cell(escapeHtml(r.dataset.release)); }).join("") + "</tr>";
    html += '<tr><th scope="row">开发商</th>' + rows.map(function (r) { return cell(escapeHtml(r.dataset.dev || "—")); }).join("") + "</tr>";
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

  if (compareOpenBtn) compareOpenBtn.addEventListener("click", openCompare);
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
      if (event.target.closest && event.target.closest("[data-compare-close]")) closeCompare();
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

  function markQuery(name, q) {
    var raw = String(name || "");
    var idx = raw.toLowerCase().indexOf(q);
    if (idx === -1) return escapeHtml(raw);
    return escapeHtml(raw.slice(0, idx)) + "<mark>" + escapeHtml(raw.slice(idx, idx + q.length)) + "</mark>" + escapeHtml(raw.slice(idx + q.length));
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
          '<img src="' + escapeHtml(capsuleUrl(item.a)) + '" alt="" width="96" height="36" loading="lazy" onerror="this.src=\'' + escapeHtml(imgUrl(item.a)) + '\'">' +
          '<span class="search-result__info">' +
            '<span class="search-result__name">' + markQuery(item.n, q) + "</span>" +
            '<span class="search-result__meta"><span>' + escapeHtml(item.l) + "档</span><span>" + (item.r || 0) + "% 好评</span><span>" + (item.d || 0) + "% OFF</span>" + (item.z ? "<span>简中</span>" : "") + "</span>" +
          "</span>" +
          '<span class="search-result__price">' + escapeHtml(item.pt) + "<small>去榜单看看 →</small></span>" +
        "</a>"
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
      if (hit && hit.dataset.searchHit !== undefined) setSearchActive(Number(hit.dataset.searchHit));
    });
  }
  if (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target && event.target.closest && event.target.closest("[data-search-hit]")) closeSearch();
    });
  }

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(loadSearchIndex, { timeout: 4000 });
  } else {
    window.setTimeout(loadSearchIndex, 2500);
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

  /* ---------------- Init ---------------- */

  if (DC.syncFavUi) DC.syncFavUi();
  syncCompareUi();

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
