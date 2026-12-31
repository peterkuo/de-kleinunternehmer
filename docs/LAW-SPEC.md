# LAW-SPEC: Germany 2026 Kleinunternehmerregelung (§ 19 UStG — €25k / €100k) (`de-kleinunternehmer`)

## 1. Metadata & Effective Window
- **App Slug**: `de-kleinunternehmer`
- **Jurisdiction**: Germany (DE — Bundesministerium der Finanzen / BMF)
- **Statute / Scheme**: § 19 Abs. 1 UStG (Jahressteuergesetz 2024, Effective 1 January 2025 – 2026 — Net Turnover Limits €25,000 Prior Year & €100,000 Hard Cap Current Year)
- **Active Law Window**: `2025-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Gesetze im Internet (BMJ / BMF) | Umsatzsteuergesetz (UStG) § 19 — Besteuerung der Kleinunternehmer (€25.000 Vorjahr / €100.000 laufendes Jahr) | https://www.gesetze-im-internet.de/ustg_1980/__19.html |
| S2 | Bundesministerium der Finanzen (BMF) | Jahressteuergesetz 2024 — Neuregelung Kleinunternehmerregelung ab 1. Januar 2025 (Steuerfreiheit & Sofortiger Wegfall über €100.000) | https://www.bundesfinanzministerium.de/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `priorYearNetTurnoverEur` | number | `>= 0` | `20000` | Prior calendar year net turnover (`<= €25,000` required; raised from `€22,000` on 1 Jan 2025). |
| `currentYearNetTurnoverEur` | number | `>= 0` | `50000` | Current calendar year net turnover (`<= €100,000` hard cap; raised from `€50,000` prognosis on 1 Jan 2025). |

### 3.2 Core Statutory Constants (Effective 1 January 2025 – 2026, S1, S2)
1. **Prior-Year Limit**: **`€25,000`** net (`<= 25000`).
2. **Current-Year Hard Cap**: **`€100,000`** net (`<= 100000`; exceeding `€100,000` triggers immediate standard VAT from that exact transaction onward).
3. **Standard VAT Rate (if ineligible)**: `19%` standard (`7%` reduced).

### 3.3 Exact Calculation Algorithm
```text
kleinunternehmerEligible = (priorYearNetTurnoverEur <= 25000) and (currentYearNetTurnoverEur <= 100000)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Prior €25,000 exact, Current €80,000 -> eligible true)**: `priorYearNetTurnoverEur=25000, currentYearNetTurnoverEur=80000, kleinunternehmerEligible=true` (S1).
2. **Case 2 (Prior €25,001 > €25,000 -> ineligible false)**: `priorYearNetTurnoverEur=25001, currentYearNetTurnoverEur=40000, kleinunternehmerEligible=false` (S1).
3. **Case 3 (Prior €20,000, Current €100,000 exact -> eligible true)**: `priorYearNetTurnoverEur=20000, currentYearNetTurnoverEur=100000, kleinunternehmerEligible=true` (S1).
4. **Case 4 (Prior €20,000, Current €100,001 > €100,000 hard cap -> immediate switch to standard VAT, eligible false)**: `priorYearNetTurnoverEur=20000, currentYearNetTurnoverEur=100001, kleinunternehmerEligible=false` (S2).
5. **Case 5 (Standard 19% VAT on €1,000 net invoice when ineligible -> VAT €190.00, gross €1,190.00)**: `netEur=1000, vat19Eur=190, grossEur=1190` (S1).

## 5. Uncertainties & Open Questions
- Runtime discrepancy (`MISMATCH`, `LOW`): `app.js:4-6` and `evaluateThresholds` (`app.js:176-204`) enforce 2025/2026 `€25,000` / `€100,000` limits and match Cases 1–4 exactly, but `index.html:268` hardcodes `0%` VAT (`0,00 €`) with no `19%` VAT fallback calculation for Case 5 (`€1,000` -> `€190` VAT / `€1,190` gross).

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Germany 2026 § 19 UStG Kleinunternehmerregelung (€25,000 prior-year / €100,000 current-year hard cap eff. 1 Jan 2025) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B6 CH-DE | `implementation-bug` | MISMATCH (LOW): app.js enforces 2025/2026 EUR 25,000/100,000 limits (Cases 1-4 match), but index.html:268 hardcodes 0% VAT with no 19% VAT fallback for Case 5. | S1, S2 |
