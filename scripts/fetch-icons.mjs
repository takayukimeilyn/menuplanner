#!/usr/bin/env node
/*
 * data/apps.json の全アプリのアイコンを App Store (iTunes Lookup API) から取得し、
 * images/icons/<slug>.jpg として保存する。依存パッケージなし。
 * 実行: node scripts/fetch-icons.mjs
 *
 * アプリを追加したら apps.json に iconUrl: "images/icons/<slug>.jpg" を書き、
 * このスクリプトを再実行すればアイコンがダウンロードされる。
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { apps } = JSON.parse(readFileSync(join(root, "data", "apps.json"), "utf8"));

const iconsDir = join(root, "images", "icons");
mkdirSync(iconsDir, { recursive: true });

/* Lookup APIはID指定をカンマ区切りでまとめられる */
const ids = apps.map((a) => a.appStoreId).join(",");
const res = await fetch(`https://itunes.apple.com/jp/lookup?id=${ids}`);
const { results } = await res.json();
const byId = new Map(results.map((r) => [String(r.trackId), r]));

let ok = 0;
for (const app of apps) {
  const info = byId.get(app.appStoreId);
  if (!info || !info.artworkUrl512) {
    console.warn(`SKIP ${app.slug}: App Storeで見つかりません (id${app.appStoreId})`);
    continue;
  }
  const img = await fetch(info.artworkUrl512);
  if (!img.ok) {
    console.warn(`SKIP ${app.slug}: アイコン取得失敗 ${img.status}`);
    continue;
  }
  writeFileSync(join(iconsDir, `${app.slug}.jpg`), Buffer.from(await img.arrayBuffer()));
  ok++;
}
console.log(`saved ${ok}/${apps.length} icons to images/icons/`);
