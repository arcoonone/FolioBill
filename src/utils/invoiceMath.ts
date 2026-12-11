import type {
  CurrencyBreakdown,
  CurrencyCode,
  Invoice,
  InvoiceItem,
  InvoiceSummary,
  InvoiceTotals,
  LanguageCode,
} from '../types/invoice';

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function calculateLineTotal(item: Pick<InvoiceItem, 'quantity' | 'rate'>): number {
  const qty = Number.isFinite(item.quantity) ? Math.max(0, item.quantity) : 0;
  const rate = Number.isFinite(item.rate) ? Math.max(0, item.rate) : 0;
  return roundCurrency(qty * rate);
}

export function calculateInvoiceTotals(
  invoice: Pick<Invoice, 'items' | 'discountType' | 'discountValue' | 'taxRate'>
): InvoiceTotals {
  const subtotal = roundCurrency(
    invoice.items.reduce((sum, item) => sum + calculateLineTotal(item), 0)
  );

  let discountAmount = 0;
  if (invoice.discountType === 'percent') {
    const pct = clampNumber(invoice.discountValue, 0, 100);
    discountAmount = roundCurrency(subtotal * (pct / 100));
  } else {
    const fixed = Number.isFinite(invoice.discountValue) ? Math.max(0, invoice.discountValue) : 0;
    discountAmount = roundCurrency(Math.min(subtotal, fixed));
  }

  const taxableAmount = roundCurrency(Math.max(0, subtotal - discountAmount));
  const safeTaxRate = clampNumber(invoice.taxRate, 0, 100);
  const taxAmount = roundCurrency(taxableAmount * (safeTaxRate / 100));
  const total = roundCurrency(taxableAmount + taxAmount);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
  };
}

const CURRENCY_LOCALE_MAP: Record<LanguageCode, string> = {
  en: 'en-US',
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  ja: 'ja-JP',
  ko: 'ko-KR',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  pt: 'pt-BR',
  it: 'it-IT',
  ar: 'ar-AE',
};

const ZERO_DECIMAL_CURRENCIES = new Set<CurrencyCode>(['JPY', 'KRW']);

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  language: LanguageCode = 'en'
): string {
  const locale = CURRENCY_LOCALE_MAP[language] || 'en-US';
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const digits = ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(digits)}`;
  }
}

export function generateNextInvoiceNumber(
  existingInvoices: Pick<Invoice, 'invoiceNumber'>[],
  year: number = new Date().getFullYear()
): string {
  const prefix = `INV-${year}-`;
  let maxSeq = 0;
  for (const inv of existingInvoices) {
    if (inv.invoiceNumber.startsWith(prefix)) {
      const suffix = inv.invoiceNumber.slice(prefix.length);
      const parsed = Number.parseInt(suffix, 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  const next = String(maxSeq + 1).padStart(3, '0');
  return `${prefix}${next}`;
}

function mapToBreakdowns(map: Map<CurrencyCode, number>): CurrencyBreakdown[] {
  return Array.from(map.entries()).map(([currency, amount]) => ({
    currency,
    amount: roundCurrency(amount),
  }));
}

export function formatCurrencyBreakdowns(
  breakdowns: CurrencyBreakdown[],
  fallbackCurrency: CurrencyCode,
  language: LanguageCode
): string {
  if (breakdowns.length === 0) {
    return formatMoney(0, fallbackCurrency, language);
  }
  return breakdowns
    .map((entry) => formatMoney(entry.amount, entry.currency, language))
    .join(' + ');
}

export function summarizeInvoices(invoices: Invoice[]): InvoiceSummary {
  let totalDraft = 0;
  let totalSent = 0;
  let totalPaid = 0;
  let countDraft = 0;
  let countSent = 0;
  let countPaid = 0;

  const draftMap = new Map<CurrencyCode, number>();
  const sentMap = new Map<CurrencyCode, number>();
  const paidMap = new Map<CurrencyCode, number>();

  for (const inv of invoices) {
    const { total } = calculateInvoiceTotals(inv);
    if (inv.status === 'draft') {
      totalDraft = roundCurrency(totalDraft + total);
      countDraft += 1;
      draftMap.set(inv.currency, roundCurrency((draftMap.get(inv.currency) ?? 0) + total));
    } else if (inv.status === 'sent') {
      totalSent = roundCurrency(totalSent + total);
      countSent += 1;
      sentMap.set(inv.currency, roundCurrency((sentMap.get(inv.currency) ?? 0) + total));
    } else if (inv.status === 'paid') {
      totalPaid = roundCurrency(totalPaid + total);
      countPaid += 1;
      paidMap.set(inv.currency, roundCurrency((paidMap.get(inv.currency) ?? 0) + total));
    }
  }

  return {
    totalDraft,
    totalSent,
    totalPaid,
    draftByCurrency: mapToBreakdowns(draftMap),
    sentByCurrency: mapToBreakdowns(sentMap),
    paidByCurrency: mapToBreakdowns(paidMap),
    countDraft,
    countSent,
    countPaid,
    countAll: invoices.length,
  };
}

export type ValidationErrorKey =
  | 'invoiceNumberRequired'
  | 'clientNameRequired'
  | 'itemsRequired'
  | 'itemDescriptionRequired'
  | 'negativeValues';

export function validateInvoiceForSave(invoice: Invoice): {
  valid: boolean;
  errorKeys: ValidationErrorKey[];
} {
  const errorKeys: ValidationErrorKey[] = [];

  if (!invoice.invoiceNumber.trim()) {
    errorKeys.push('invoiceNumberRequired');
  }
  if (!invoice.clientName.trim()) {
    errorKeys.push('clientNameRequired');
  }
  if (invoice.items.length === 0) {
    errorKeys.push('itemsRequired');
  } else {
    const hasEmptyDesc = invoice.items.some((item) => !item.description.trim());
    if (hasEmptyDesc) {
      errorKeys.push('itemDescriptionRequired');
    }
    const hasNegative =
      invoice.discountValue < 0 ||
      invoice.taxRate < 0 ||
      invoice.items.some((item) => item.quantity < 0 || item.rate < 0);
    if (hasNegative) {
      errorKeys.push('negativeValues');
    }
  }

  return {
    valid: errorKeys.length === 0,
    errorKeys,
  };
}
