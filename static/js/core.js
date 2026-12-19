/* 冬促百选 — core: namespace, shared helpers, countdown, snapshot freshness, back-to-top, image fallback. */
(function () {
  "use strict";

  var DC = (window.DC = window.DC || {});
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

  function copyText(text, done, fail) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done, fail);
      });
    } else {
      fallbackCopy(text, done, fail);
    }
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

  var IMG_BASE = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";

  function imgUrl(appid) {
    return IMG_BASE + appid + "/header.jpg";
  }

  function capsuleUrl(appid) {
    return IMG_BASE + appid + "/capsule_231x87.jpg";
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

  DC.toast = toast;
  DC.escapeHtml = escapeHtml;
  DC.copyText = copyText;
  DC.trapFocus = trapFocus;
  DC.imgUrl = imgUrl;
  DC.capsuleUrl = capsuleUrl;
  DC.steamUrl = steamUrl;
  DC.deckLabel = deckLabel;

  /* ---------------- Theme toggle ---------------- */

  var THEME_KEY = "dc-theme";
  var themeBtn = document.querySelector("[data-theme-toggle]");
  var mqDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var themeColors = { light: "#ffffff", dark: "#0d1117" };

  function storedTheme() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      return v === "dark" || v === "light" ? v : "";
    } catch (e) {
      return "";
    }
  }

  function resolvedTheme() {
    var attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    return mqDark && mqDark.matches ? "dark" : "light";
  }

  function syncThemeUi() {
    var current = resolvedTheme();
    var bg = themeColors[current];
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      metas[i].removeAttribute("media");
      metas[i].setAttribute("content", bg);
    }
    if (themeBtn) {
      var label = current === "dark" ? "切换为亮色模式" : "切换为深色模式";
      themeBtn.setAttribute("aria-label", label);
      themeBtn.setAttribute("title", label);
    }
  }

  if (themeBtn) {
    syncThemeUi();
    themeBtn.addEventListener("click", function () {
      var next = resolvedTheme() === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {}
      syncThemeUi();
    });
    if (mqDark && mqDark.addEventListener) {
      mqDark.addEventListener("change", function () {
        if (!storedTheme()) syncThemeUi();
      });
    }
  }

  DC.resolvedTheme = resolvedTheme;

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

  /* ---------------- Image fallback: capsule → header → placeholder ---------------- */

  document.addEventListener("error", function (event) {
    var t = event.target;
    if (!t || !t.classList || !t.classList.contains("game-cell__thumb")) return;
    var src = t.getAttribute("src") || "";
    if (src.indexOf("/capsule_") !== -1) {
      var row = t.closest ? t.closest("tr.game-row") : null;
      if (row && row.dataset.appid) {
        t.src = imgUrl(row.dataset.appid);
        return;
      }
    }
    var wrap = t.closest ? t.closest(".game-thumb") : null;
    if (wrap) wrap.classList.add("is-failed");
  }, true);

  /* ---------------- Hash highlight ---------------- */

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

  DC.highlightHash = highlightHash;
  highlightHash();
  window.addEventListener("hashchange", highlightHash);
})();
