import React from 'react';
import type { Invoice } from '../types/invoice';
import { calculateInvoiceTotals, calculateLineTotal, formatMoney } from '../utils/invoiceMath';
import { TRANSLATIONS } from '../utils/i18n';

interface InvoicePreviewProps {
  invoice: Invoice;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({ invoice, sheetRef }) => {
  const docT = TRANSLATIONS[invoice.language] || TRANSLATIONS.en;
  const totals = calculateInvoiceTotals(invoice);

  const statusText =
    invoice.status === 'paid'
      ? docT.statusPaid
      : invoice.status === 'sent'
        ? docT.statusSent
        : docT.statusDraft;

  const statusColor =
    invoice.status === 'paid'
      ? '#15803d'
      : invoice.status === 'sent'
        ? '#b45309'
        : '#475569';

  const accent = invoice.accentColor || '#0f172a';
  const resolvedTaxLabel =
    invoice.taxLabel && invoice.taxLabel.trim() ? invoice.taxLabel.trim() : docT.docTax;

  return (
    <div
      ref={sheetRef}
      id="invoice-print-sheet"
      data-testid="invoice-preview-sheet"
      dir={invoice.language === 'ar' ? 'rtl' : 'ltr'}
      className="print-only-sheet bg-white border border-slate-200 rounded-lg shadow-[0_2px_20px_rgba(15,23,42,0.06)] overflow-hidden text-slate-900"
    >
      {/* Top 3px accent rule */}
      <div className="h-1 w-full" style={{ backgroundColor: accent }} />

      <div className="p-8 sm:p-10 space-y-8">
        {/* Document Header */}
        <div className="flex flex-wrap items-start justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-medium tracking-wider uppercase text-slate-500">
              {docT.docFrom}
            </p>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 font-display">
              {invoice.senderName || docT.phSenderName}
            </h2>
            {invoice.senderAddress && (
              <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                {invoice.senderAddress}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-0.5">
              {invoice.senderEmail && <span>{invoice.senderEmail}</span>}
              {invoice.senderPhone && (
                <>
                  {invoice.senderEmail && <span aria-hidden="true">·</span>}
                  <span className="tabular-nums">{invoice.senderPhone}</span>
                </>
              )}
            </div>
            {invoice.senderTaxId && (
              <p className="text-xs text-slate-500 tabular-nums">
                {docT.docTaxId}: {invoice.senderTaxId}
              </p>
            )}
          </div>

          <div className="text-end space-y-2 shrink-0">
            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight font-display"
              style={{ color: accent }}
            >
              {docT.docInvoiceTitle}
            </h1>
            <div className="text-xs space-y-1 text-slate-600">
              <div className="flex items-center justify-end gap-2">
                <span className="text-slate-400">{docT.docInvoiceNumber}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {invoice.invoiceNumber || 'INV-001'}
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <span className="text-slate-400">{docT.statusLabel}</span>
                <span className="font-semibold" style={{ color: statusColor }}>
                  {statusText}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bill To + Dates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <p className="text-xs font-medium tracking-wider uppercase text-slate-500">
              {docT.docBillTo}
            </p>
            <p className="text-sm font-semibold text-slate-900">
              {invoice.clientName || docT.phClientName}
            </p>
            {invoice.clientCompany && (
              <p className="text-xs font-medium text-slate-700">{invoice.clientCompany}</p>
            )}
            {invoice.clientAddress && (
              <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                {invoice.clientAddress}
              </p>
            )}
            {invoice.clientEmail && (
              <p className="text-xs text-slate-500">{invoice.clientEmail}</p>
            )}
          </div>

          <div className="sm:text-end space-y-2 text-xs">
            <div className="flex sm:justify-end gap-4">
              <span className="text-slate-500">{docT.docIssueDate}</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums min-w-[92px]">
                {invoice.issueDate || '—'}
              </span>
            </div>
            <div className="flex sm:justify-end gap-4">
              <span className="text-slate-500">{docT.docDueDate}</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums min-w-[92px]">
                {invoice.dueDate || '—'}
              </span>
            </div>
            <div className="flex sm:justify-end gap-4">
              <span className="text-slate-500">{docT.currencyLabel}</span>
              <span className="font-mono font-medium text-slate-900 min-w-[92px]">
                {invoice.currency}
              </span>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start">
            <thead>
              <tr className="border-y border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pe-4 font-medium">{docT.docDescription}</th>
                <th className="py-2.5 px-3 font-medium text-end w-20">{docT.docQty}</th>
                <th className="py-2.5 px-3 font-medium text-end w-28">{docT.docUnitPrice}</th>
                <th className="py-2.5 ps-3 font-medium text-end w-32">{docT.docLineTotal}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {invoice.items.map((item) => {
                const lineTotal = calculateLineTotal(item);
                return (
                  <tr key={item.id}>
                    <td className="py-3 pe-4 text-slate-800 align-top">
                      {item.description || (
                        <span className="text-slate-400 italic">{docT.phItemDesc}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 align-top">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-700 align-top">
                      {formatMoney(item.rate, invoice.currency, invoice.language)}
                    </td>
                    <td className="py-3 ps-3 text-end font-mono font-medium tabular-nums text-slate-900 align-top">
                      {formatMoney(lineTotal, invoice.currency, invoice.language)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals Breakdown */}
        <div className="flex justify-end pt-2">
          <div className="w-full sm:w-72 space-y-2 text-xs sm:text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>{docT.docSubtotal}</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatMoney(totals.subtotal, invoice.currency, invoice.language)}
              </span>
            </div>

            {totals.discountAmount > 0 && (
              <div className="flex items-center justify-between text-slate-600">
                <span>
                  {docT.docDiscount}
                  {invoice.discountType === 'percent' ? ` (${invoice.discountValue}%)` : ''}
                </span>
                <span className="font-mono tabular-nums text-rose-700">
                  -{formatMoney(totals.discountAmount, invoice.currency, invoice.language)}
                </span>
              </div>
            )}

            {invoice.taxRate > 0 && (
              <div className="flex items-center justify-between text-slate-600">
                <span>
                  {resolvedTaxLabel} ({invoice.taxRate}%)
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatMoney(totals.taxAmount, invoice.currency, invoice.language)}
                </span>
              </div>
            )}

            <div className="pt-2.5 mt-2 border-t border-slate-200 flex items-baseline justify-between">
              <span className="font-semibold text-slate-900">
                {invoice.status === 'paid' ? docT.docAmountPaid : docT.docTotalDue}
              </span>
              <span
                className="text-lg font-bold font-mono tabular-nums"
                style={{ color: accent }}
                data-testid="preview-total-amount"
              >
                {formatMoney(totals.total, invoice.currency, invoice.language)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Terms & Notes */}
        {(invoice.paymentTerms || invoice.notes) && (
          <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs leading-relaxed text-slate-600">
            {invoice.paymentTerms && (
              <div className="space-y-1">
                <p className="font-medium text-slate-800">{docT.docPaymentTerms}</p>
                <p className="whitespace-pre-line">{invoice.paymentTerms}</p>
              </div>
            )}
            {invoice.notes && (
              <div className="space-y-1">
                <p className="font-medium text-slate-800">{docT.docNotes}</p>
                <p className="whitespace-pre-line">{invoice.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
