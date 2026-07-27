/* 言語の自動振り分け。
   - ブラウザ言語が日本語以外なら英語版へ、日本語なら日本語版へ自動転送
   - 転送先は各ページの <link rel="alternate" hreflang="..."> から取得
   - ユーザーが言語スイッチャーで選んだ言語は localStorage に記憶して最優先
   - 検索エンジン等のクローラーは転送しない(SEO対策)
   ※ 転送を最速にするため、このスクリプトは defer なしで <head> 内に置く */
(function () {
  var KEY = "preferredLang";

  /* 言語スイッチャーのクリックで選択を記憶(ページ本体の描画後も有効) */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-lang-switch]");
    if (!a) return;
    try {
      localStorage.setItem(KEY, a.getAttribute("data-lang-switch"));
    } catch (err) { /* プライベートモード等では記憶しない */ }
  });

  /* クローラー・自動化ブラウザ(Lighthouse等)は転送しない */
  if (navigator.webdriver) return;
  var ua = (navigator.userAgent || "").toLowerCase();
  if (/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse|headless/.test(ua)) {
    return;
  }

  var pageLang = (document.documentElement.lang || "ja").slice(0, 2);
  var otherLang = pageLang === "ja" ? "en" : "ja";
  var alt = document.querySelector('link[rel="alternate"][hreflang="' + otherLang + '"]');
  if (!alt) return;

  var stored = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch (err) {}

  var browser = (navigator.languages && navigator.languages[0]) || navigator.language || "";
  var want = stored || (/^ja/i.test(browser) ? "ja" : "en");

  if (want !== pageLang) {
    location.replace(alt.href);
  }
})();
