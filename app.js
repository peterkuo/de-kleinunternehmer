'use strict';

(() => {
  const PRIOR_LIMIT_CENTS = 2500000;          // 25.000,00 EUR (§ 19 Abs. 1 UStG, 2025+)
  const CURRENT_LIMIT_EXISTING_CENTS = 10000000; // 100.000,00 EUR (§ 19 Abs. 1 UStG, 2025+)
  const CURRENT_LIMIT_STARTUP_CENTS = 2500000;   // 25.000,00 EUR (Gründungsjahr, 2025+)
  const SMALL_INVOICE_LIMIT_CENTS = 25000;    // 250,00 EUR (§ 33 UStDV Kleinbetragsrechnung)
  const NEAR_RATIO = 0.8;

  const STORAGE_KEY = 'de-kleinunternehmer.state.v1';
  const LANG_KEY = 'de-kleinunternehmer.language';
  const SCHEMA_VERSION = 1;

  const NOTICE_TEXTS = [
    'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.',
    'Als Kleinunternehmer im Sinne von § 19 Abs. 1 UStG wird keine Umsatzsteuer berechnet.',
    'Kein Ausweis von Umsatzsteuer, da Kleinunternehmer gemäß § 19 UStG.'
  ];

  const todayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  function defaultState() {
    const today = todayISO();
    const year = today.slice(0, 4);
    return {
      schemaVersion: SCHEMA_VERSION,
      startup: false,
      priorRevenueCents: 0,
      baseRevenueCents: 0,
      ledger: [],
      sender: {
        name: '',
        street: '',
        city: '',
        taxId: ''
      },
      invoice: {
        recipientName: '',
        recipientStreet: '',
        recipientCity: '',
        number: `${year}-001`,
        date: today,
        serviceDate: today,
        terms: '14 Tage netto',
        noticeIndex: 0,
        items: [{ desc: 'Beratung / Dienstleistung', qty: 1, unit: 'Pauschal', priceCents: 0 }]
      },
      sepa: {
        enabled: true,
        holder: '',
        iban: '',
        bic: '',
        ref: ''
      }
    };
  }

  function parseEuroCents(raw) {
    if (typeof raw === 'number') {
      if (!Number.isFinite(raw) || raw < 0) return 0;
      return Math.min(99999999999, Math.round(raw * 100));
    }
    const cleaned = String(raw ?? '').replace(/[€\s]/g, '').trim();
    if (!cleaned) return 0;
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    let normalized = cleaned;
    if (lastComma > lastDot) {
      normalized = cleaned.replaceAll('.', '').replace(',', '.');
    } else if (lastDot > lastComma) {
      normalized = cleaned.replaceAll(',', '');
    } else {
      normalized = cleaned.replace(',', '.');
    }
    const val = Number.parseFloat(normalized);
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(99999999999, Math.round(val * 100));
  }

  function parseQty(raw) {
    const cleaned = String(raw ?? '').trim().replace(',', '.');
    const val = Number.parseFloat(cleaned);
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(100000, Math.round(val * 100) / 100);
  }

  function formatEuro(cents, lang = 'de') {
    const num = (Math.round(cents) / 100);
    try {
      return new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-IE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(num) + ' €';
    } catch {
      return num.toFixed(2).replace('.', ',') + ' €';
    }
  }

  function formatInputEuro(cents) {
    if (!cents) return '';
    return (cents / 100).toFixed(2).replace('.', ',');
  }

  function formatGermanDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').trim());
    if (!m) return String(iso ?? '');
    return `${m[3]}.${m[2]}.${m[1]}`;
  }

  function normalizeIban(raw) {
    return String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 34);
  }

  function formatIbanDisplay(iban) {
    return normalizeIban(iban).replace(/(.{4})/g, '$1 ').trim();
  }

  function validateIban(raw) {
    const iban = normalizeIban(raw);
    if (!iban) return { status: 'empty', valid: false, iban: '' };
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) {
      return { status: 'invalid', valid: false, iban };
    }
    if (iban.startsWith('DE') && iban.length !== 22) {
      return { status: 'invalid', valid: false, iban };
    }
    const rearranged = iban.slice(4) + iban.slice(0, 4);
    let rem = 0;
    for (let i = 0; i < rearranged.length; i++) {
      const code = rearranged.charCodeAt(i);
      if (code >= 48 && code <= 57) {
        rem = (rem * 10 + (code - 48)) % 97;
      } else {
        const val = code - 55;
        rem = (rem * 100 + val) % 97;
      }
    }
    return { status: rem === 1 ? 'valid' : 'invalid', valid: rem === 1, iban };
  }

  function cleanSingleLine(str, maxLen) {
    return String(str ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
  }

  function buildEpcPayload({ bic, holder, iban, totalCents, remittance }) {
    const ibanCheck = validateIban(iban);
    const cleanHolder = cleanSingleLine(holder, 70);
    if (!ibanCheck.valid || !cleanHolder) return null;
    const cleanBic = cleanSingleLine(bic, 11).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const amountLine = totalCents > 0 ? `EUR${(totalCents / 100).toFixed(2)}` : '';
    const cleanRem = cleanSingleLine(remittance, 140);
    // EPC069-12 v002: Line 10 (Structured Ref) is empty when Line 11 (Unstructured Remittance) is used.
    return [
      'BCD',
      '002',
      '1',
      'SCT',
      cleanBic,
      cleanHolder,
      ibanCheck.iban,
      amountLine,
      '',
      '',
      cleanRem
    ].join('\n');
  }

  function calculateItemsTotalCents(items) {
    if (!Array.isArray(items)) return 0;
    return items.reduce((sum, item) => {
      const qty = parseQty(item?.qty ?? 0);
      const priceCents = Math.max(0, Math.round(Number(item?.priceCents) || 0));
      return sum + Math.round(qty * priceCents);
    }, 0);
  }

  function evaluateThresholds(state) {
    const currentLimitCents = state.startup ? CURRENT_LIMIT_STARTUP_CENTS : CURRENT_LIMIT_EXISTING_CENTS;
    const ledgerSumCents = state.ledger.reduce((sum, e) => sum + Math.max(0, Math.round(e.amountCents || 0)), 0);
    const currentTotalCents = state.baseRevenueCents + ledgerSumCents;
    const draftTotalCents = calculateItemsTotalCents(state.invoice.items);
    const projectedTotalCents = currentTotalCents + draftTotalCents;

    const priorExceeded = !state.startup && state.priorRevenueCents > PRIOR_LIMIT_CENTS;
    const currentExceeded = currentTotalCents > currentLimitCents;
    const draftCrosses = !priorExceeded && !currentExceeded && draftTotalCents > 0 && projectedTotalCents > currentLimitCents;
    const priorNear = !state.startup && state.priorRevenueCents >= PRIOR_LIMIT_CENTS * NEAR_RATIO;
    const currentNear = currentTotalCents >= currentLimitCents * NEAR_RATIO;

    let status = 'active';
    if (priorExceeded || currentExceeded || draftCrosses) status = 'exceeded';
    else if (priorNear || currentNear) status = 'near';

    return {
      priorLimitCents: PRIOR_LIMIT_CENTS,
      currentLimitCents,
      ledgerSumCents,
      currentTotalCents,
      draftTotalCents,
      projectedTotalCents,
      priorExceeded,
      currentExceeded,
      draftCrosses,
      status
    };
  }

  function incrementInvoiceNumber(nr) {
    const s = String(nr ?? '').trim();
    const m = /^(.*?)(\d+)$/.exec(s);
    if (!m) return s ? s + '-2' : `${todayISO().slice(0, 4)}-001`;
    const next = String(Number(m[2]) + 1).padStart(m[2].length, '0');
    return m[1] + next;
  }

  function sanitizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
    base.startup = Boolean(raw.startup);
    base.priorRevenueCents = Math.max(0, Math.round(Number(raw.priorRevenueCents) || 0));
    base.baseRevenueCents = Math.max(0, Math.round(Number(raw.baseRevenueCents) || 0));
    if (Array.isArray(raw.ledger)) {
      base.ledger = raw.ledger
        .filter(e => e && typeof e === 'object')
        .slice(0, 200)
        .map(e => ({
          id: String(e.id || Math.random().toString(36).slice(2, 10)),
          number: cleanSingleLine(e.number || '—', 40),
          date: cleanSingleLine(e.date || todayISO(), 20),
          recipient: cleanSingleLine(e.recipient || '', 80),
          amountCents: Math.max(0, Math.round(Number(e.amountCents) || 0))
        }));
    }
    if (raw.sender && typeof raw.sender === 'object') {
      base.sender.name = String(raw.sender.name ?? '').slice(0, 120);
      base.sender.street = String(raw.sender.street ?? '').slice(0, 120);
      base.sender.city = String(raw.sender.city ?? '').slice(0, 120);
      base.sender.taxId = String(raw.sender.taxId ?? '').slice(0, 60);
    }
    if (raw.invoice && typeof raw.invoice === 'object') {
      base.invoice.recipientName = String(raw.invoice.recipientName ?? '').slice(0, 120);
      base.invoice.recipientStreet = String(raw.invoice.recipientStreet ?? '').slice(0, 120);
      base.invoice.recipientCity = String(raw.invoice.recipientCity ?? '').slice(0, 120);
      base.invoice.number = String(raw.invoice.number ?? base.invoice.number).slice(0, 50);
      base.invoice.date = String(raw.invoice.date ?? base.invoice.date).slice(0, 20);
      base.invoice.serviceDate = String(raw.invoice.serviceDate ?? base.invoice.serviceDate).slice(0, 40);
      base.invoice.terms = String(raw.invoice.terms ?? base.invoice.terms).slice(0, 80);
      const idx = Number(raw.invoice.noticeIndex);
      base.invoice.noticeIndex = Number.isInteger(idx) && idx >= 0 && idx < NOTICE_TEXTS.length ? idx : 0;
      if (Array.isArray(raw.invoice.items) && raw.invoice.items.length) {
        base.invoice.items = raw.invoice.items.slice(0, 30).map(it => ({
          desc: String(it?.desc ?? '').slice(0, 160),
          qty: parseQty(it?.qty ?? 1),
          unit: String(it?.unit ?? 'Stk.').slice(0, 24),
          priceCents: Math.max(0, Math.round(Number(it?.priceCents) || 0))
        }));
      }
    }
    if (raw.sepa && typeof raw.sepa === 'object') {
      base.sepa.enabled = Boolean(raw.sepa.enabled);
      base.sepa.holder = String(raw.sepa.holder ?? '').slice(0, 70);
      base.sepa.iban = normalizeIban(raw.sepa.iban);
      base.sepa.bic = cleanSingleLine(raw.sepa.bic, 11).toUpperCase();
      base.sepa.ref = String(raw.sepa.ref ?? '').slice(0, 140);
    }
    return base;
  }

  // Expose pure domain helpers for automated tests (state-test.mjs / Node)
  const core = {
    PRIOR_LIMIT_CENTS,
    CURRENT_LIMIT_EXISTING_CENTS,
    CURRENT_LIMIT_STARTUP_CENTS,
    NOTICE_TEXTS,
    defaultState,
    sanitizeState,
    parseEuroCents,
    parseQty,
    formatEuro,
    validateIban,
    buildEpcPayload,
    calculateItemsTotalCents,
    evaluateThresholds,
    incrementInvoiceNumber
  };

  if (typeof module !== 'undefined' && typeof document === 'undefined') {
    module.exports = core;
    return;
  }
  if (typeof window !== 'undefined') {
    window.__deKlein = core;
  }

  // Browser UI Controller
  const el = id => document.getElementById(id);

  // Global error escape hatch
  const fatalBanner = el('fatalBanner');
  function showFatal() {
    if (fatalBanner) fatalBanner.hidden = false;
  }
  window.addEventListener('error', showFatal);
  window.addEventListener('unhandledrejection', showFatal);
  el('fatalRecoverBtn')?.addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(LANG_KEY); } catch {}
    state = defaultState();
    choice = undefined;
    syncFormInputs();
    translate();
    if (fatalBanner) fatalBanner.hidden = true;
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return sanitizeState(JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch { /* ignore private mode / quota errors */ }
  }

  let state = loadState();
  let activeTab = 'thresholds';
  let toastTimer = 0;
  let undoCallback = null;

  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  function showToast(message, options = {}) {
    if (!toast || !toastText) return;
    const durationMs = options.durationMs ?? (options.onUndo ? 4500 : 1800);
    clearTimeout(toastTimer);
    undoCallback = typeof options.onUndo === 'function' ? options.onUndo : null;
    toastText.textContent = String(message ?? '');
    if (toastUndo) toastUndo.hidden = !undoCallback;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      undoCallback = null;
      if (toastUndo) toastUndo.hidden = true;
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, durationMs);
  }

  toastUndo?.addEventListener('click', () => {
    if (!undoCallback) return;
    const fn = undoCallback;
    undoCallback = null;
    clearTimeout(toastTimer);
    toast.classList.remove('show');
    if (toastUndo) toastUndo.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
    fn();
  });

  // Language setup
  const language = el('language');
  const dialog = document.querySelector('dialog');
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
  el('version').textContent = RELEASE + ' · Beta';
  const activeVersionEl = el('activeVersion');
  if (activeVersionEl) activeVersionEl.textContent = RELEASE + ' · Beta';

  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function t() {
    return messages[currentLang()] || messages.en;
  }

  function translate() {
    const code = currentLang();
    const dict = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    language.options[0].textContent = dict.auto;
    language.value = choice || 'auto';
    el('language').setAttribute('aria-label', dict.language);
    el('help').setAttribute('aria-label', dict.help);
    el('close').setAttribute('aria-label', dict.close);
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (Object.hasOwn(dict, key)) node.textContent = dict[key];
    }
    for (const node of document.querySelectorAll('[data-text-html]')) {
      const key = node.dataset.textHtml;
      if (Object.hasOwn(dict, key)) node.textContent = '';
      if (Object.hasOwn(dict, key)) {
        const parsed = new DOMParser().parseFromString(dict[key], 'text/html');
        node.replaceChildren(...parsed.body.childNodes);
      }
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'de-kleinunternehmer', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    render();
  }

  language.addEventListener('change', () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  });
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').addEventListener('click', () => dialog.showModal());
  document.addEventListener('keydown', e => {
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !dialog.open) {
        e.preventDefault();
        dialog.showModal();
      }
    }
  });

  // Safe update guard for site.js
  window.isSafeToReload = () => {
    const tag = document.activeElement?.tagName;
    return tag !== 'INPUT' && tag !== 'TEXTAREA';
  };

  // Share tool button inside ? (R053 privacy-safe: never includes invoice/IBAN data)
  el('shareBtn')?.addEventListener('click', async () => {
    const dict = t();
    const shareUrl = 'https://peterkuo.github.io/de-kleinunternehmer/';
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: dict.appTitle, text: dict.shareSummary, url: shareUrl });
        showToast(dict.shareDone);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${dict.shareSummary}\n${shareUrl}`);
      showToast(dict.shareCopied);
    } catch {
      showToast(dict.shareFailed);
    }
  });

  // Mobile Tab Navigation
  const tabs = [
    { id: 'tabThresholds', panel: 'panelThresholds', key: 'thresholds' },
    { id: 'tabInvoice', panel: 'panelInvoice', key: 'invoice' },
    { id: 'tabPreview', panel: 'panelPreview', key: 'preview' }
  ];

  function setTab(key) {
    activeTab = key;
    for (const item of tabs) {
      const selected = item.key === key;
      el(item.id)?.setAttribute('aria-selected', selected ? 'true' : 'false');
      el(item.panel)?.classList.toggle('is-active', selected);
    }
  }
  for (const item of tabs) {
    el(item.id)?.addEventListener('click', () => setTab(item.key));
  }

  // Mode toggle
  el('modeExisting').addEventListener('click', () => {
    state.startup = false;
    saveState(state);
    render();
  });
  el('modeStartup').addEventListener('click', () => {
    state.startup = true;
    saveState(state);
    render();
  });

  // Threshold numeric inputs
  function wireCurrencyInput(id, getter, setter) {
    const input = el(id);
    input.value = formatInputEuro(getter());
    input.addEventListener('input', () => {
      setter(parseEuroCents(input.value));
      saveState(state);
      renderComputed();
    });
    input.addEventListener('blur', () => {
      input.value = formatInputEuro(getter());
    });
  }

  wireCurrencyInput('priorRevenue', () => state.priorRevenueCents, v => { state.priorRevenueCents = v; });
  wireCurrencyInput('baseRevenue', () => state.baseRevenueCents, v => { state.baseRevenueCents = v; });

  // Create invoice CTA
  el('createInvoiceCta').addEventListener('click', () => {
    if (window.matchMedia('(max-width: 959px)').matches) {
      setTab('invoice');
    } else {
      el('panelInvoice').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    el('senderName')?.focus({ preventScroll: true });
  });

  // Load sample data
  el('loadSampleBtn').addEventListener('click', () => {
    const today = todayISO();
    const year = today.slice(0, 4);
    state = sanitizeState({
      schemaVersion: SCHEMA_VERSION,
      startup: false,
      priorRevenueCents: 1840000,
      baseRevenueCents: 3120000,
      ledger: [
        { id: 'smp1', number: `${year}-007`, date: `${year}-02-14`, recipient: 'Studio Nord GmbH', amountCents: 480000 },
        { id: 'smp2', number: `${year}-008`, date: `${year}-03-03`, recipient: 'Kulturwerk e.V.', amountCents: 650000 }
      ],
      sender: {
        name: 'Lena Weber · Grafik & Webdesign',
        street: 'Kastanienallee 42',
        city: '10119 Berlin',
        taxId: '14/582/03917'
      },
      invoice: {
        recipientName: 'Muster Agentur GmbH',
        recipientStreet: 'Friedrichstraße 110',
        recipientCity: '10117 Berlin',
        number: `${year}-009`,
        date: today,
        serviceDate: today,
        terms: '14 Tage netto',
        noticeIndex: 0,
        items: [
          { desc: 'Konzeption & UI-Design (Workshop-Website)', qty: 1, unit: 'Pauschal', priceCents: 145000 },
          { desc: 'Responsive Umsetzung & Barrierefreiheits-Check', qty: 6, unit: 'Std.', priceCents: 9500 }
        ]
      },
      sepa: {
        enabled: true,
        holder: 'Lena Weber',
        iban: 'DE89370400440532013000',
        bic: 'COBADEFFXXX',
        ref: ''
      }
    });
    saveState(state);
    syncFormInputs();
    render();
    showToast(t().sampleLoaded);
  });

  // Clear ledger with Undo (R099)
  el('clearLedgerBtn').addEventListener('click', () => {
    if (!state.ledger.length) return;
    const prev = state.ledger.slice();
    state.ledger = [];
    saveState(state);
    render();
    showToast(t().ledgerCleared, {
      onUndo: () => {
        state.ledger = prev;
        saveState(state);
        render();
        showToast(t().restored);
      }
    });
  });

  // Reset all data
  el('resetAllBtn').addEventListener('click', () => {
    const prev = sanitizeState(state);
    state = defaultState();
    saveState(state);
    syncFormInputs();
    render();
    showToast(t().resetDone, {
      onUndo: () => {
        state = prev;
        saveState(state);
        syncFormInputs();
        render();
        showToast(t().restored);
      }
    });
  });

  // Invoice form fields
  const fieldBindings = [
    ['senderName', () => state.sender.name, v => { state.sender.name = v; }],
    ['senderStreet', () => state.sender.street, v => { state.sender.street = v; }],
    ['senderCity', () => state.sender.city, v => { state.sender.city = v; }],
    ['senderTaxId', () => state.sender.taxId, v => { state.sender.taxId = v; }],
    ['recipientName', () => state.invoice.recipientName, v => { state.invoice.recipientName = v; }],
    ['recipientStreet', () => state.invoice.recipientStreet, v => { state.invoice.recipientStreet = v; }],
    ['recipientCity', () => state.invoice.recipientCity, v => { state.invoice.recipientCity = v; }],
    ['invNumber', () => state.invoice.number, v => { state.invoice.number = v; }],
    ['invDate', () => state.invoice.date, v => { state.invoice.date = v; }],
    ['invServiceDate', () => state.invoice.serviceDate, v => { state.invoice.serviceDate = v; }],
    ['invTerms', () => state.invoice.terms, v => { state.invoice.terms = v; }],
    ['sepaHolder', () => state.sepa.holder, v => { state.sepa.holder = v; }],
    ['sepaIban', () => state.sepa.iban, v => { state.sepa.iban = normalizeIban(v); }],
    ['sepaBic', () => state.sepa.bic, v => { state.sepa.bic = cleanSingleLine(v, 11).toUpperCase(); }],
    ['sepaRef', () => state.sepa.ref, v => { state.sepa.ref = v; }]
  ];

  for (const [id, getter, setter] of fieldBindings) {
    const input = el(id);
    if (!input) continue;
    input.addEventListener('input', () => {
      setter(input.value);
      saveState(state);
      renderComputed();
    });
  }

  el('invNoticePreset').addEventListener('change', e => {
    const idx = Number(e.target.value);
    state.invoice.noticeIndex = Number.isInteger(idx) && idx >= 0 && idx < NOTICE_TEXTS.length ? idx : 0;
    saveState(state);
    renderComputed();
  });

  el('sepaEnabled').addEventListener('change', e => {
    state.sepa.enabled = Boolean(e.target.checked);
    saveState(state);
    renderComputed();
  });

  el('addItemBtn').addEventListener('click', () => {
    if (state.invoice.items.length >= 30) return;
    state.invoice.items.push({ desc: '', qty: 1, unit: 'Std.', priceCents: 0 });
    saveState(state);
    renderItemsEditor();
    renderComputed();
  });

  // Preview actions
  el('printBtn').addEventListener('click', () => {
    showToast(t().printToast);
    if (typeof window.print === 'function') {
      try { window.print(); } catch {}
    }
  });

  el('bookBtn').addEventListener('click', () => {
    const dict = t();
    const amountCents = calculateItemsTotalCents(state.invoice.items);
    if (amountCents <= 0) {
      showToast(dict.bookZeroError);
      return;
    }
    const prevLedger = state.ledger.slice();
    const prevNumber = state.invoice.number;
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      number: cleanSingleLine(state.invoice.number || '—', 40),
      date: state.invoice.date || todayISO(),
      recipient: cleanSingleLine(state.invoice.recipientName || '—', 80),
      amountCents
    };
    state.ledger.unshift(entry);
    state.invoice.number = incrementInvoiceNumber(state.invoice.number);
    saveState(state);
    syncFormInputs();
    render();
    showToast(
      dict.bookedToast.replace('{nr}', entry.number).replace('{amount}', formatEuro(amountCents, currentLang())),
      {
        onUndo: () => {
          state.ledger = prevLedger;
          state.invoice.number = prevNumber;
          saveState(state);
          syncFormInputs();
          render();
          showToast(t().restored);
        }
      }
    );
  });

  el('copyNoticeBtn').addEventListener('click', async () => {
    const notice = NOTICE_TEXTS[state.invoice.noticeIndex] || NOTICE_TEXTS[0];
    try {
      await navigator.clipboard.writeText(notice);
      showToast(t().noticeCopied);
    } catch {
      showToast(t().shareFailed);
    }
  });

  function syncFormInputs() {
    el('priorRevenue').value = formatInputEuro(state.priorRevenueCents);
    el('baseRevenue').value = formatInputEuro(state.baseRevenueCents);
    for (const [id, getter] of fieldBindings) {
      const node = el(id);
      if (node) node.value = id === 'sepaIban' ? formatIbanDisplay(getter()) : getter();
    }
    el('invNoticePreset').value = String(state.invoice.noticeIndex);
    el('sepaEnabled').checked = state.sepa.enabled;
  }

  function renderItemsEditor() {
    const container = el('itemsList');
    const dict = t();
    container.replaceChildren();
    state.invoice.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'item-row';

      const descField = document.createElement('label');
      descField.className = 'field';
      const descLbl = document.createElement('span');
      descLbl.textContent = dict.itemDesc;
      const descIn = document.createElement('input');
      descIn.type = 'text';
      descIn.value = item.desc;
      descIn.addEventListener('input', () => {
        item.desc = descIn.value.slice(0, 160);
        saveState(state);
        renderPreview();
      });
      descField.append(descLbl, descIn);

      const sub = document.createElement('div');
      sub.className = 'item-sub';

      const qtyField = document.createElement('label');
      qtyField.className = 'field';
      const qtyLbl = document.createElement('span');
      qtyLbl.textContent = dict.itemQty;
      const qtyIn = document.createElement('input');
      qtyIn.type = 'text';
      qtyIn.inputMode = 'decimal';
      qtyIn.dir = 'ltr';
      qtyIn.value = String(item.qty).replace('.', ',');
      qtyIn.addEventListener('input', () => {
        item.qty = parseQty(qtyIn.value);
        saveState(state);
        renderComputed();
      });
      qtyField.append(qtyLbl, qtyIn);

      const unitField = document.createElement('label');
      unitField.className = 'field';
      const unitLbl = document.createElement('span');
      unitLbl.textContent = dict.itemUnit;
      const unitIn = document.createElement('input');
      unitIn.type = 'text';
      unitIn.value = item.unit;
      unitIn.addEventListener('input', () => {
        item.unit = unitIn.value.slice(0, 24);
        saveState(state);
        renderPreview();
      });
      unitField.append(unitLbl, unitIn);

      const priceField = document.createElement('label');
      priceField.className = 'field';
      const priceLbl = document.createElement('span');
      priceLbl.textContent = dict.itemPrice;
      const priceIn = document.createElement('input');
      priceIn.type = 'text';
      priceIn.inputMode = 'decimal';
      priceIn.dir = 'ltr';
      priceIn.value = formatInputEuro(item.priceCents);
      priceIn.addEventListener('input', () => {
        item.priceCents = parseEuroCents(priceIn.value);
        saveState(state);
        renderComputed();
      });
      priceIn.addEventListener('blur', () => {
        priceIn.value = formatInputEuro(item.priceCents);
      });
      priceField.append(priceLbl, priceIn);

      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'item-remove';
      rmBtn.textContent = '×';
      rmBtn.setAttribute('aria-label', dict.removeItem);
      rmBtn.disabled = state.invoice.items.length <= 1;
      rmBtn.addEventListener('click', () => {
        if (state.invoice.items.length <= 1) return;
        state.invoice.items.splice(idx, 1);
        saveState(state);
        renderItemsEditor();
        renderComputed();
      });

      sub.append(qtyField, unitField, priceField, rmBtn);
      row.append(descField, sub);
      container.append(row);
    });
  }

  function renderQrSvg(payload) {
    if (!payload || typeof QrEncode !== 'function') return null;
    try {
      const matrix = QrEncode(payload, 'raw', { ecc: 'medium', border: 4 });
      const size = matrix.length;
      const parts = [];
      for (let y = 0; y < size; y++) {
        const row = matrix[y];
        for (let x = 0; x < size; x++) {
          if (row[x]) parts.push(`M${x},${y}h1v1h-1z`);
        }
      }
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'SEPA GiroCode QR');
      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('width', String(size));
      bg.setAttribute('height', String(size));
      bg.setAttribute('fill', '#ffffff');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', parts.join(''));
      path.setAttribute('fill', '#111111');
      svg.append(bg, path);
      return svg;
    } catch {
      return null;
    }
  }

  function renderLedger() {
    const dict = t();
    const lang = currentLang();
    const list = el('ledgerList');
    const empty = el('ledgerEmpty');
    const clearBtn = el('clearLedgerBtn');
    clearBtn.disabled = state.ledger.length === 0;
    empty.hidden = state.ledger.length > 0;
    list.replaceChildren();
    for (const entry of state.ledger) {
      const li = document.createElement('li');
      li.className = 'ledger-item';
      const meta = document.createElement('div');
      meta.className = 'ledger-meta';
      const title = document.createElement('strong');
      title.textContent = entry.number + (entry.recipient ? ` · ${entry.recipient}` : '');
      const sub = document.createElement('small');
      sub.textContent = formatGermanDate(entry.date);
      meta.append(title, sub);

      const right = document.createElement('div');
      right.className = 'ledger-right';
      const amt = document.createElement('span');
      amt.className = 'tabular';
      amt.dir = 'ltr';
      amt.textContent = formatEuro(entry.amountCents, lang);
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'ledger-del';
      del.textContent = '×';
      del.setAttribute('aria-label', dict.deleteEntry);
      del.addEventListener('click', () => {
        const snapshot = state.ledger.slice();
        state.ledger = state.ledger.filter(x => x.id !== entry.id);
        saveState(state);
        render();
        showToast(dict.entryDeleted, {
          onUndo: () => {
            state.ledger = snapshot;
            saveState(state);
            render();
            showToast(t().restored);
          }
        });
      });
      right.append(amt, del);
      li.append(meta, right);
      list.append(li);
    }
  }

  function renderPreview(evalResult) {
    const dict = t();
    const lang = currentLang();
    const ev = evalResult || evaluateThresholds(state);
    const s = state.sender;
    const inv = state.invoice;

    el('docSenderName').textContent = s.name || 'Max Mustermann · Freiberufler';
    el('docSenderAddr').textContent = [s.street, s.city].filter(Boolean).join('\n') || 'Musterstraße 1\n10115 Berlin';
    el('docReturnLine').textContent = [s.name, s.street, s.city].filter(Boolean).join(' · ');

    el('docRecipientName').textContent = inv.recipientName || 'Kunde / Empfänger';
    el('docRecipientAddr').textContent = [inv.recipientStreet, inv.recipientCity].filter(Boolean).join('\n');

    el('docInvNumber').textContent = inv.number || '—';
    el('docInvDate').textContent = formatGermanDate(inv.date);
    el('docServiceDate').textContent = formatGermanDate(inv.serviceDate) || formatGermanDate(inv.date);

    const taxRow = el('docTaxRow');
    taxRow.hidden = !s.taxId.trim();
    el('docTaxId').textContent = s.taxId.trim();

    const tbody = el('docItemsBody');
    tbody.replaceChildren();
    for (const item of inv.items) {
      const tr = document.createElement('tr');
      const tdDesc = document.createElement('td');
      tdDesc.textContent = item.desc || '—';
      const tdQty = document.createElement('td');
      tdQty.className = 'num';
      tdQty.textContent = `${String(item.qty).replace('.', ',')} ${item.unit}`.trim();
      const tdUnit = document.createElement('td');
      tdUnit.className = 'num';
      tdUnit.textContent = formatEuro(item.priceCents, lang);
      const tdTotal = document.createElement('td');
      tdTotal.className = 'num';
      tdTotal.textContent = formatEuro(Math.round(item.qty * item.priceCents), lang);
      tr.append(tdDesc, tdQty, tdUnit, tdTotal);
      tbody.append(tr);
    }

    const totalFormatted = formatEuro(ev.draftTotalCents, lang);
    el('formTotal').textContent = totalFormatted;
    el('docTotal').textContent = totalFormatted;
    el('smallInvoiceHint').hidden = !(ev.draftTotalCents > 0 && ev.draftTotalCents <= SMALL_INVOICE_LIMIT_CENTS);

    el('docNotice').textContent = NOTICE_TEXTS[inv.noticeIndex] || NOTICE_TEXTS[0];

    const warnEl = el('docCrossWarning');
    if (ev.priorExceeded || ev.currentExceeded || ev.draftCrosses) {
      warnEl.hidden = false;
      warnEl.textContent = dict.docCrossWarning.replace('{limit}', formatEuro(ev.currentLimitCents, lang));
    } else {
      warnEl.hidden = true;
    }

    const termsWrap = el('docPayTermsWrap');
    termsWrap.hidden = !inv.terms.trim();
    el('docPayTerms').textContent = inv.terms.trim();

    const sepaFields = el('sepaFields');
    sepaFields.hidden = !state.sepa.enabled;
    const ibanCheck = validateIban(state.sepa.iban);
    const ibanStatus = el('ibanStatus');
    if (ibanCheck.status === 'empty') {
      ibanStatus.textContent = dict.ibanIncomplete;
      ibanStatus.className = 'iban-status';
    } else if (ibanCheck.valid) {
      ibanStatus.textContent = dict.ibanValid;
      ibanStatus.className = 'iban-status is-valid';
    } else {
      ibanStatus.textContent = dict.ibanInvalid;
      ibanStatus.className = 'iban-status is-invalid';
    }

    const holder = state.sepa.holder.trim() || s.name.trim();
    const bankWrap = el('docBankWrap');
    const qrWrap = el('docQrWrap');
    const qrBox = el('docQrBox');

    if (state.sepa.enabled && ibanCheck.valid) {
      bankWrap.hidden = false;
      const parts = [holder, `IBAN ${formatIbanDisplay(ibanCheck.iban)}`];
      if (state.sepa.bic.trim()) parts.push(`BIC ${state.sepa.bic.trim()}`);
      el('docBankInfo').textContent = parts.filter(Boolean).join(' · ');

      const payload = buildEpcPayload({
        bic: state.sepa.bic,
        holder: holder || 'Zahlungsempfänger',
        iban: ibanCheck.iban,
        totalCents: ev.draftTotalCents,
        remittance: state.sepa.ref.trim() || `Rechnung ${inv.number || ''}`.trim()
      });
      const svg = renderQrSvg(payload);
      if (svg) {
        qrBox.replaceChildren(svg);
        qrWrap.hidden = false;
      } else {
        qrBox.replaceChildren();
        qrWrap.hidden = true;
      }
    } else {
      bankWrap.hidden = true;
      qrBox.replaceChildren();
      qrWrap.hidden = true;
    }
  }

  function renderComputed() {
    const dict = t();
    const lang = currentLang();
    const ev = evaluateThresholds(state);

    el('modeExisting').classList.toggle('is-selected', !state.startup);
    el('modeStartup').classList.toggle('is-selected', state.startup);
    el('priorMeterRow').hidden = state.startup;

    const badge = el('statusBadge');
    badge.className = 'status-badge is-' + ev.status;
    badge.textContent = ev.status === 'active'
      ? dict.statusActive
      : ev.status === 'near'
        ? dict.statusNear
        : dict.statusExceeded;

    const verdict = el('statusVerdict');
    if (ev.priorExceeded) verdict.textContent = dict.verdictExceededPrior;
    else if (ev.currentExceeded) verdict.textContent = dict.verdictExceededCurrent;
    else if (ev.draftCrosses) {
      verdict.textContent = dict.verdictInvoiceCrosses
        .replace('{invoice}', formatEuro(ev.draftTotalCents, lang))
        .replace('{limit}', formatEuro(ev.currentLimitCents, lang));
    } else if (ev.status === 'near') verdict.textContent = dict.verdictNear;
    else verdict.textContent = dict.verdictActive;

    // Prior year bar
    const priorPct = Math.min(100, (state.priorRevenueCents / ev.priorLimitCents) * 100);
    el('priorMeta').textContent = `${formatEuro(state.priorRevenueCents, lang)} / ${formatEuro(ev.priorLimitCents, lang)}`;
    const priorDiff = ev.priorLimitCents - state.priorRevenueCents;
    const priorHr = el('priorHeadroom');
    priorHr.textContent = priorDiff >= 0
      ? `${dict.remainingLabel}: ${formatEuro(priorDiff, lang)}`
      : `${dict.overByLabel}: ${formatEuro(-priorDiff, lang)}`;
    priorHr.classList.toggle('is-over', priorDiff < 0);
    const priorBar = el('priorBar');
    priorBar.style.width = `${priorPct.toFixed(1)}%`;
    priorBar.className = 'bar-fill' + (priorDiff < 0 ? ' is-exceeded' : priorPct >= 80 ? ' is-near' : '');

    // Current year bar
    const curPct = Math.min(100, (ev.currentTotalCents / ev.currentLimitCents) * 100);
    const draftPct = Math.min(Math.max(0, 100 - curPct), (ev.draftTotalCents / ev.currentLimitCents) * 100);
    el('currentMeta').textContent = `${formatEuro(ev.currentTotalCents, lang)} / ${formatEuro(ev.currentLimitCents, lang)}`;
    const curDiff = ev.currentLimitCents - ev.currentTotalCents;
    const curHr = el('currentHeadroom');
    curHr.textContent = curDiff >= 0
      ? `${dict.remainingLabel}: ${formatEuro(curDiff, lang)}`
      : `${dict.overByLabel}: ${formatEuro(-curDiff, lang)}`;
    curHr.classList.toggle('is-over', curDiff < 0);

    const curBar = el('currentBar');
    curBar.style.width = `${curPct.toFixed(1)}%`;
    curBar.className = 'bar-fill' + (curDiff < 0 ? ' is-exceeded' : curPct >= 80 ? ' is-near' : '');
    el('draftBar').style.width = `${draftPct.toFixed(1)}%`;

    el('ledgerSumValue').textContent = formatEuro(ev.ledgerSumCents, lang);
    el('projectedValue').textContent = formatEuro(ev.projectedTotalCents, lang);

    renderPreview(ev);
  }

  function render() {
    renderLedger();
    renderItemsEditor();
    renderComputed();
  }

  syncFormInputs();
  translate();
})();
