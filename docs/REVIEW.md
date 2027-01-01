# de-kleinunternehmer 多觀點產品評審報告（v2.0）

- **評審日期**：2026-12-27｜**批次**：B7-A（DE）｜**版本**：`v001 · Beta`
- **總分**：**94 / 100**（🏆 **推薦轉正候選 `candidate90`**｜本批 DE 最高標竿，建議直接排入 `PERSONA-QA` 摘除 Beta）

## 五維評分表

| 維度 | 分數 | 核心評語 |
|---|---:|---|
| 價值與痛點定位 | 96 | 一次解決德國 §19 UStG 2025/2026 25k/100k 硬門檻追蹤＋§14 合規極簡發票列印＋SEPA QR |
| 視覺美學與克制 | 95 | 桌機左右雙欄（門檻追蹤＋即時 A4 發票預覽）與手機頂部三頁籤極度俐落，無印級設計典範 |
| 雙端佈局與互動 | 94 | 桌機與手機零溢位、零重疊、零過小按鈕，手機頂列僅 44px＋三頁籤切換將 `shRatio` 壓至 `1.21` |
| 規範與隱私底線 | 96 | `R105`、`R110`、`R100`、`R042`、零 CDN、零錯誤、整數歐分精算與離線單檔全數綠燈 PASS |
| 在地法規完整度 | 92 | 精準實作 JStG 2024 新制（當年 100k 即時硬上限、創業年 25k 不折算）與 EPC069-12 v002 規則 |

## 合規與底線核查

- **R105 全域 `[hidden]`**：✅ PASS（`R105=Y`，實機 `hidViol=0`）
- **R110 雙導流與分享**：✅ PASS（`#otherApps` 僅置於「？」底部；`#shareBtn` 依 R053 置於「？」頂端）
- **R042 / 穩定度**：✅ PASS（`console=0`、`page=0`、`failReq=0`、`extReq=0`、`CDN=0`、`NativeDlg=[]`、`Offline=Y`）
- **地區法規與免責**：✅ 標示 `Germany only (§ 19 & § 14 UStG)`、2025/2026 JStG 2024 法規依據與免責聲明

## 尊重 `KNOWLEDGE.md` 定位確認

- 尊重「不產出 XML E-Rechnung（XRechnung/ZUGFeRD）」的 Anti-Pattern 決策（德國 2025/2026 豁免 Kleinunternehmer 開立結構化 B2B E-Rechnung），守住極簡列印與 PDF 體驗。
- 高度肯定以整數歐分（cents）計算門檻、以及依 R100 將語言選擇收進「？」彈窗讓主頁頂列維持 44px 極致清爽。

## 實機截圖觀察（桌機 1280×800 ＋ 手機 390×844）

- **桌機**：頂列單行 44px 超級乾淨；左欄呈現 `§19 eligible`、25k/100k 雙額度與本地帳本，右欄直接預覽正式德文 `RECHNUNG` 與 `Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.` 條文，上方 `Print / PDF`、`Book to tracker`、`Copy §19 notice` 一目了然。
- **手機**：採用 `§19 Limits / Invoice / Preview` 三頁籤設計，首屏 `shRatio=1.21` 毫無壓迫感，零截字、零溢位、單手好點。

## Top 2 高槓桿建議

1. **直接排入 `PERSONA-QA` 摘除 Beta**：軟硬體與法規底線全 PASS，僅需補齊 5 角色黑盒驗貨即可轉正。
2. **桌機首屏預設微調（選配）**：目前桌機預設金額為 `0.00 €`，保留空白方便直接輸入很好，若「Load sample」後再一鍵復原的體驗在 `PERSONA-QA` 驗證順暢即無須改動。
