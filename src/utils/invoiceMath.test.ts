import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateInvoiceTotals,
  calculateLineTotal,
  formatCurrencyBreakdowns,
  formatMoney,
  generateNextInvoiceNumber,
  summarizeInvoices,
  validateInvoiceForSave,
} from './invoiceMath';
import { COUNTRY_PRESETS, SUPPORTED_CURRENCIES } from './countries';
import { createSeedInvoices } from './seedInvoices';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from './i18n';
import type { Invoice } from '../types/invoice';

function makeSampleInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'inv-1',
    invoiceNumber: 'INV-2026-001',
    status: 'draft',
    language: 'en',
    currency: 'USD',
    issueDate: '2026-12-01',
    dueDate: '2026-12-15',
    senderName: 'Studio',
    senderEmail: 'studio@example.com',
    senderPhone: '555-0100',
    senderAddress: '100 Main St',
    senderTaxId: 'TAX-1',
    clientName: 'Acme Corp',
    clientCompany: 'Acme Inc.',
    clientEmail: 'ap@acme.com',
    clientAddress: '200 Market St',
    discountType: 'percent',
    discountValue: 0,
    taxRate: 0,
    notes: '',
    paymentTerms: 'Net 14',
    accentColor: '#0f172a',
    items: [{ id: 'item-1', description: 'Design Sprint', quantity: 2, rate: 500 }],
    createdAtMs: 1000,
    updatedAtMs: 1000,
    ...overrides,
  };
}

test('calculateLineTotal multiplies quantity and rate with currency rounding', () => {
  assert.equal(calculateLineTotal({ quantity: 3, rate: 125.5 }), 376.5);
  assert.equal(calculateLineTotal({ quantity: 0.1 + 0.2, rate: 100 }), 30);
  assert.equal(calculateLineTotal({ quantity: -5, rate: 100 }), 0);
});

test('calculateInvoiceTotals applies percentage discount then tax', () => {
  const totals = calculateInvoiceTotals({
    items: [
      { id: '1', description: 'A', quantity: 2, rate: 500 },
      { id: '2', description: 'B', quantity: 1, rate: 250 },
    ],
    discountType: 'percent',
    discountValue: 10, // 10% of 1250 = 125
    taxRate: 8, // 8% of 1125 = 90
  });

  assert.equal(totals.subtotal, 1250);
  assert.equal(totals.discountAmount, 125);
  assert.equal(totals.taxableAmount, 1125);
  assert.equal(totals.taxAmount, 90);
  assert.equal(totals.total, 1215);
});

test('calculateInvoiceTotals caps fixed discount at subtotal', () => {
  const totals = calculateInvoiceTotals({
    items: [{ id: '1', description: 'A', quantity: 1, rate: 200 }],
    discountType: 'fixed',
    discountValue: 500,
    taxRate: 10,
  });

  assert.equal(totals.subtotal, 200);
  assert.equal(totals.discountAmount, 200);
  assert.equal(totals.taxableAmount, 0);
  assert.equal(totals.taxAmount, 0);
  assert.equal(totals.total, 0);
});

test('summarizeInvoices aggregates totals and counts by Draft, Sent, and Paid', () => {
  const invoices: Invoice[] = [
    makeSampleInvoice({ id: '1', status: 'draft', items: [{ id: 'a', description: 'X', quantity: 1, rate: 100 }] }),
    makeSampleInvoice({ id: '2', status: 'sent', items: [{ id: 'a', description: 'X', quantity: 2, rate: 300 }] }),
    makeSampleInvoice({ id: '3', status: 'paid', items: [{ id: 'a', description: 'X', quantity: 4, rate: 250 }] }),
    makeSampleInvoice({ id: '4', status: 'paid', items: [{ id: 'a', description: 'X', quantity: 1, rate: 500 }] }),
  ];

  const summary = summarizeInvoices(invoices);
  assert.equal(summary.countAll, 4);
  assert.equal(summary.countDraft, 1);
  assert.equal(summary.totalDraft, 100);
  assert.equal(summary.countSent, 1);
  assert.equal(summary.totalSent, 600);
  assert.equal(summary.countPaid, 2);
  assert.equal(summary.totalPaid, 1500);
});

test('generateNextInvoiceNumber increments sequence cleanly', () => {
  const next = generateNextInvoiceNumber(
    [{ invoiceNumber: 'INV-2026-001' }, { invoiceNumber: 'INV-2026-004' }, { invoiceNumber: 'CUSTOM-9' }],
    2026
  );
  assert.equal(next, 'INV-2026-005');
});

test('validateInvoiceForSave rejects missing required fields and negative values', () => {
  const bad = makeSampleInvoice({
    invoiceNumber: '   ',
    clientName: '',
    items: [{ id: '1', description: '', quantity: -1, rate: 100 }],
  });
  const res = validateInvoiceForSave(bad);
  assert.equal(res.valid, false);
  assert.ok(res.errorKeys.includes('invoiceNumberRequired'));
  assert.ok(res.errorKeys.includes('clientNameRequired'));
  assert.ok(res.errorKeys.includes('itemDescriptionRequired'));
  assert.ok(res.errorKeys.includes('negativeValues'));

  const good = makeSampleInvoice();
  assert.equal(validateInvoiceForSave(good).valid, true);
});

test('formatMoney formats currencies cleanly across locales', () => {
  assert.match(formatMoney(1234.5, 'USD', 'en'), /1,234\.50/);
  assert.match(formatMoney(1234, 'JPY', 'ja'), /1,234/);
});

import { getSeoMetadata } from './seo';

test('all supported languages have complete translation dictionaries', () => {
  const baseKeys = Object.keys(TRANSLATIONS.en);
  for (const lang of SUPPORTED_LANGUAGES) {
    const dict = TRANSLATIONS[lang.code];
    assert.ok(dict, `Missing dictionary for ${lang.code}`);
    for (const key of baseKeys) {
      const value = dict[key as keyof typeof dict];
      assert.equal(typeof value, 'string', `Missing key ${key} in ${lang.code}`);
      assert.ok(value.length > 0, `Empty translation for ${key} in ${lang.code}`);
    }
  }
});

test('getSeoMetadata returns branded title and description for all languages', () => {
  for (const lang of SUPPORTED_LANGUAGES) {
    const studioMeta = getSeoMetadata(lang.code, 'studio');
    const trackerMeta = getSeoMetadata(lang.code, 'tracker');
    assert.ok(studioMeta.title.includes('FolioBill'));
    assert.ok(trackerMeta.title.includes('FolioBill'));
    assert.ok(studioMeta.description.length >= 40);
    assert.equal(studioMeta.lang, lang.code);
  }
});

test('country presets define valid currencies, languages, and localized tax labels', () => {
  assert.ok(COUNTRY_PRESETS.length >= 15);
  const langSet = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));
  const curSet = new Set(SUPPORTED_CURRENCIES);
  for (const preset of COUNTRY_PRESETS) {
    assert.ok(curSet.has(preset.currency), `Invalid currency in preset ${preset.code}`);
    assert.ok(langSet.has(preset.language), `Invalid language in preset ${preset.code}`);
    assert.ok(preset.taxLabel.length > 0, `Empty taxLabel in preset ${preset.code}`);
    assert.ok(preset.defaultTaxRate >= 0);
  }
});

test('formatMoney formats zero-decimal KRW and multi-currency breakdowns accurately', () => {
  assert.match(formatMoney(150000, 'KRW', 'ko'), /150,000/);
  const seeds = createSeedInvoices();
  const hasZhCn = seeds.some((inv) => inv.language === 'zh-CN' && inv.currency === 'CNY');
  const hasZhTw = seeds.some((inv) => inv.language === 'zh-TW' && inv.currency === 'TWD');
  assert.equal(hasZhCn, true);
  assert.equal(hasZhTw, true);

  const summary = summarizeInvoices(seeds);
  assert.ok(summary.paidByCurrency.length >= 2);
  const formattedPaid = formatCurrencyBreakdowns(summary.paidByCurrency, 'USD', 'zh-CN');
  assert.ok(formattedPaid.includes(' + '));
});

