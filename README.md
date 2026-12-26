# §19 Kleinunternehmer Rechner (`de-kleinunternehmer`)

> Region: **Germany (`DE`)** · Status: **`v001 · Beta`** · [Live App](https://peterkuo.github.io/de-kleinunternehmer/) · [Web App Directory](https://peterkuo.github.io/webApps/)

A minimalist, 100% local & offline tool for German small businesses (*Kleinunternehmer* under **§ 19 UStG**) to track the 2025/2026 VAT-exemption revenue thresholds (€25,000 prior year / €100,000 current year, or €25,000 in founding year) and print compliant **§ 14 UStG** invoices with the mandatory § 19 exemption notice and optional **SEPA GiroCode (EPC069-12)** QR code.

## Disclaimer

For local calculation and invoice preparation only — not formal legal or tax advice. Constants reflect German § 19 & § 14 UStG (JStG 2024, effective Jan 1, 2025 / 2026: €25,000 prior year net revenue, €100,000 real-time current-year ceiling, €25,000 founding-year ceiling without proration; EPC069-12 v002).

## Features

- **§ 19 UStG Threshold Monitor**:
  - Tracks prior-year revenue against **€25,000** and current-year cumulative revenue against **€100,000** (or switches to **Founding Year / Gründungsjahr** mode with a single **€25,000** cap).
  - Live preview of whether the current draft invoice would cross the real-time threshold.
  - Local invoice revenue ledger with 1-tap booking and 4.5s Undo protection.
- **§ 14 UStG Minimalist Invoice Builder & A4 Print/PDF**:
  - All mandatory § 14 Abs. 4 UStG fields, § 33 UStDV small-amount indicator (≤ €250), sequential invoice numbering, and 3 compliant § 19 UStG notice templates.
  - Optional **SEPA QR / GiroCode (EPC069-12 v002)** with ISO 7064 Mod 97-10 IBAN validation and offline vector SVG rendering.
  - Clean A4 print stylesheet (`window.print()` / Save as PDF).
- **Privacy & Offline First**:
  - Zero server uploads, zero external runtime CDNs. All state stays in `localStorage`.
  - Full standalone offline HTML (`offline.html`, `Ctrl+S` / `⌘S`).
  - Region-locked UI (`de` + `en` with safe fallback).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/de-kleinunternehmer/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Development & Verification

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/state-test.mjs
node ../webapp-kit/tools/stability-lint.mjs de-kleinunternehmer
node ../webapp-kit/tools/stability-smoke.mjs de-kleinunternehmer
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
