import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  CurrencyCode,
  DiscountType,
  Invoice,
  InvoiceItem,
  InvoiceStatus,
  LanguageCode,
} from '../types/invoice';
import { calculateLineTotal, formatMoney, type ValidationErrorKey } from '../utils/invoiceMath';
import { SUPPORTED_LANGUAGES, type TranslationStrings } from '../utils/i18n';
import { COUNTRY_PRESETS, SUPPORTED_CURRENCIES, getCountryPreset } from '../utils/countries';

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CNY', 'JPY', 'HKD', 'CAD', 'AUD', 'SGD'];

const ACCENT_COLORS = [
  { label: 'Slate Ink', value: '#0f172a' },
  { label: 'Cobalt Blue', value: '#1d4ed8' },
  { label: 'Forest Green', value: '#15803d' },
  { label: 'Graphite', value: '#334155' },
];

interface InvoiceEditorProps {
  invoice: Invoice;
  t: TranslationStrings;
  validationErrors: ValidationErrorKey[];
  onChange: (updated: Invoice) => void;
}

export const InvoiceEditor: React.FC<InvoiceEditorProps> = ({
  invoice,
  t,
  validationErrors,
  onChange,
}) => {
  const updateField = <K extends keyof Invoice>(field: K, value: Invoice[K]) => {
    onChange({
      ...invoice,
      [field]: value,
      updatedAtMs: Date.now(),
    });
  };

  const applyCountryPreset = (countryCode: string) => {
    if (!countryCode) {
      updateField('countryCode', undefined);
      return;
    }
    const preset = getCountryPreset(countryCode);
    if (!preset) return;
    onChange({
      ...invoice,
      countryCode: preset.code,
      currency: preset.currency,
      language: preset.language,
      taxLabel: preset.taxLabel,
      taxRate: preset.defaultTaxRate,
      updatedAtMs: Date.now(),
    });
  };

  const updateItem = (itemId: string, patch: Partial<InvoiceItem>) => {
    const nextItems = invoice.items.map((item) =>
      item.id === itemId ? { ...item, ...patch } : item
    );
    updateField('items', nextItems);
  };

  const addItem = () => {
    const newItem: InvoiceItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: '',
      quantity: 1,
      rate: 0,
    };
    updateField('items', [...invoice.items, newItem]);
  };

  const removeItem = (itemId: string) => {
    if (invoice.items.length <= 1) return;
    updateField(
      'items',
      invoice.items.filter((item) => item.id !== itemId)
    );
  };

  const errorMessages: Record<ValidationErrorKey, string> = {
    invoiceNumberRequired: t.errInvoiceNumberRequired,
    clientNameRequired: t.errClientNameRequired,
    itemsRequired: t.errItemsRequired,
    itemDescriptionRequired: t.errItemDescriptionRequired,
    negativeValues: t.errNegativeValues,
  };

  const statusOptions: { value: InvoiceStatus; label: string }[] = [
    { value: 'draft', label: t.statusDraft },
    { value: 'sent', label: t.statusSent },
    { value: 'paid', label: t.statusPaid },
  ];

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';
  const labelClass = 'block text-xs font-medium text-slate-600 mb-1.5';

  return (
    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="p-4 bg-rose-50 text-rose-800 text-xs space-y-1 rounded-t-xl"
        >
          {validationErrors.map((errKey) => (
            <p key={errKey}>{errorMessages[errKey]}</p>
          ))}
        </div>
      )}

      {/* Section 1: Invoice Meta */}
      <section className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900 font-display">
            {t.sectionInvoiceMeta}
          </h2>
          <div className="flex items-center gap-1.5" role="group" aria-label={t.accentColorLabel}>
            {ACCENT_COLORS.map((swatch) => {
              const isSelected = invoice.accentColor === swatch.value;
              return (
                <button
                  key={swatch.value}
                  type="button"
                  onClick={() => updateField('accentColor', swatch.value)}
                  aria-label={`${t.accentColorLabel}: ${swatch.label}`}
                  aria-pressed={isSelected}
                  className={`w-5 h-5 rounded-full transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600 ${
                    isSelected ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch.value }}
                />
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="invoice-number" className={labelClass}>
              {t.invoiceNumber}
            </label>
            <input
              id="invoice-number"
              type="text"
              value={invoice.invoiceNumber}
              onChange={(e) => updateField('invoiceNumber', e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <span className={labelClass}>{t.statusLabel}</span>
            <div
              className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label={t.statusLabel}
            >
              {statusOptions.map((opt) => {
                const active = invoice.status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateField('status', opt.value)}
                    aria-pressed={active}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="country-region" className={labelClass}>
              {t.countryRegionLabel}
            </label>
            <select
              id="country-region"
              value={invoice.countryCode || ''}
              onChange={(e) => applyCountryPreset(e.target.value)}
              className={inputClass}
            >
              <option value="">Custom / Other</option>
              {COUNTRY_PRESETS.map((preset) => (
                <option key={preset.code} value={preset.code}>
                  {preset.name} · {preset.taxLabel} ({preset.defaultTaxRate}%)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="invoice-currency" className={labelClass}>
              {t.currencyLabel}
            </label>
            <select
              id="invoice-currency"
              value={invoice.currency}
              onChange={(e) => updateField('currency', e.target.value as CurrencyCode)}
              className={inputClass}
            >
              {SUPPORTED_CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="invoice-language" className={labelClass}>
              {t.invoiceLanguageLabel}
            </label>
            <select
              id="invoice-language"
              value={invoice.language}
              onChange={(e) => updateField('language', e.target.value as LanguageCode)}
              className={inputClass}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="issue-date" className={labelClass}>
              {t.issueDate}
            </label>
            <input
              id="issue-date"
              type="date"
              value={invoice.issueDate}
              onChange={(e) => updateField('issueDate', e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="due-date" className={labelClass}>
              {t.dueDate}
            </label>
            <input
              id="due-date"
              type="date"
              value={invoice.dueDate}
              onChange={(e) => updateField('dueDate', e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>
      </section>

      {/* Section 2: Bill To (Client) */}
      <section className="p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 font-display">{t.sectionBillTo}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="client-name" className={labelClass}>
              {t.clientName}
            </label>
            <input
              id="client-name"
              type="text"
              placeholder={t.phClientName}
              value={invoice.clientName}
              onChange={(e) => updateField('clientName', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="client-company" className={labelClass}>
              {t.clientCompany}
            </label>
            <input
              id="client-company"
              type="text"
              placeholder={t.phClientCompany}
              value={invoice.clientCompany}
              onChange={(e) => updateField('clientCompany', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="client-email" className={labelClass}>
              {t.clientEmail}
            </label>
            <input
              id="client-email"
              type="email"
              placeholder={t.phClientEmail}
              value={invoice.clientEmail}
              onChange={(e) => updateField('clientEmail', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="client-address" className={labelClass}>
              {t.clientAddress}
            </label>
            <textarea
              id="client-address"
              rows={2}
              placeholder={t.phClientAddress}
              value={invoice.clientAddress}
              onChange={(e) => updateField('clientAddress', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Section 3: Line Items */}
      <section className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-900 font-display">
            {t.sectionLineItems}
          </h2>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.addLineItem}</span>
          </button>
        </div>

        <div className="space-y-4">
          {invoice.items.map((item, idx) => {
            const lineTotal = calculateLineTotal(item);
            return (
              <div
                key={item.id}
                className="grid grid-cols-12 gap-3 items-end pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
              >
                <div className="col-span-12">
                  <label htmlFor={`item-desc-${item.id}`} className={labelClass}>
                    {t.itemDescription} #{idx + 1}
                  </label>
                  <input
                    id={`item-desc-${item.id}`}
                    type="text"
                    placeholder={t.phItemDesc}
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="col-span-4 sm:col-span-3">
                  <label htmlFor={`item-qty-${item.id}`} className={labelClass}>
                    {t.itemQty}
                  </label>
                  <input
                    id={`item-qty-${item.id}`}
                    type="number"
                    min="0"
                    step="0.5"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(item.id, {
                        quantity: e.target.value === '' ? 0 : Number(e.target.value),
                      })
                    }
                    className={`${inputClass} font-mono tabular-nums text-right`}
                  />
                </div>
                <div className="col-span-4 sm:col-span-4">
                  <label htmlFor={`item-rate-${item.id}`} className={labelClass}>
                    {t.itemRate}
                  </label>
                  <input
                    id={`item-rate-${item.id}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.rate}
                    onChange={(e) =>
                      updateItem(item.id, {
                        rate: e.target.value === '' ? 0 : Number(e.target.value),
                      })
                    }
                    className={`${inputClass} font-mono tabular-nums text-right`}
                  />
                </div>
                <div className="col-span-3 sm:col-span-4 text-right pb-2">
                  <span className="block text-[11px] text-slate-500 mb-0.5">{t.itemAmount}</span>
                  <span className="text-xs sm:text-sm font-mono font-medium tabular-nums text-slate-900">
                    {formatMoney(lineTotal, invoice.currency, invoice.language)}
                  </span>
                </div>
                <div className="col-span-1 flex justify-end pb-1">
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={invoice.items.length <= 1}
                    aria-label={`${t.removeLineItem} ${idx + 1}`}
                    className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30 disabled:pointer-events-none rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 4: Discount & Tax */}
      <section className="p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 font-display">
          {t.sectionTotalsAdjustments}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <span className={labelClass}>{t.discountLabel}</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['percent', 'fixed'] as DiscountType[]).map((dtype) => {
                const active = invoice.discountType === dtype;
                return (
                  <button
                    key={dtype}
                    type="button"
                    onClick={() => updateField('discountType', dtype)}
                    aria-pressed={active}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {dtype === 'percent' ? t.discountPercent : t.discountFixed}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="discount-value" className={labelClass}>
              {invoice.discountType === 'percent' ? `${t.discountLabel} (%)` : `${t.discountLabel} (${invoice.currency})`}
            </label>
            <input
              id="discount-value"
              type="number"
              min="0"
              step="0.5"
              value={invoice.discountValue}
              onChange={(e) =>
                updateField('discountValue', e.target.value === '' ? 0 : Number(e.target.value))
              }
              className={`${inputClass} font-mono tabular-nums text-right`}
            />
          </div>

          <div>
            <label htmlFor="tax-label" className={labelClass}>
              {t.taxLabelField}
            </label>
            <input
              id="tax-label"
              type="text"
              placeholder={t.docTax}
              value={invoice.taxLabel ?? ''}
              onChange={(e) => updateField('taxLabel', e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="tax-rate" className={labelClass}>
              {t.taxRateLabel}
            </label>
            <input
              id="tax-rate"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={invoice.taxRate}
              onChange={(e) =>
                updateField('taxRate', e.target.value === '' ? 0 : Number(e.target.value))
              }
              className={`${inputClass} font-mono tabular-nums text-right`}
            />
          </div>
        </div>
      </section>

      {/* Section 5: From (Your Business) */}
      <section className="p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 font-display">{t.sectionFrom}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sender-name" className={labelClass}>
              {t.senderName}
            </label>
            <input
              id="sender-name"
              type="text"
              placeholder={t.phSenderName}
              value={invoice.senderName}
              onChange={(e) => updateField('senderName', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="sender-email" className={labelClass}>
              {t.senderEmail}
            </label>
            <input
              id="sender-email"
              type="email"
              placeholder={t.phSenderEmail}
              value={invoice.senderEmail}
              onChange={(e) => updateField('senderEmail', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="sender-phone" className={labelClass}>
              {t.senderPhone}
            </label>
            <input
              id="sender-phone"
              type="text"
              placeholder={t.phSenderPhone}
              value={invoice.senderPhone}
              onChange={(e) => updateField('senderPhone', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="sender-tax-id" className={labelClass}>
              {t.senderTaxId}
            </label>
            <input
              id="sender-tax-id"
              type="text"
              placeholder={getCountryPreset(invoice.countryCode)?.taxIdExample || t.phSenderTaxId}
              value={invoice.senderTaxId}
              onChange={(e) => updateField('senderTaxId', e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sender-address" className={labelClass}>
              {t.senderAddress}
            </label>
            <textarea
              id="sender-address"
              rows={2}
              placeholder={t.phSenderAddress}
              value={invoice.senderAddress}
              onChange={(e) => updateField('senderAddress', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Section 6: Terms & Notes */}
      <section className="p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 font-display">
          {t.sectionNotesTerms}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="payment-terms" className={labelClass}>
              {t.paymentTermsLabel}
            </label>
            <textarea
              id="payment-terms"
              rows={2}
              placeholder={t.phPaymentTerms}
              value={invoice.paymentTerms}
              onChange={(e) => updateField('paymentTerms', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="invoice-notes" className={labelClass}>
              {t.notesLabel}
            </label>
            <textarea
              id="invoice-notes"
              rows={2}
              placeholder={t.phNotes}
              value={invoice.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
