#!/usr/bin/env node
/*
 * data/apps.json から /apps/<slug>/index.html を全アプリ分生成する。
 * 依存パッケージなし。実行: node scripts/build-app-pages.mjs
 *
 * アプリを追加したら apps.json に1件追記して、このスクリプトを再実行するだけ。
 * 独自ドメイン接続後は SITE_BASE を新ドメインに書き換えて再実行すること。
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE_BASE = "https://takayukimeilyn.github.io/menuplanner/";
const SITE_NAME = "家族アプリ工房";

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

function iconHtml(app) {
  if (app.iconUrl) {
    /* iconUrl はサイトルート相対。個別ページは2階層下にあるので ../../ を付ける */
    const src = /^https?:/.test(app.iconUrl) ? app.iconUrl : `../../${app.iconUrl}`;
    return `<span class="app-icon app-icon--lg"><img src="${esc(src)}" alt="" loading="lazy" width="92" height="92"></span>`;
  }
  const initial = Array.from(app.name.trim())[0] ?? "?";
  return `<span class="app-icon app-icon--lg" style="background:${iconColor(app.slug)}" aria-hidden="true">${esc(initial)}</span>`;
}

function jsonLd(app, pageUrl, storeUrl) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.seoDescription,
    operatingSystem: "iOS",
    applicationCategory: "MobileApplication",
    url: pageUrl,
    installUrl: storeUrl,
    offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" }
  });
}

function pageHtml(app) {
  const pageUrl = `${SITE_BASE}apps/${app.slug}/`;
  const storeUrl = `https://apps.apple.com/jp/app/id${app.appStoreId}`;
  const title = `${app.name} | ${SITE_NAME}`;

  const features = app.features
    .map((f) => `        <li>${esc(f)}</li>`)
    .join("\n");
  const targets = app.targetUsers
    .map((t) => `        <li>${esc(t)}</li>`)
    .join("\n");

  const badge = `<a class="store-badge" href="${storeUrl}" target="_blank" rel="noopener noreferrer" data-track="appstore" data-app-name="${esc(app.name)}"><img src="../../images/Download_on_the_App_Store_Badge_JP_RGB_blk_100317.svg" alt="App Storeで「${esc(app.name)}」をダウンロード" loading="lazy" width="120" height="40"></a>`;

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(app.seoDescription)}">
  <link rel="canonical" href="${pageUrl}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(app.short)}">
  <meta property="og:image" content="${SITE_BASE}images/ogp.png">
  <meta property="og:url" content="${pageUrl}">
  <link rel="icon" href="../../images/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../../css/style.css">
  <script src="../../js/config.js" defer></script>
  <script src="../../js/analytics.js" defer></script>
  <script src="../../js/site.js" defer></script>
  <script type="application/ld+json">${jsonLd(app, pageUrl, storeUrl)}</script>
</head>

<body data-page="app" data-root="../../">
  <header class="site-header">
    <div class="container">
      <a class="brand" href="../../">
        <img src="../../images/favicon.svg" alt="" width="28" height="28">
        ${SITE_NAME}
      </a>
      <nav class="site-nav" aria-label="サイト内メニュー">
        <a href="../">アプリ一覧</a>
        <a href="../../contact/">お問い合わせ</a>
      </nav>
    </div>
  </header>

  <main>
    <div class="container">
      <p class="breadcrumb"><a href="../../">ホーム</a> › <a href="../">アプリ一覧</a> › ${esc(app.name)}</p>
    </div>

    <section class="app-hero">
      <div class="container">
        ${iconHtml(app)}
        <h1>${esc(app.name)}</h1>
        <p class="lead">${esc(app.seoDescription)}</p>
        ${badge}
      </div>
    </section>

    <section class="section" aria-labelledby="features-title">
      <div class="container">
        <h2 class="section-title" id="features-title">主な機能</h2>
        <ul class="feature-list">
${features}
        </ul>
      </div>
    </section>

    <section class="section" aria-labelledby="target-title">
      <div class="container">
        <h2 class="section-title" id="target-title">こんな方に</h2>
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
      <nav aria-label="フッターメニュー">
        <a href="../../">ホーム</a>
        <a href="../">アプリ一覧</a>
        <a href="../../privacy/">プライバシーポリシー</a>
        <a href="../../contact/">お問い合わせ</a>
      </nav>
      <p>&copy; Takayuki Hashimoto</p>
    </div>
  </footer>
</body>
</html>
`;
}

const appsDir = join(root, "apps");
const slugs = new Set(apps.map((a) => a.slug));

/* apps.json から消えたアプリのディレクトリを掃除する */
if (existsSync(appsDir)) {
  for (const entry of readdirSync(appsDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !slugs.has(entry.name)) {
      rmSync(join(appsDir, entry.name), { recursive: true });
      console.log(`removed: apps/${entry.name}/`);
    }
  }
}

for (const app of apps) {
  const dir = join(appsDir, app.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), pageHtml(app));
}
console.log(`generated ${apps.length} app pages under apps/`);
