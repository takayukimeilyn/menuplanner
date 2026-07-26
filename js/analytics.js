/* GA4の読み込みとイベント計測。
   config.js の GA4_ID が未設定の場合はスクリプト自体を読み込まない。 */
(function () {
  var cfg = window.SITE_CONFIG || {};
  var gaId = cfg.GA4_ID || "";

  if (gaId && /^G-[A-Z0-9]+$/i.test(gaId)) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + gaId;
    document.head.appendChild(s);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", gaId);
  }

  function sendEvent(name, params) {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, params);
    }
  }

  /* data-track付きリンクのクリックを select_content で計測。
     data-track="appstore" … App Storeバッジ (data-app-name 必須)
     data-track="sns"      … SNSリンク (data-sns-name 必須) */
  document.addEventListener("click", function (e) {
    var link = e.target.closest("a[data-track]");
    if (!link) return;

    var kind = link.getAttribute("data-track");
    if (kind === "appstore") {
      sendEvent("select_content", {
        content_type: "appstore_badge",
        app_name: link.getAttribute("data-app-name") || "",
        page_location: location.href
      });
    } else if (kind === "sns") {
      sendEvent("select_content", {
        content_type: "sns_link",
        sns_name: link.getAttribute("data-sns-name") || "",
        page_location: location.href
      });
    }
  });

  window.sendSiteEvent = sendEvent;
})();
