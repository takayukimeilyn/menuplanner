/* アプリ一覧の描画(トップ / 一覧ページ共通)。
   body の data-page 属性で描画内容を切り替える。
   data-root はサイトルートへの相対パス("./" や "../")。 */
(function () {
  var body = document.body;
  var page = body.getAttribute("data-page") || "";
  var root = body.getAttribute("data-root") || "./";
  var lang = body.getAttribute("data-lang") || "ja";

  /* ---- 共通ヘルパー ---- */

  /* 多言語フィールドの取得。app.en.<field> があれば英語版で使う */
  function loc(app, field) {
    if (lang === "en" && app.en && app.en[field] != null) return app.en[field];
    return app[field];
  }

  function appStoreUrl(app) {
    /* 英語版は国指定なし(閲覧者の国のストアに自動で飛ぶ) */
    return lang === "en"
      ? "https://apps.apple.com/app/id" + app.appStoreId
      : "https://apps.apple.com/jp/app/id" + app.appStoreId;
  }

  function appPageUrl(app) {
    return root + (lang === "en" ? "en/" : "") + "apps/" + app.slug + "/";
  }

  var ICON_COLORS = [
    "#e07a4f", "#d9945f", "#c98a3e", "#8faa6b",
    "#6fa08a", "#5f93b8", "#8e7fb8", "#c17a92"
  ];

  function iconColor(slug) {
    var h = 0;
    for (var i = 0; i < slug.length; i++) {
      h = (h * 31 + slug.charCodeAt(i)) >>> 0;
    }
    return ICON_COLORS[h % ICON_COLORS.length];
  }

  function iconInitial(name) {
    return Array.from(name.trim())[0] || "?";
  }

  /* アイコン。iconUrl があれば画像、なければイニシャルのタイル。
     iconUrl はサイトルートからの相対パス(または絶対URL)で指定する */
  function iconHtml(app, sizeClass) {
    var cls = "app-icon" + (sizeClass ? " " + sizeClass : "");
    if (app.iconUrl) {
      var src = /^https?:/.test(app.iconUrl) ? app.iconUrl : root + app.iconUrl;
      return (
        '<span class="' + cls + '">' +
        '<img src="' + escapeHtml(src) + '" alt="" loading="lazy" width="64" height="64">' +
        "</span>"
      );
    }
    return (
      '<span class="' + cls + '" style="background:' + iconColor(app.slug) + '" aria-hidden="true">' +
      escapeHtml(iconInitial(loc(app, "name"))) +
      "</span>"
    );
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function badgeHtml(app) {
    var badgeImg = lang === "en"
      ? "images/app-store-badge-en.svg"
      : "images/Download_on_the_App_Store_Badge_JP_RGB_blk_100317.svg";
    var alt = lang === "en"
      ? "Download " + loc(app, "name") + " on the App Store"
      : "App Storeで「" + app.name + "」をダウンロード";
    return (
      '<a class="store-badge" href="' + appStoreUrl(app) + '" target="_blank" rel="noopener noreferrer"' +
      ' data-track="appstore" data-app-name="' + escapeHtml(app.name) + '">' +
      '<img src="' + root + badgeImg + '"' +
      ' alt="' + escapeHtml(alt) + '" loading="lazy" width="120" height="40">' +
      "</a>"
    );
  }

  function featuredCardHtml(app) {
    return (
      '<article class="featured-card">' +
      '<div class="card-top">' +
      iconHtml(app, "") +
      "<h3><a href=\"" + appPageUrl(app) + '">' + escapeHtml(loc(app, "name")) + "</a></h3>" +
      "</div>" +
      "<p>" + escapeHtml(loc(app, "short")) + "</p>" +
      badgeHtml(app) +
      "</article>"
    );
  }

  /* headingTag: 見出し階層を保つため、トップ(h2セクション配下)は h3、
     一覧ページ(h1直下)は h2 を使う */
  function listCardHtml(app, headingTag) {
    var tag = headingTag || "h3";
    return (
      '<li class="list-card">' +
      iconHtml(app, "app-icon--sm") +
      '<div class="list-body">' +
      "<" + tag + "><a href=\"" + appPageUrl(app) + '">' + escapeHtml(loc(app, "name")) + "</a></" + tag + ">" +
      "<p>" + escapeHtml(loc(app, "short")) + "</p>" +
      "</div>" +
      '<span class="chevron" aria-hidden="true">›</span>' +
      "</li>"
    );
  }

  /* ---- SNSリンク(未設定は非表示) ---- */

  var SNS_ICONS = {
    tiktok:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 6.7a5 5 0 0 1-3.7-3.9V2.3h-3.2v13.2a2.8 2.8 0 1 1-2.8-2.8c.3 0 .6 0 .8.1V9.5a6 6 0 1 0 5.2 6V8.9a8 8 0 0 0 4.4 1.3V7c-.2 0-.5 0-.7-.1z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c2.7 0 3 0 4 .1 1 0 1.6.2 2 .4.5.2.9.4 1.2.8.4.3.6.7.8 1.2.2.4.4 1 .4 2 .1 1 .1 1.3.1 4s0 3-.1 4c0 1-.2 1.6-.4 2a3.4 3.4 0 0 1-.8 1.2c-.3.4-.7.6-1.2.8-.4.2-1 .4-2 .4-1 .1-1.3.1-4 .1s-3 0-4-.1c-1 0-1.6-.2-2-.4a3.4 3.4 0 0 1-1.2-.8 3.4 3.4 0 0 1-.8-1.2c-.2-.4-.4-1-.4-2-.1-1-.1-1.3-.1-4s0-3 .1-4c0-1 .2-1.6.4-2 .2-.5.4-.9.8-1.2.3-.4.7-.6 1.2-.8.4-.2 1-.4 2-.4 1-.1 1.3-.1 4-.1zm0 1.8c-2.6 0-2.9 0-4 .1-.9 0-1.4.2-1.7.3-.5.2-.8.4-1.1.7-.3.3-.5.6-.7 1.1-.1.3-.3.8-.3 1.7-.1 1.1-.1 1.4-.1 4s0 2.9.1 4c0 .9.2 1.4.3 1.7.2.5.4.8.7 1.1.3.3.6.5 1.1.7.3.1.8.3 1.7.3 1.1.1 1.4.1 4 .1s2.9 0 4-.1c.9 0 1.4-.2 1.7-.3.5-.2.8-.4 1.1-.7.3-.3.5-.6.7-1.1.1-.3.3-.8.3-1.7.1-1.1.1-1.4.1-4s0-2.9-.1-4c0-.9-.2-1.4-.3-1.7a2.9 2.9 0 0 0-.7-1.1 2.9 2.9 0 0 0-1.1-.7c-.3-.1-.8-.3-1.7-.3-1.1-.1-1.4-.1-4-.1zm0 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 8.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zm6.4-8.4a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z"/></svg>',
    youtube:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 7.2a3 3 0 0 0-2.1-2.2C19.5 4.5 12 4.5 12 4.5s-7.5 0-9.4.5A3 3 0 0 0 .5 7.2 31.3 31.3 0 0 0 0 12c0 1.6.2 3.2.5 4.8a3 3 0 0 0 2.1 2.2c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.2c.3-1.6.5-3.2.5-4.8s-.2-3.2-.5-4.8zM9.5 15.5v-7l6.3 3.5-6.3 3.5z"/></svg>',
    x:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.2 2.3h3.3l-7.2 8.3 8.5 11.2h-6.7l-5.2-6.8-6 6.8H1.6l7.7-8.8L1.2 2.3h6.8L12.7 8.5l5.5-6.2zm-1.2 17.5h1.8L7 4.2H5l12 15.6z"/></svg>'
  };

  var SNS_LABELS = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", x: "X" };

  function renderSnsLinks() {
    var el = document.getElementById("sns-links");
    if (!el) return;
    var sns = (window.SITE_CONFIG || {}).SNS || {};
    var html = "";
    ["tiktok", "instagram", "youtube", "x"].forEach(function (key) {
      var url = sns[key];
      if (!url) return;
      html +=
        '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer"' +
        ' aria-label="' + SNS_LABELS[key] + '" data-track="sns" data-sns-name="' + key + '">' +
        SNS_ICONS[key] +
        "</a>";
    });
    if (html) {
      el.innerHTML = html;
    } else {
      el.hidden = true;
    }
  }

  /* ---- ページ別描画 ---- */

  var STAGE_SECTIONS = [
    { id: "stage-baby", stages: ["prenatal", "baby"] },
    { id: "stage-preschool", stages: ["preschool"] },
    { id: "stage-elementary", stages: ["elementary"] },
    { id: "stage-family", stages: ["family"] }
  ];

  function renderHome(apps) {
    var featured = apps.filter(function (a) { return a.featured; });
    var featuredEl = document.getElementById("featured-apps");
    if (featuredEl) {
      featuredEl.innerHTML = featured.map(featuredCardHtml).join("");
    }

    STAGE_SECTIONS.forEach(function (section) {
      var el = document.getElementById(section.id);
      if (!el) return;
      var items = apps.filter(function (a) {
        return section.stages.indexOf(a.stage) !== -1;
      });
      el.innerHTML = items.map(function (a) { return listCardHtml(a, "h3"); }).join("");
    });

    var othersEl = document.getElementById("stage-other");
    if (othersEl) {
      var others = apps.filter(function (a) { return a.stage === "other"; });
      othersEl.innerHTML = others.map(function (a) { return listCardHtml(a, "h3"); }).join("");
    }
  }

  function renderAppsList(apps) {
    var el = document.getElementById("all-apps");
    if (el) {
      el.innerHTML = apps.map(function (a) { return listCardHtml(a, "h2"); }).join("");
    }
  }

  renderSnsLinks();

  if (page === "home" || page === "apps") {
    fetch(root + "data/apps.json")
      .then(function (res) { return res.json(); })
      .then(function (data) {
        var apps = data.apps || [];
        if (page === "home") renderHome(apps);
        if (page === "apps") renderAppsList(apps);
      })
      .catch(function (err) {
        console.error("apps.json の読み込みに失敗しました", err);
      });
  }
})();
