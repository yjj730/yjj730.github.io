(function () {
  "use strict";

  var data = window.BLOG_DATA || {};
  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  var toastTimer = null;
  function toast(message) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  function copyText(text, okMessage) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) { /* 忽略 */ }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(okMessage);
      }).catch(function () {
        fallback();
        toast(okMessage);
      });
    } else {
      fallback();
      toast(okMessage);
    }
  }

  /* ---------- 主题：只保存在本地 localStorage ---------- */
  var THEME_KEY = "blog-theme";
  function applyTheme(theme) {
    var next = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* 忽略 */ }
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { /* 忽略 */ }
  if (savedTheme) {
    document.documentElement.setAttribute("data-theme", savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
    document.documentElement.setAttribute("data-theme", "light");
  }
  var themeBtn = $("#themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* ---------- 渲染基础信息 ---------- */
  document.title = data.siteTitle || "人类小站";
  if ($("#brandName")) $("#brandName").textContent = data.siteTitle || "人类小站";
  if ($("#avatar")) $("#avatar").textContent = data.avatarText || (data.name || "我").slice(0, 1);
  if ($("#heroEyebrow")) $("#heroEyebrow").textContent = data.eyebrow || "";
  if ($("#heroName")) $("#heroName").textContent = data.name || "一个资深人类";
  if ($("#heroTagline")) $("#heroTagline").textContent = data.tagline || "";
  if ($("#year")) $("#year").textContent = String(new Date().getFullYear());
  if ($("#footerName")) $("#footerName").textContent = data.name || "";
  if ($("#cardName")) $("#cardName").textContent = data.name || "";
  if ($("#cardMeta")) $("#cardMeta").textContent = [data.summary, data.location].filter(Boolean).join(" · ");

  var heroTags = $("#heroTags");
  if (heroTags) {
    heroTags.innerHTML = (data.tags || []).map(function (t) {
      return '<span class="tag">' + esc(t) + "</span>";
    }).join("");
  }

  var heroStats = $("#heroStats");
  if (heroStats) {
    heroStats.innerHTML = (data.heroStats || []).map(function (s) {
      var raw = String(s.value == null ? "" : s.value);
      var isNum = /^\d+$/.test(raw);
      return (
        '<div class="hero-stat">' +
          '<div class="hero-stat-value"' + (isNum ? ' data-count="' + raw + '"' : "") + ">" + esc(isNum ? "0" : raw) + "</div>" +
          '<div class="hero-stat-label">' + esc(s.label) + "</div>" +
        "</div>"
      );
    }).join("");
  }

  function runCounters() {
    $$("[data-count]").forEach(function (el) {
      if (el.getAttribute("data-done")) return;
      el.setAttribute("data-done", "1");
      var target = Number(el.getAttribute("data-count"));
      if (!isFinite(target)) return;
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) { el.textContent = String(target); return; }
      var start = null;
      var duration = 1300;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = String(target);
      }
      requestAnimationFrame(step);
    });
  }
  setTimeout(runCounters, 350);

  var tickerTrack = $("#tickerTrack");
  if (tickerTrack) {
    var tickerItems = (data.tags || []).concat([
      "网易云音乐 · 191 首红心",
      "巅峰极速 · 车神 25 阶",
      "抖音 1229 粉丝",
      "自己做的网站 · 慢慢更新"
    ]);
    var tickerHtml = tickerItems.map(function (t) {
      return '<span class="ticker-item">' + esc(t) + "</span>";
    }).join("");
    tickerTrack.innerHTML = tickerHtml + tickerHtml;
  }

  var copyBtn = $("#copyDouyin");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var val = data.douyin && data.douyin.value ? data.douyin.value : "";
      if (!val) { toast("还没有填写抖音号"); return; }
      copyText(val, "抖音号已复制");
    });
  }

  /* ---------- 关于我 ---------- */
  if ($("#aboutIntro")) $("#aboutIntro").textContent = (data.about && data.about.intro) || "";
  if ($("#aboutStory")) $("#aboutStory").textContent = (data.about && data.about.story) || "";

  var chipsEl = $("#aboutChips");
  if (chipsEl) {
    chipsEl.innerHTML = ((data.about && data.about.chips) || []).map(function (c) {
      return '<span class="chip">' + esc(c) + "</span>";
    }).join("");
  }

  /* ---------- 生日与实时年龄 ---------- */
  function parseBirthday(value) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(value || ""));
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(d.getTime())) return null;
    return d;
  }
  function calcAge(birthday, now) {
    var b = parseBirthday(birthday);
    if (!b) return null;
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var age = today.getFullYear() - b.getFullYear();
    var beforeBirthday = today.getMonth() < b.getMonth() ||
      (today.getMonth() === b.getMonth() && today.getDate() < b.getDate());
    if (beforeBirthday) age--;
    if (age < 0) return null;
    var next = new Date(today.getFullYear(), b.getMonth(), b.getDate());
    if (next < today) next.setFullYear(today.getFullYear() + 1);
    var days = Math.round((next - today) / 86400000);
    return { age: age, daysToBirthday: days };
  }
  function ageText() {
    var info = calcAge(data.birthday, new Date());
    if (!info) return "生日格式待填写";
    if (info.daysToBirthday === 0) return info.age + " 岁 · 今天生日 🎂";
    return info.age + " 岁 · 距下次生日 " + info.daysToBirthday + " 天";
  }

  var infoList = $("#infoList");
  if (infoList) {
    var rows = (data.about && data.about.info) || [];
    infoList.innerHTML = rows.map(function (row) {
      var copyHtml = "";
      if (row.copyable) {
        copyHtml = '<button class="mini-copy" type="button" data-copy="' + esc(row.value) + '">复制</button>';
      }
      return '<div class="info-row"><dt>' + esc(row.label) + "</dt><dd>" + esc(row.value) + copyHtml + "</dd></div>";
    }).join("");
    infoList.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-copy]") : null;
      if (!btn) return;
      copyText(btn.getAttribute("data-copy"), "已复制");
    });
  }
  if ($("#statsUpdatedAt")) {
    var updated = data.about && data.about.statsUpdatedAt;
    $("#statsUpdatedAt").textContent = updated ? "抖音等数据更新于 " + updated : "";
  }

  /* ---------- 账号矩阵 ---------- */
  var accountGrid = $("#accountGrid");
  if (accountGrid) {
    accountGrid.innerHTML = (data.accounts || []).map(function (a, i) {
      return (
        '<div class="account-card" style="--brand: ' + esc(a.color || "#4c8dff") + "; --i: " + i + '">' +
          '<div class="account-top">' +
            '<span class="account-icon">' + esc(a.icon || "") + "</span>" +
            '<span class="account-platform">' + esc(a.platform) + "</span>" +
          "</div>" +
          '<div class="account-handle">' + esc(a.handle) + "</div>" +
          '<div class="account-id">' + esc(a.id) + "</div>" +
          (a.meta ? '<div class="account-meta">' + esc(a.meta) + "</div>" : "") +
        "</div>"
      );
    }).join("");
  }

  function refreshAge() {
    var el = $("#liveAge");
    if (el) el.textContent = ageText();
  }
  refreshAge();
  setInterval(refreshAge, 30000);

  /* ---------- 音乐 ---------- */
  if ($("#musicIntro")) $("#musicIntro").textContent = (data.music && data.music.intro) || "";
  var audio = new Audio();
  audio.preload = "none";
  var playingIndex = -1;

  function setPlayIcons() {
    $$(".play-btn").forEach(function (btn) {
      var idx = Number(btn.getAttribute("data-index"));
      var isPlaying = idx === playingIndex && !audio.paused;
      btn.innerHTML = isPlaying
        ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>';
    });
    $$(".music-item").forEach(function (item) {
      var idx = Number(item.getAttribute("data-index"));
      item.classList.toggle("playing", idx === playingIndex && !audio.paused);
    });
  }

  audio.addEventListener("ended", function () {
    playingIndex = -1;
    setPlayIcons();
  });
  audio.addEventListener("pause", setPlayIcons);
  audio.addEventListener("play", setPlayIcons);
  audio.addEventListener("error", function () {
    if (playingIndex !== -1) {
      playingIndex = -1;
      setPlayIcons();
    }
  });

  var musicList = $("#musicList");
  var songs = (data.music && data.music.items) || [];
  if (musicList) {
    musicList.innerHTML = songs.map(function (song, i) {
      var lead = song.src
        ? '<button class="play-btn" type="button" data-index="' + i + '" aria-label="播放 ' + esc(song.title) + '">' +
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>' +
          "</button>"
        : '<span class="music-icon" aria-hidden="true">♪</span>';
      return (
        '<div class="music-item" data-index="' + i + '" style="--i: ' + i + '">' +
          lead +
          '<div class="music-meta">' +
            '<div class="music-title">' + esc(song.title) + "</div>" +
            '<div class="music-artist">' + esc(song.artist || "未知歌手") + "</div>" +
            (song.note ? '<div class="music-note">' + esc(song.note) + "</div>" : "") +
          "</div>" +
          '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
          '<span class="music-index">' + (i + 1 < 10 ? "0" : "") + (i + 1) + "</span>" +
        "</div>"
      );
    }).join("");

    musicList.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".play-btn") : null;
      if (!btn) return;
      var idx = Number(btn.getAttribute("data-index"));
      var song = songs[idx];
      if (!song) return;

      if (playingIndex === idx && !audio.paused) {
        audio.pause();
        return;
      }
      if (!song.src) {
        toast("这首歌还没上传音频，先记住歌名吧：" + song.title);
        return;
      }
      playingIndex = idx;
      audio.src = song.src;
      audio.play().then(function () {
        setPlayIcons();
      }).catch(function () {
        playingIndex = -1;
        setPlayIcons();
        toast("音频播放失败，稍后再试试");
      });
    });
  }

  /* ---------- 成就 ---------- */
  if ($("#achievementsIntro")) $("#achievementsIntro").textContent = (data.achievements && data.achievements.intro) || "";
  var timeline = $("#timeline");
  if (timeline) {
    timeline.innerHTML = ((data.achievements && data.achievements.items) || []).map(function (item, i) {
      return (
        '<div class="achievement" style="--i: ' + i + '">' +
          '<div class="achievement-year">' + esc(item.year) + "</div>" +
          '<h3 class="achievement-title">' + esc(item.title) + "</h3>" +
          '<p class="achievement-desc">' + esc(item.desc) + "</p>" +
        "</div>"
      );
    }).join("");
  }

  /* ---------- 文章 ---------- */
  var posts = data.posts || [];
  var postGrid = $("#postGrid");
  if (postGrid) {
    postGrid.innerHTML = posts.map(function (post, i) {
      return (
        '<button class="post-card" type="button" data-post="' + i + '" style="--i: ' + i + '">' +
          '<div class="post-date">' + esc(post.date) + "</div>" +
          '<h3 class="post-title">' + esc(post.title) + "</h3>" +
          '<p class="post-excerpt">' + esc(post.excerpt) + "</p>" +
          '<span class="post-more">阅读全文 →</span>' +
        "</button>"
      );
    }).join("");
  }

  var modal = $("#postModal");
  var lastFocus = null;
  function openPost(index) {
    var post = posts[index];
    if (!post || !modal) return;
    $("#modalDate").textContent = post.date || "";
    $("#modalTitle").textContent = post.title || "";
    var body = Array.isArray(post.content) ? post.content : [post.content || ""];
    $("#modalBody").innerHTML = body.map(function (p) {
      return "<p>" + esc(p) + "</p>";
    }).join("");
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    var closeBtn = modal.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }
  function closePost() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (postGrid) {
    postGrid.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-post]") : null;
      if (!btn) return;
      openPost(Number(btn.getAttribute("data-post")));
    });
  }
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("[data-close]")) closePost();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePost();
    });
  }

  /* ---------- 自留地：仅本地 localStorage ---------- */
  var CUSTOM_KEY = "blog-custom-info";
  var customForm = $("#customForm");
  var customList = $("#customList");
  var customLabel = $("#customLabel");
  var customValue = $("#customValue");

  function loadCustom() {
    try {
      var raw = localStorage.getItem(CUSTOM_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }
  function saveCustom(items) {
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(items)); } catch (e) { /* 忽略 */ }
  }
  function renderCustom() {
    if (!customList) return;
    var items = loadCustom();
    if (!items.length) {
      customList.innerHTML = '<div class="custom-empty">本子还是空的，先写一条吧。</div>';
      return;
    }
    customList.innerHTML = items.map(function (item, i) {
      return (
        '<div class="custom-item">' +
          '<span class="custom-label">' + esc(item.label) + "</span>" +
          '<span class="custom-value">' + esc(item.value) + "</span>" +
          '<button class="custom-del" type="button" data-del="' + i + '" aria-label="删除">×</button>' +
        "</div>"
      );
    }).join("");
  }
  if (customForm) {
    customForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var label = (customLabel.value || "").trim();
      var value = (customValue.value || "").trim();
      if (!label || !value) { toast("请把名称和内容都填上"); return; }
      var items = loadCustom();
      items.push({ label: label, value: value });
      saveCustom(items);
      customLabel.value = "";
      customValue.value = "";
      renderCustom();
      toast("已记在当前浏览器里");
      customLabel.focus();
    });
    customList.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-del]") : null;
      if (!btn) return;
      var idx = Number(btn.getAttribute("data-del"));
      var items = loadCustom();
      if (idx >= 0 && idx < items.length) {
        items.splice(idx, 1);
        saveCustom(items);
        renderCustom();
        toast("已删除");
      }
    });
    renderCustom();
  }

  /* ---------- 交互效果：光斑 / 涟漪 / 进度条 ---------- */
  var heroCard = $(".hero-card");
  if (heroCard) {
    heroCard.addEventListener("pointermove", function (e) {
      var rect = heroCard.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      heroCard.style.setProperty("--mx", ((e.clientX - rect.left) / rect.width) * 100 + "%");
      heroCard.style.setProperty("--my", ((e.clientY - rect.top) / rect.height) * 100 + "%");
    });
  }

  document.addEventListener("pointerdown", function (e) {
    var target = e.target.closest
      ? e.target.closest(".btn, .post-card, .account-card, .music-item, .icon-btn, .to-top, .mini-copy")
      : null;
    if (!target) return;
    var rect = target.getBoundingClientRect();
    var size = Math.max(rect.width, rect.height) * 1.6;
    if (!size) return;
    var ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.width = size + "px";
    ripple.style.height = size + "px";
    ripple.style.left = e.clientX - rect.left - size / 2 + "px";
    ripple.style.top = e.clientY - rect.top - size / 2 + "px";
    target.appendChild(ripple);
    setTimeout(function () { ripple.remove(); }, 650);
  });

  var progressEl = $("#scrollProgress");
  var toTopEl = $("#toTop");
  var scrollTicking = false;
  function updateScrollUI() {
    scrollTicking = false;
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressEl) {
      var ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      progressEl.style.transform = "scaleX(" + ratio + ")";
    }
    if (toTopEl) toTopEl.classList.toggle("show", y > 520);
  }
  var navLinks = $$(".nav-links a");
  var spySections = navLinks.map(function (a) {
    var id = (a.getAttribute("href") || "").replace(/^#/, "");
    return id ? document.getElementById(id) : null;
  }).filter(Boolean);
  function updateActiveNav() {
    if (!navLinks.length) return;
    var probe = window.scrollY + 150;
    var current = null;
    spySections.forEach(function (sec) {
      if (sec.offsetTop <= probe) current = sec;
    });
    navLinks.forEach(function (a) {
      a.classList.toggle("active", !!current && a.getAttribute("href") === "#" + current.id);
    });
  }
  window.addEventListener("scroll", function () {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () {
      updateScrollUI();
      updateActiveNav();
    });
  }, { passive: true });
  updateScrollUI();
  updateActiveNav();
  if (toTopEl) {
    toTopEl.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- 滚动显现 ---------- */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }
})();
