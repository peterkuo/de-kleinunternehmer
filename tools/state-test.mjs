import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const core = require('../app.js');
const QrEncode = (() => {
  const { readFileSync } = require('node:fs');
  const { runInNewContext } = require('node:vm');
  const sandbox = { TextEncoder };
  runInNewContext(readFileSync(new URL('../qr.js', import.meta.url), 'utf8') + '; __qr = QrEncode;', sandbox);
  return sandbox.__qr;
})();

// 1. State initialization & corrupt-input recovery
const empty = core.defaultState();
assert.equal(empty.schemaVersion, 1);
assert.equal(core.evaluateThresholds(empty).status, 'active');

for (const bad of [null, undefined, 'bad', 123, [], { priorRevenueCents: -999, ledger: 'bad', invoice: { items: 'none', noticeIndex: 99 } }]) {
  const healed = core.sanitizeState(bad);
  assert.equal(healed.schemaVersion, 1);
  assert.ok(healed.priorRevenueCents >= 0);
  assert.ok(Array.isArray(healed.ledger));
  assert.ok(Array.isArray(healed.invoice.items) && healed.invoice.items.length >= 1);
  assert.ok(healed.invoice.noticeIndex >= 0 && healed.invoice.noticeIndex < core.NOTICE_TEXTS.length);
}

// 2. Round-trip serialization invariant
const sample = core.defaultState();
sample.priorRevenueCents = 2499999;
sample.baseRevenueCents = 9000000;
sample.ledger.push({ id: 'a1', number: '2026-001', date: '2026-05-01', recipient: 'Test GmbH', amountCents: 500000 });
sample.invoice.items = [{ desc: 'Design', qty: 2.5, unit: 'Std.', priceCents: 12000 }];
sample.sepa.iban = 'de89 3704 0044 0532 0130 00';
const roundTrip = core.sanitizeState(JSON.parse(JSON.stringify(sample)));
assert.equal(roundTrip.sepa.iban, 'DE89370400440532013000');
assert.equal(core.calculateItemsTotalCents(roundTrip.invoice.items), 30000);
assert.equal(core.evaluateThresholds(roundTrip).currentTotalCents, 9500000);
assert.equal(core.evaluateThresholds(roundTrip).projectedTotalCents, 9530000);
assert.equal(core.evaluateThresholds(roundTrip).status, 'near');

// 3. Exact boundary transitions (25k / 100k / startup 25k)
const boundary = core.defaultState();
boundary.priorRevenueCents = 2500000;
assert.equal(core.evaluateThresholds(boundary).priorExceeded, false);
boundary.priorRevenueCents = 2500001;
assert.equal(core.evaluateThresholds(boundary).priorExceeded, true);
assert.equal(core.evaluateThresholds(boundary).status, 'exceeded');

boundary.startup = true; // Gründungsjahr ignores prior revenue and caps current year at 25k
boundary.baseRevenueCents = 2500000;
boundary.invoice.items = [{ desc: 'Item', qty: 1, unit: 'Stk.', priceCents: 1 }];
const evStartup = core.evaluateThresholds(boundary);
assert.equal(evStartup.priorExceeded, false);
assert.equal(evStartup.draftCrosses, true);
assert.equal(evStartup.status, 'exceeded');

// 4. Euro parser edge cases (German comma vs dot)
assert.equal(core.parseEuroCents('1.234,56 €'), 123456);
assert.equal(core.parseEuroCents('1,234.56'), 123456);
assert.equal(core.parseEuroCents('25000'), 2500000);
assert.equal(core.parseEuroCents('-50'), 0);

// 5. Invoice numbering increment
assert.equal(core.incrementInvoiceNumber('2026-009'), '2026-010');
assert.equal(core.incrementInvoiceNumber('RE-99'), 'RE-100');

// 6. IBAN + EPC069-12 + QR encoder matrix test
assert.equal(core.validateIban('DE89 3704 0044 0532 0130 00').valid, true);
assert.equal(core.validateIban('DE00 3704 0044 0532 0130 00').valid, false);
const epc = core.buildEpcPayload({
  bic: '',
  holder: 'Max Mustermann',
  iban: 'DE89370400440532013000',
  totalCents: 25000,
  remittance: 'Rechnung 2026-001'
});
assert.ok(epc);
const qrMatrix = QrEncode(epc, 'raw', { ecc: 'medium', border: 4 });
assert.ok(Array.isArray(qrMatrix) && qrMatrix.length >= 29 && qrMatrix.length === qrMatrix[0].length);

console.log('PASS state-test: 6/6 invariants & domain checks passed');
