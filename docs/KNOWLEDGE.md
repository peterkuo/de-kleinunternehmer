# de-kleinunternehmer 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `de-kleinunternehmer` 專案專屬知識（純標準 Markdown、隨專案 Git 保存）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓德國 §19 UStG 小規模營業人（Kleinunternehmer）在單一極簡離線頁面上，即時掌握 25.000 € / 100.000 €（或 Gründungsjahr 25.000 €）免稅額度，並直接印出合規的 §14 UStG 極簡發票與 SEPA GiroCode QR。

### 🏛️ 不可動憲法原則
- **(A) 類硬法規地區限定（`DE`）**：僅適用德國 UStG，UI 僅維護 `de` + `en`（其餘語系回退 `en`），`tools/directory-names.json` 維持 18 語系。
- **100% 本機零上傳**：所有稅號、客戶地址、IBAN 與營業額只存於瀏覽器 `localStorage`，嚴禁寫入 URL、統計或任何外部請求。
- **誠實標示法規依據與免責**：結果區與「？」說明明確標示「僅供本機試算參考，非正式法律／稅務意見」及 JStG 2024（2025/2026 年制）與 EPC069-12 v002 依據。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：「Tracks German §19 UStG VAT-exemption revenue thresholds (25k/100k EUR) and prints compliant §14 UStG minimalist invoices with mandatory §19 exemption notice and optional SEPA QR.」（全權授權方案 B 自動化建置 `v001 · Beta`）

## 💡 第二層：給人看的技術真相與決策依據

- **2026-12-26｜JStG 2024（2025/2026 新制）硬門檻差異**：2025 起德國 §19 門檻自舊制 22k/50k 調高為前一年 25.000 €、當年 100.000 €；且當年 100.000 € 為**即時硬上限**（非舊制年初預估），一旦該筆發票跨越 100.000 € 當下即失效，Gründungsjahr 則單一 25.000 € 不按月折算。
- **2026-12-26｜SEPA GiroCode（EPC069-12 v002）欄位互斥**：Line 10（ISO 11649 結構化參考）與 Line 11（非結構化附言 `Rechnung ...`）互斥不可同時填；v002 在 EEA 境內 BIC 可留空但須保留空行占位。
- **2026-12-26｜離線單檔與 `history.mjs` 白名單**：`index.html` 同時含 `#feedback` 與 R042 的 `#otherApps` 連結，已於本專案 `tools/history.mjs` 將兩者精確白名單放行，其餘外部 `href`/`src` 仍嚴格阻擋。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜以整數歐分（cents）計算營收與發票明細，避免 JS 浮點誤差導致 25.000,00 / 100.000,00 邊界誤判。
- `2026-12-26`｜SEPA QR 採用 `@paulmillr/qr 0.3.0`（MIT）轉為純瀏覽器 IIFE `qr.js` 搭配 single-path SVG 繪製，零 CDN 離線與列印皆銳利。

### 踩坑與解法
- `2026-12-26`｜`verify.mjs` 禁止 `offline.html` 含 `location.reload()`：全域錯誤逃生鈕改為安全清除儲存鍵後重設記憶體狀態並重新渲染，不觸發 `location.reload`。
- `2026-12-26`｜`R100` 將 `#language` 收進 `<dialog>` 後，無頭測試須先開 `#help` 才能操作 `#language`，已於 `tools/smoke.mjs` 補齊。
- `2026-12-26`｜CI `tools/smoke.mjs` 對 `new URL('../offline.html', import.meta.url)` 重複呼叫 `pathToFileURL()` 導致 `ERR_INVALID_ARG_TYPE`；改為直接用 `offlinePath.href` 修正 `[promote:global]`。

### 🚫 故意不做／已否決方案
- `2026-12-26`｜不產出 XML E-Rechnung（XRechnung/ZUGFeRD）：德國 2025/2026 仍豁免 Kleinunternehmer 開立結構化 B2B E-Rechnung，維持極簡 80/20 PDF/紙本列印體驗（在「？」說明提醒收受端義務）。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
