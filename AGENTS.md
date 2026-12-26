# de-kleinunternehmer 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes de-kleinunternehmer`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。
- App 交付內容修改後先核對 origin/main，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs`、`node tools/state-test.mjs`、`node ../webapp-kit/tools/stability-lint.mjs de-kleinunternehmer` 與 `node ../webapp-kit/tools/stability-smoke.mjs de-kleinunternehmer`，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。
- 明確同意 Git 與 GH 後才依共用流程存檔並發布。乾淨的 main 使用 `node ../webapp-kit/tools/publish-app.mjs de-kleinunternehmer --publish --queue`（投遞公開清單佇列，避免搶 `webApps` 鎖），並只核對已預覽版號不再加一。

## 本專案特有規格與核准例外

- **(A) 類硬法規／硬格式地區限定（`DE`）**：
  - 地區代碼（ISO 3166-1 alpha-2）：`DE`（公開清單 `webApps` 須標記 `data-region="DE"` 與低調地區徽章）。
  - 依據德國 2025/2026《營業稅法》（UStG § 19、§ 14、JStG 2024）與歐洲支付委員會 SEPA GiroCode（EPC069-12 v002）規格打造，僅適用德國稅制與開立規範，介面與說明書明確標註「僅供本機試算參考，非正式法律／稅務意見」與常數基準。
- **介面語系豁免（Beta／(A) 類地區限定）**：
  - 依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品內文 UI **僅提供德文（`de`）與英文（`en`）**，其餘語系自動回退至 `en`（`de-*` 回退至 `de`）。
  - `tools/directory-names.json` 仍完整維護全部 18 語系簡短名稱並附註德國／§19，供 `webApps` 公開清單批次收錄。
- **Beta 發表標記**：目前為 `v001 · Beta`（`version.js` 維持嚴格三位數 `const RELEASE = 'v001';`，頁首與「？」說明顯示 `v001 · Beta`）。轉正前須通過 5 角色黑盒假人驗貨（Persona QA）。
