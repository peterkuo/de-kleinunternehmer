# de-kleinunternehmer 接手紀錄

## 施工前查核與適用條件

- **查核日期**：2026-12-26（全權授權方案 B 批次首建 `v001 · Beta`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定** · 地區代碼（ISO 3166-1 alpha-2）：`DE` · 公開清單 `webApps` 標記 `data-region="DE"`。
- **適用範圍與豁免**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品 UI 採德文（`de`）＋英文（`en`），其餘語系自動回退 `en`（`de-*` 回退 `de`）；`tools/directory-names.json` 仍完整填齊 18 語系名稱供 `webApps` 收錄。
- **目標裝置**：全裝置（手機 `390×844` 三分頁＋單手拇指操作、桌面 `1280×800` 左表右紙即時預覽 + A4 列印 PDF）。不適用 Siri 捷徑與硬體感測器。
- **R053 分享歸類**：考量發票含稅號、客戶地址與 IBAN 等個人財務資訊，將「Tool teilen / Share tool」置於「？」說明頁頂端且**不帶任何表單參數**（僅分享工具摘要與公開網址），嚴守隱私底線。

## 預覽編號

- 正式發布前預覽版號：`v001`（畫面顯示 `v001 · Beta by TaiOne`，`version.js` 為 `const RELEASE = 'v001';`）。

## 歷史版本

- 首發 `v001 · Beta`，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。

## 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 `/de-kleinunternehmer/` 及其 `index.html`，排除參數、輸入與離線開啟。

## 共用測試清單與公開目錄

- **Local 測試清單**：發布後透過 `catalog.mjs --add` / `--refresh` 登記同步。
- **GitHub 公開目錄（`webApps`）**：以 `node tools/publish-app.mjs de-kleinunternehmer --publish --queue` 投遞佇列（標記 `(A)` 類 `data-region="DE"` 與 `Beta`）。

## 本機預覽、測試、建置及發布指令

```powershell
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/state-test.mjs
node ../webapp-kit/tools/stability-lint.mjs de-kleinunternehmer
node ../webapp-kit/tools/stability-smoke.mjs de-kleinunternehmer
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址

- **儲存庫**：`peterkuo/de-kleinunternehmer`（public, branch `main`, Pages `/`）
- **正式網址**：`https://peterkuo.github.io/de-kleinunternehmer/`
- **目前推送狀態**：本機已驗收完畢，即將執行 `gh-throttle.mjs` 檢查並建倉推送（若遇速率限制則留存乾淨 commit 與一鍵補推指令於此）。

## 已測項目與結果

- `node tools/prepare-preview.mjs`：PASS（產出 `v001` 與 `offline.html`）
- `node --test tools/verify.mjs`：20/20 PASS（含 `de`/`en` 回退、離線單檔、`sw.js` 預快取、GoatCounter、18 語公開名稱、§19 25k/100k、IBAN MOD-97、EPC069-12）
- `node tools/state-test.mjs`：6/6 PASS（不變量、損毀復原、邊界測試、QR 矩陣）
- `node ../webapp-kit/tools/stability-lint.mjs de-kleinunternehmer`：PASS（0 error, 0 warn）
- `node ../webapp-kit/tools/stability-smoke.mjs de-kleinunternehmer`：5/5 PASS（clean-load, corrupt-storage, 3 viewports overflow, offline-mode, rapid-clicks）
- 無頭 Edge CDP 實測（`1280×800` 桌面 + `390×844` 手機三分頁 + `file://offline.html`）：0 console/page errors、0 overflow、全控件通過 `elementFromPoint` Hit-Test、手機按鈕全達 `≥ 44×44px`、範例載入→SEPA QR SVG→記帳→重整持久化全過。

## 已知限制與下一步

- 實機待測：iPhone Safari / Android Chrome 主畫面安裝與手機銀行 App 實掃 GiroCode QR、實機列印 PDF 版面。
- 轉正前須補：依 `PERSONA-QA.md` 執行 5 角色黑盒假人驗貨並決定是否維持 `(A)` 類豁免或補齊全 18 語系 UI。
