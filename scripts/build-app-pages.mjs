#!/usr/bin/env node
/*
 * data/apps.json から各アプリの個別ページを日英2言語分生成する。
 *   日本語: /apps/<slug>/index.html
 *   英語:   /en/apps/<slug>/index.html
 * 依存パッケージなし。実行: node scripts/build-app-pages.mjs
 *
 * アプリを追加したら apps.json に1件追記(en フィールド含む)して再実行するだけ。
 * 独自ドメイン接続後は SITE_BASE を新ドメインに書き換えて再実行すること。
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE_BASE = "https://takayukimeilyn.github.io/menuplanner/";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { apps } = JSON.parse(readFileSync(join(root, "data", "apps.json"), "utf8"));

const ICON_COLORS = [
  "#e07a4f", "#d9945f", "#c98a3e", "#8faa6b",
  "#6fa08a", "#5f93b8", "#8e7fb8", "#c17a92"
];

/* js/site.js の iconColor と同じハッシュ(表示を一致させる) */
function iconColor(slug) {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return ICON_COLORS[h % ICON_COLORS.length];
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* 言語ごとのUI文言・パーツ */
const LOCALES = {
  ja: {
    htmlLang: "ja",
    siteName: "家族アプリ工房",
    dir: (slug) => `apps/${slug}/`,
    toRoot: "../../",
    navApps: "アプリ一覧",
    navContact: "お問い合わせ",
    breadcrumbHome: "ホーム",
    breadcrumbApps: "アプリ一覧",
    featuresTitle: "主な機能",
    targetTitle: "こんな方に",
    footerHome: "ホーム",
    footerPrivacy: "プライバシーポリシー",
    switcherLabel: "English",
    switcherLang: "en",
    ogImage: "images/ogp.png",
    badgeImg: "images/Download_on_the_App_Store_Badge_JP_RGB_blk_100317.svg",
    badgeAlt: (name) => `App Storeで「${name}」をダウンロード`,
    storeUrl: (id) => `https://apps.apple.com/jp/app/id${id}`,
    privacyPath: "privacy/",
    contactPath: "contact/"
  },
  en: {
    htmlLang: "en",
    siteName: "Family App Studio",
    dir: (slug) => `en/apps/${slug}/`,
    toRoot: "../../../",
    navApps: "Apps",
    navContact: "Contact",
    breadcrumbHome: "Home",
    breadcrumbApps: "Apps",
    featuresTitle: "Key Features",
    targetTitle: "Who It's For",
    footerHome: "Home",
    footerPrivacy: "Privacy Policy",
    switcherLabel: "日本語",
    switcherLang: "ja",
    ogImage: "images/ogp-en.png",
    badgeImg: "images/app-store-badge-en.svg",
    badgeAlt: (name) => `Download ${name} on the App Store`,
    storeUrl: (id) => `https://apps.apple.com/app/id${id}`,
    privacyPath: "en/privacy/",
    contactPath: "en/contact/"
  }
};

/* 多言語フィールド取得 */
function loc(app, lang, field) {
  if (lang === "en" && app.en && app.en[field] != null) return app.en[field];
  return app[field];
}

function iconHtml(app, lang, toRoot) {
  if (app.iconUrl) {
    const src = /^https?:/.test(app.iconUrl) ? app.iconUrl : `${toRoot}${app.iconUrl}`;
    return `<span class="app-icon app-icon--lg"><img src="${esc(src)}" alt="" loading="lazy" width="92" height="92"></span>`;
  }
  const initial = Array.from(loc(app, lang, "name").trim())[0] ?? "?";
  return `<span class="app-icon app-icon--lg" style="background:${iconColor(app.slug)}" aria-hidden="true">${esc(initial)}</span>`;
}

function jsonLd(app, lang, pageUrl, storeUrl) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: loc(app, lang, "name"),
    description: loc(app, lang, "seoDescription"),
    operatingSystem: "iOS",
    applicationCategory: "MobileApplication",
    inLanguage: lang,
    url: pageUrl,
    installUrl: storeUrl,
    offers: { "@type": "Offer", price: "0", priceCurrency: lang === "ja" ? "JPY" : "USD" }
  });
}

function pageHtml(app, lang) {
  const L = LOCALES[lang];
  const other = LOCALES[lang === "ja" ? "en" : "ja"];
  const pageUrl = `${SITE_BASE}${L.dir(app.slug)}`;
  const jaUrl = `${SITE_BASE}${LOCALES.ja.dir(app.slug)}`;
  const enUrl = `${SITE_BASE}${LOCALES.en.dir(app.slug)}`;
  const otherUrlRel = `${L.toRoot}${other.dir(app.slug)}`;
  const storeUrl = L.storeUrl(app.appStoreId);
  const name = loc(app, lang, "name");
  const title = `${name} | ${L.siteName}`;

  const features = loc(app, lang, "features")
    .map((f) => `        <li>${esc(f)}</li>`)
    .join("\n");
  const targets = loc(app, lang, "targetUsers")
    .map((t) => `        <li>${esc(t)}</li>`)
    .join("\n");

  const badge = `<a class="store-badge" href="${storeUrl}" target="_blank" rel="noopener noreferrer" data-track="appstore" data-app-name="${esc(app.name)}"><img src="${L.toRoot}${L.badgeImg}" alt="${esc(L.badgeAlt(name))}" loading="lazy" width="120" height="40"></a>`;

  return `<!DOCTYPE html>
<html lang="${L.htmlLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(loc(app, lang, "seoDescription"))}">
  <link rel="canonical" href="${pageUrl}">
  <link rel="alternate" hreflang="ja" href="${jaUrl}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="x-default" href="${enUrl}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(loc(app, lang, "short"))}">
  <meta property="og:image" content="${SITE_BASE}${L.ogImage}">
  <meta property="og:url" content="${pageUrl}">
  <link rel="icon" href="${L.toRoot}images/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${L.toRoot}css/style.css">
  <script src="${L.toRoot}js/lang.js"></script>
  <script src="${L.toRoot}js/config.js" defer></script>
  <script src="${L.toRoot}js/analytics.js" defer></script>
  <script src="${L.toRoot}js/site.js" defer></script>
  <script type="application/ld+json">${jsonLd(app, lang, pageUrl, storeUrl)}</script>
</head>

<body data-page="app" data-root="${L.toRoot}" data-lang="${lang}">
  <header class="site-header">
    <div class="container">
      <a class="brand" href="${lang === "en" ? L.toRoot + "en/" : L.toRoot}">
        <img src="${L.toRoot}images/favicon.svg" alt="" width="28" height="28">
        ${L.siteName}
      </a>
      <nav class="site-nav" aria-label="Menu">
        <a href="../">${L.navApps}</a>
        <a href="${L.toRoot}${L.contactPath}">${L.navContact}</a>
        <a href="${otherUrlRel}" data-lang-switch="${L.switcherLang}" lang="${L.switcherLang}">${L.switcherLabel}</a>
      </nav>
    </div>
  </header>

  <main>
    <div class="container">
      <p class="breadcrumb"><a href="${lang === "en" ? L.toRoot + "en/" : L.toRoot}">${L.breadcrumbHome}</a> › <a href="../">${L.breadcrumbApps}</a> › ${esc(name)}</p>
    </div>

    <section class="app-hero">
      <div class="container">
        ${iconHtml(app, lang, L.toRoot)}
        <h1>${esc(name)}</h1>
        <p class="lead">${esc(loc(app, lang, "seoDescription"))}</p>
        ${badge}
      </div>
    </section>

    <section class="section" aria-labelledby="features-title">
      <div class="container">
        <h2 class="section-title" id="features-title">${L.featuresTitle}</h2>
        <ul class="feature-list">
${features}
        </ul>
      </div>
    </section>

    <section class="section" aria-labelledby="target-title">
      <div class="container">
        <h2 class="section-title" id="target-title">${L.targetTitle}</h2>
        <ul class="target-list">
${targets}
        </ul>
      </div>
    </section>

    <section class="app-cta">
      <div class="container">
        ${badge}
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <nav aria-label="Footer">
        <a href="${lang === "en" ? L.toRoot + "en/" : L.toRoot}">${L.footerHome}</a>
        <a href="../">${L.navApps}</a>
        <a href="${L.toRoot}${L.privacyPath}">${L.footerPrivacy}</a>
        <a href="${L.toRoot}${L.contactPath}">${L.navContact}</a>
      </nav>
      <p>&copy; Takayuki Hashimoto</p>
    </div>
  </footer>
</body>
</html>
`;
}

const slugs = new Set(apps.map((a) => a.slug));

/* apps.json から消えたアプリのディレクトリを掃除する */
for (const base of [join(root, "apps"), join(root, "en", "apps")]) {
  if (!existsSync(base)) continue;
  for (const entry of readdirSync(base, { withFileTypes: true })) {
    if (entry.isDirectory() && !slugs.has(entry.name)) {
      rmSync(join(base, entry.name), { recursive: true });
      console.log(`removed: ${entry.name}/`);
    }
  }
}

for (const app of apps) {
  for (const lang of ["ja", "en"]) {
    const dir = join(root, ...LOCALES[lang].dir(app.slug).split("/").filter(Boolean));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), pageHtml(app, lang));
  }
}
console.log(`generated ${apps.length} apps x 2 languages under apps/ and en/apps/`);
