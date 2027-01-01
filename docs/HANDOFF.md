# de-kleinunternehmer 接手紀錄

## 施工前查核與適用條件

- **查核日期**：2026-12-26（全權授權方案 B 批次首建 `v001 · Beta`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定** · 地區代碼（ISO 3166-1 alpha-2）：`DE` · 公開清單 `webApps` 標記 `data-region="DE"`。
- **適用範圍與豁免**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品 UI 採德文（`de`）＋英文（`en`），其餘語系自動回退 `en`（`de-*` 回退 `de`）；`tools/directory-names.json` 仍完整填齊 18 語系名稱供 `webApps` 收錄。
- **目標裝置**：全裝置（手機 `390×844` 三分頁＋單手拇指操作、桌面 `1280×800` 左表右紙即時預覽 + A4 列印 PDF）。不適用 Siri 捷徑與硬體感測器。
- **R053 分享歸類**：考量發票含稅號、客戶地址與 IBAN 等個人財務資訊，將「Tool teilen / Share tool」置於「？」說明頁頂端且**不帶任何表單參數**（僅分享工具摘要與公開網址），嚴守隱私底線。

## 預覽編號

- 正式發布版號：`v001`（畫面顯示 `v001 · Beta by TaiOne`，`version.js` 為 `const RELEASE = 'v001';`）。

## 歷史版本

- 首發 `v001 · Beta`，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。

## 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 `/de-kleinunternehmer/` 及其 `index.html`，排除參數、輸入與離線開啟。

## 共用測試清單與公開目錄

- **Local 測試清單**：已透過 `node tools/catalog.mjs --add de-kleinunternehmer "§19 Rechner (DE)"` 登記至 `catalog.local`（4417 服務未啟動，待開啟時自動刷新）。
- **GitHub 公開目錄（`webApps`）**：已透過 `node tools/publish-app.mjs de-kleinunternehmer --publish --queue` / `--sync --queue` 投遞至 `directory_queue`（標記 `(A)` 類 `data-region="DE"` 與 `Beta`），待 `webApps` 專屬窗口執行 `directory-queue.mjs flush` 批次收錄。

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

- **儲存庫**：`https://github.com/peterkuo/de-kleinunternehmer`（public, branch `main`, Pages `/`）
- **正式網址**：`https://peterkuo.github.io/de-kleinunternehmer/`
- **線上部署狀態**：GitHub Pages 已啟用並部署成功（deployment `8856810981` `state: success`）。註：本機 CLI 環境對 `peterkuo.github.io:443` 連線逾時，已改透過 GitHub API 及 GitHub Actions CI 驗證部署狀態。

## 已測項目與結果

- `node --test tools/verify.mjs`：20/20 PASS（含 `de`/`en` 回退、離線單檔、`sw.js` 預快取、GoatCounter、18 語公開名稱、§19 25k/100k、IBAN MOD-97、EPC069-12）
- `node tools/state-test.mjs`：6/6 PASS（不變量、損毀復原、邊界測試、QR 矩陣）
- `node ../webapp-kit/tools/stability-lint.mjs de-kleinunternehmer`：PASS（0 error, 0 warn）
- `node ../webapp-kit/tools/stability-smoke.mjs de-kleinunternehmer`：5/5 PASS（clean-load, corrupt-storage, 3 viewports overflow, offline-mode, rapid-clicks）
- 無頭 Edge CDP 實測（`1280×800` 桌面 + `390×844` 手機三分頁 + `file://offline.html`）：0 console/page errors、0 overflow、全控件通過 `elementFromPoint` Hit-Test、手機按鈕全達 `≥ 44×44px`、範例載入→SEPA QR SVG→記帳→重整持久化全過。

## 已知限制與下一步

- 實機待測：iPhone Safari / Android Chrome 主畫面安裝與手機銀行 App 實掃 GiroCode QR、實機列印 PDF 版面、外部網路開啟 `https://peterkuo.github.io/de-kleinunternehmer/` 實機確認。
- 轉正前須補：依 `PERSONA-QA.md` 執行 5 角色黑盒假人驗貨並決定是否維持 `(A)` 類豁免或補齊全 18 語系 UI。

## v002 本機候選

phase6 wave2 DE-KLEINUNTERNEHMER-P1-001 僅上年超限卻警告本張發票超過十萬 local_candidate、DE-KLEINUNTERNEHMER-P1-002 負值清空後直接判合格 local_candidate。Chrome 與離線版原例、邊界及恢復紀錄見 _codex-review/lifecycle-20261229/phase6/wave2/T4/de-kleinunternehmer.json。未提交、發布或獨立驗收。

## 本機交接

phase9 T4 v002 本機靜態增量。0 錯誤、15 警告 → 0 錯誤、2 警告。LAW_META、複核期限缺完整適用起訖、原始複核日及官方依據，兩項保留待查。 Chrome 桌機與手機尺寸、網頁與離線證據見 _codex-review/lifecycle-20261229/phase9/T4/de-kleinunternehmer.json。未提交、發布或獨立驗收。


## 本機封存相容補驗 v002（未提交、未發布）
只在檢查 v001 時辨認原目錄連結，封存內容保留舊標記。現版需唯一 moreApps。證據見工作區 _codex-review/lifecycle-20261229/phase9/cross-archive/de-kleinunternehmer/evidence.json。


## v002 `calculator-kit v1.2` (`v1.1.0-shell`) 升級與法規補齊（2027-01-01）

- 依 `docs/LAW-SPEC.md` 補齊 § 19 UStG（JStG 2024，2025-01-01 至 2026-12-31：前年 €25,000、當年 €100,000、創業首年 €25,000）不符資格或跨限即時轉課 19% / 7% 標準增值稅（§ 12 UStG）與 § 33 UStDV €250 小額發票檢核。
- 全面升級至鎖定外殼 `calculator-kit v1.2`（`v1.1.0-shell` + `shell.lock.json`），單一真相 `tools/calculator-kit/descriptor.json` 編譯 `calc.js` + `calc-descriptor.js`，並補齊 34 組獨立手算 Oracle（`tools/oracles/compact.json` → `index.json` + `r230-probes.json`）。
- 測試規格檔：`tools/test-profile.json`（`v002`, `confirmed`）。
