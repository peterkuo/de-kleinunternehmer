'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "de-kleinunternehmer",
  "revision": "1.2.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "DE",
    "jurisdiction": "Germany (BMF / § 19 UStG)",
    "taxYear": 2026,
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Bundesministerium der Finanzen (BMF) / Umsatzsteuergesetz (§ 19 Abs. 1 & Abs. 2 UStG i.d.F. JStG 2024, § 12 UStG, § 33 UStDV)",
    "officialUrl": "https://www.gesetze-im-internet.de/ustg_1980/__19.html",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Berlin",
    "sources": [
      "Gesetze im Internet (BMJ / BMF) — Umsatzsteuergesetz (UStG) § 19: Besteuerung der Kleinunternehmer (€25.000 Vorjahresumsatz / €100.000 laufendes Jahr ab 01.01.2025, Gründungsjahr €25.000 ohne Hochrechnung).",
      "Bundesministerium der Finanzen (BMF) — Jahressteuergesetz 2024 (JStG 2024): Steuerbefreiung ab 01.01.2025, sofortiger Wegfall ab dem die €100.000-Grenze überschreitenden Umsatz, Regelbesteuerung 19 % / 7 % (§ 12 UStG) und Kleinbetragsrechnung bis €250 brutto (§ 33 UStDV)."
    ],
    "exclusions": [
      "Does not model EU cross-border Kleinunternehmer special scheme (§ 19a UStG, €100,000 EU-wide threshold) or reverse-charge (§ 13b UStG) transactions.",
      "Does not model voluntary waiver of Kleinunternehmer status (§ 19 Abs. 3 UStG 5-year binding election) or input VAT (Vorsteuer) adjustment under § 15a UStG."
    ],
    "assumptions": [
      "All EUR amounts use exact integer cents (EUR 1.00 = 100 cents) with HALF_UP rounding to 2 decimal places.",
      "Under § 19 Abs. 1 UStG (JStG 2024, effective 2025-01-01 through 2026-12-31), limits are net turnover (€25,000 prior year / €100,000 current year; €25,000 in founding year without proration). Exceeding the current-year hard cap triggers immediate standard VAT (19% or 7%) starting with that crossing invoice."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "de-kleinunternehmer-ustg19-2026",
      "from": "2025-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "de2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "businessStatus",
      "type": "enum",
      "options": [
        "existing",
        "founding_year"
      ],
      "default": "existing",
      "privacy": "private",
      "required": true
    },
    {
      "id": "priorYearNetTurnoverEur",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "20000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "currentYearNetTurnoverEur",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "50000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "invoiceNetEur",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "1000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "standardVatRatePct",
      "type": "enum",
      "options": [
        "19",
        "7"
      ],
      "default": "19",
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "de2026": {
      "zero": "0",
      "one": "1",
      "bpsBase": "10000",
      "priorLimitCents": "2500000",
      "currentLimitExistingCents": "10000000",
      "currentLimitFoundingCents": "2500000",
      "smallInvoiceCapCents": "25000",
      "validBusinessStatusTable": {
        "existing": "1",
        "founding_year": "1"
      },
      "isFoundingYearTable": {
        "existing": "0",
        "founding_year": "1"
      },
      "validVatRateTable": {
        "7": "1",
        "19": "1"
      },
      "vatRateBpsTable": {
        "7": "700",
        "19": "1900"
      }
    }
  },
  "nodes": [
    {
      "id": "businessStatusValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validBusinessStatusTable",
        "$in.businessStatus"
      ],
      "errorField": "businessStatus"
    },
    {
      "id": "guardBusinessStatus",
      "op": "round.clamp",
      "args": [
        "$n.businessStatusValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "businessStatus"
    },
    {
      "id": "guardPrior",
      "op": "round.clamp",
      "args": [
        "$in.priorYearNetTurnoverEur"
      ],
      "hardMin": "0",
      "hardMax": "100000000",
      "errorField": "priorYearNetTurnoverEur"
    },
    {
      "id": "guardCurrent",
      "op": "round.clamp",
      "args": [
        "$in.currentYearNetTurnoverEur"
      ],
      "hardMin": "0",
      "hardMax": "100000000",
      "errorField": "currentYearNetTurnoverEur"
    },
    {
      "id": "guardInvoiceNet",
      "op": "round.clamp",
      "args": [
        "$in.invoiceNetEur"
      ],
      "hardMin": "0",
      "hardMax": "100000000",
      "errorField": "invoiceNetEur"
    },
    {
      "id": "vatRateValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validVatRateTable",
        "$in.standardVatRatePct"
      ],
      "errorField": "standardVatRatePct"
    },
    {
      "id": "guardVatRate",
      "op": "round.clamp",
      "args": [
        "$n.vatRateValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "standardVatRatePct"
    },
    {
      "id": "isFoundingFlag",
      "op": "lookup.exact",
      "args": [
        "$p.isFoundingYearTable",
        "$in.businessStatus"
      ],
      "requires": [
        "$n.guardBusinessStatus"
      ]
    },
    {
      "id": "isFoundingYear",
      "op": "logic.eq",
      "args": [
        "$n.isFoundingFlag",
        "$p.one"
      ]
    },
    {
      "id": "zeroVal",
      "op": "math.add",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "currentLimitFoundingVal",
      "op": "math.add",
      "args": [
        "$p.currentLimitFoundingCents",
        "$p.zero"
      ]
    },
    {
      "id": "currentLimitExistingVal",
      "op": "math.add",
      "args": [
        "$p.currentLimitExistingCents",
        "$p.zero"
      ]
    },
    {
      "id": "currentLimitEur",
      "op": "logic.if",
      "args": [
        "$n.isFoundingYear",
        "$n.currentLimitFoundingVal",
        "$n.currentLimitExistingVal"
      ]
    },
    {
      "id": "priorWithinLimit",
      "op": "logic.lte",
      "args": [
        "$in.priorYearNetTurnoverEur",
        "$p.priorLimitCents"
      ],
      "requires": [
        "$n.guardPrior"
      ]
    },
    {
      "id": "priorEligible",
      "op": "logic.if",
      "args": [
        "$n.isFoundingYear",
        {
          "literal": true
        },
        "$n.priorWithinLimit"
      ],
      "requires": [
        "$n.guardPrior"
      ]
    },
    {
      "id": "currentEligible",
      "op": "logic.lte",
      "args": [
        "$in.currentYearNetTurnoverEur",
        "$n.currentLimitEur"
      ],
      "requires": [
        "$n.guardCurrent"
      ]
    },
    {
      "id": "kleinunternehmerEligible",
      "op": "logic.and",
      "args": [
        "$n.priorEligible",
        "$n.currentEligible"
      ]
    },
    {
      "id": "projectedCurrentYearEur",
      "op": "math.add",
      "args": [
        "$in.currentYearNetTurnoverEur",
        "$in.invoiceNetEur"
      ],
      "requires": [
        "$n.guardCurrent",
        "$n.guardInvoiceNet"
      ]
    },
    {
      "id": "hasPositiveInvoice",
      "op": "logic.gt",
      "args": [
        "$in.invoiceNetEur",
        "$p.zero"
      ],
      "requires": [
        "$n.guardInvoiceNet"
      ]
    },
    {
      "id": "projectedExceedsCap",
      "op": "logic.gt",
      "args": [
        "$n.projectedCurrentYearEur",
        "$n.currentLimitEur"
      ]
    },
    {
      "id": "invoiceCrossesCap",
      "op": "logic.and",
      "args": [
        "$n.kleinunternehmerEligible",
        "$n.hasPositiveInvoice",
        "$n.projectedExceedsCap"
      ]
    },
    {
      "id": "notCrossesCap",
      "op": "logic.not",
      "args": [
        "$n.invoiceCrossesCap"
      ]
    },
    {
      "id": "invoiceVatExempt",
      "op": "logic.and",
      "args": [
        "$n.kleinunternehmerEligible",
        "$n.notCrossesCap"
      ]
    },
    {
      "id": "selectedVatRateBpsRaw",
      "op": "lookup.exact",
      "args": [
        "$p.vatRateBpsTable",
        "$in.standardVatRatePct"
      ],
      "requires": [
        "$n.guardVatRate"
      ]
    },
    {
      "id": "selectedVatRateBps",
      "op": "math.add",
      "args": [
        "$n.selectedVatRateBpsRaw",
        "$p.zero"
      ]
    },
    {
      "id": "appliedVatRateBps",
      "op": "logic.if",
      "args": [
        "$n.invoiceVatExempt",
        "$n.zeroVal",
        "$n.selectedVatRateBps"
      ]
    },
    {
      "id": "invoiceVatEur",
      "op": "math.mulDivRound",
      "args": [
        "$in.invoiceNetEur",
        "$n.appliedVatRateBps",
        "$p.bpsBase"
      ],
      "rounding": "HALF_UP",
      "requires": [
        "$n.guardInvoiceNet"
      ]
    },
    {
      "id": "invoiceGrossEur",
      "op": "math.add",
      "args": [
        "$in.invoiceNetEur",
        "$n.invoiceVatEur"
      ]
    },
    {
      "id": "rawHeadroomBefore",
      "op": "math.sub",
      "args": [
        "$n.currentLimitEur",
        "$in.currentYearNetTurnoverEur"
      ],
      "requires": [
        "$n.guardCurrent"
      ]
    },
    {
      "id": "clampedHeadroomBefore",
      "op": "math.max",
      "args": [
        "$n.rawHeadroomBefore",
        "$p.zero"
      ]
    },
    {
      "id": "remainingHeadroomEur",
      "op": "logic.if",
      "args": [
        "$n.kleinunternehmerEligible",
        "$n.clampedHeadroomBefore",
        "$n.zeroVal"
      ]
    },
    {
      "id": "rawHeadroomAfter",
      "op": "math.sub",
      "args": [
        "$n.currentLimitEur",
        "$n.projectedCurrentYearEur"
      ]
    },
    {
      "id": "clampedHeadroomAfter",
      "op": "math.max",
      "args": [
        "$n.rawHeadroomAfter",
        "$p.zero"
      ]
    },
    {
      "id": "projectedHeadroomEur",
      "op": "logic.if",
      "args": [
        "$n.invoiceVatExempt",
        "$n.clampedHeadroomAfter",
        "$n.zeroVal"
      ]
    },
    {
      "id": "grossPositive",
      "op": "logic.gt",
      "args": [
        "$n.invoiceGrossEur",
        "$p.zero"
      ]
    },
    {
      "id": "grossWithinSmallCap",
      "op": "logic.lte",
      "args": [
        "$n.invoiceGrossEur",
        "$p.smallInvoiceCapCents"
      ]
    },
    {
      "id": "smallInvoiceEligible",
      "op": "logic.and",
      "args": [
        "$n.grossPositive",
        "$n.grossWithinSmallCap"
      ]
    }
  ],
  "outputs": [
    {
      "id": "invoiceGrossEur",
      "ref": "$n.invoiceGrossEur",
      "type": "money",
      "primary": true
    },
    {
      "id": "invoiceVatEur",
      "ref": "$n.invoiceVatEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "remainingHeadroomEur",
      "ref": "$n.remainingHeadroomEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "projectedHeadroomEur",
      "ref": "$n.projectedHeadroomEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "projectedCurrentYearEur",
      "ref": "$n.projectedCurrentYearEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "currentLimitEur",
      "ref": "$n.currentLimitEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "appliedVatRateBps",
      "ref": "$n.appliedVatRateBps",
      "type": "integer",
      "primary": false
    },
    {
      "id": "kleinunternehmerEligible",
      "ref": "$n.kleinunternehmerEligible",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "invoiceCrossesCap",
      "ref": "$n.invoiceCrossesCap",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "invoiceVatExempt",
      "ref": "$n.invoiceVatExempt",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "smallInvoiceEligible",
      "ref": "$n.smallInvoiceEligible",
      "type": "boolean",
      "primary": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
