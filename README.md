# 家族アプリ工房 — 開発者ハブサイト

個人開発アプリのハブサイト(リンクインバイオ兼 App Store Connect 登録用 developer site)。
GitHub Pages でホスティングしています。ビルドツール不要のプレーンな HTML/CSS/JS 構成です。

## ディレクトリ構成

```
index.html            トップ(ハブページ・日本語)
apps/index.html       全アプリ一覧(日本語)
apps/<slug>/          各アプリの個別ページ(scripts/build-app-pages.mjs で自動生成)
en/                   英語版(トップ/apps/privacy/contact、構成は日本語版と同じ)
privacy/              プライバシーポリシー
contact/              お問い合わせ
privacy-policy.html   旧URL → /privacy/ への転送(ASC登録済みURLを壊さないため)
privacy-policy-en.html 旧URL → /en/privacy/ への転送
data/apps.json        アプリ一覧データ(ここが唯一のデータソース。英語は各アプリの en フィールド)
js/config.js          GA4測定ID・SNSリンクの設定
js/lang.js            ブラウザ言語による日英自動振り分け
css/style.css         サイト共通スタイル
scripts/build-app-pages.mjs  個別ページの生成スクリプト(日英2言語分)
scripts/fetch-icons.mjs      App Storeからアイコンを取得
```

トップページと一覧ページは `data/apps.json` を JS で読み込んで描画します。
個別ページ(`/apps/<slug>/` と `/en/apps/<slug>/`)は SEO・OGP のために静的 HTML として生成します。

## 多言語(日英)の仕組み

- 英語版は `/en/` 配下に日本語版と同じ構成で存在します
- 全ページに `hreflang` タグがあり、Google検索は言語に合ったページを表示します
- `js/lang.js` がブラウザ言語を見て自動転送します
  (日本語以外 → `/en/`、日本語 → 日本語版。転送先は各ページの hreflang から取得)
- ヘッダーの言語スイッチャーで選んだ言語は `localStorage` に記憶され、以後は自動転送より優先されます
- 検索エンジンのクローラー(UA判定)と自動化ブラウザ(`navigator.webdriver`)は転送しません(SEO対策)
- Lighthouse を日本語ページに対して実行するときは、ブラウザ言語を日本語にしてください
  (例: `--chrome-flags="--accept-lang=ja-JP --lang=ja-JP"`)。英語ロケールのままだと英語版へ転送されます

## アプリの追加方法

1. `data/apps.json` の `apps` 配列に1件追加する:

```json
{
  "slug": "my-new-app",
  "name": "アプリ名",
  "appStoreId": "1234567890",
  "stage": "elementary",
  "featured": false,
  "short": "一覧カードに表示するひとこと説明。",
  "seoDescription": "個別ページのリード文。検索キーワードを自然に含める。",
  "features": ["主な機能1", "主な機能2"],
  "targetUsers": ["こんな方に1"],
  "iconUrl": "images/icons/my-new-app.jpg",
  "en": {
    "name": "App Name (English)",
    "short": "One-line description for list cards.",
    "seoDescription": "Lead text for the English app page.",
    "features": ["Feature 1", "Feature 2"],
    "targetUsers": ["Who it's for"]
  }
}
```

`en` を省略した場合、英語ページには日本語の文言がそのまま表示されます。

   - `slug` … URL 用(英小文字とハイフン)
   - `stage` … セクション振り分け: `prenatal` / `baby` / `preschool` / `elementary` / `family` / `other`
   - `featured: true` にするとトップの「注目のアプリ」に大きく表示
   - `iconUrl` … アイコン画像のパス(サイトルート相対、または絶対URL)。
     `"images/icons/<slug>.jpg"` と書いておけば手順2のスクリプトが自動取得する。
     未指定ならアプリ名イニシャルのプレースホルダーを表示

2. アイコンを App Store から取得し、個別ページを再生成する(Node.js が必要。依存パッケージなし):

```sh
node scripts/fetch-icons.mjs      # images/icons/<slug>.jpg を保存
node scripts/build-app-pages.mjs  # apps/<slug>/index.html を生成
```

3. 生成された `images/icons/` と `apps/<slug>/index.html` ごとコミットして push する。

トップページ・一覧ページは apps.json を読むだけなので再生成不要です。
apps.json から削除したアプリのディレクトリは、スクリプトが自動で掃除します。

## GA4 ID の設定方法

`js/config.js` の `GA4_ID` に測定 ID を設定します:

```js
GA4_ID: "G-XXXXXXXXXX",
```

- 空文字(`""`)のままなら GA スクリプト自体を読み込みません(開発中も安全)
- 設定すると全ページで計測が始まり、以下のイベントも自動送信されます
  - App Store バッジのクリック → `select_content`(`content_type: "appstore_badge"`, `app_name`, `page_location`)
  - SNS リンクのクリック → `select_content`(`content_type: "sns_link"`, `sns_name`, `page_location`)

SNS リンクも同じ `js/config.js` の `SNS` に URL を設定します。空のものはアイコン自体が表示されません。

## 独自ドメイン接続時の手順

1. リポジトリのルートに `CNAME` ファイルを作成し、ドメイン名だけを書く:

   ```
   example.com
   ```

2. DNS を設定する:
   - Apex ドメイン(example.com)の場合 … `A` レコードを GitHub Pages の IP に向ける
     (`185.199.108.153` / `185.199.109.153` / `185.199.110.153` / `185.199.111.153`)
   - サブドメイン(www.example.com など)の場合 … `CNAME` レコードで `takayukimeilyn.github.io` に向ける

3. GitHub リポジトリの Settings → Pages → Custom domain にドメインを入力し、
   「Enforce HTTPS」を有効にする(証明書発行に少し時間がかかる)

4. サイト内の絶対 URL を新ドメインに更新する:
   - `scripts/build-app-pages.mjs` の `SITE_BASE` を書き換えて再実行
   - `index.html` / `apps/index.html` / `privacy/index.html` / `contact/index.html` /
     `privacy-policy.html` 内の `canonical` と `og:image` / `og:url` の URL を置換

5. App Store Connect のサポート URL / マーケティング URL は、各アプリの次回アップデート提出時に
   `https://新ドメイン/apps/<slug>/` へ順次更新する
