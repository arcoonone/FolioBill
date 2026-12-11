import React, { useMemo, useState } from 'react';
import { Copy, Download, FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Invoice, InvoiceStatus, LanguageCode } from '../types/invoice';
import {
  calculateInvoiceTotals,
  formatCurrencyBreakdowns,
  formatMoney,
  summarizeInvoices,
} from '../utils/invoiceMath';
import type { TranslationStrings } from '../utils/i18n';

interface InvoiceTrackerProps {
  invoices: Invoice[];
  uiLang: LanguageCode;
  t: TranslationStrings;
  onEdit: (invoiceId: string) => void;
  onDuplicate: (invoiceId: string) => void;
  onDelete: (invoiceId: string) => void;
  onStatusChange: (invoiceId: string, status: InvoiceStatus) => void;
  onExportPdf: (invoiceId: string) => void;
  onNewInvoice: () => void;
}

type FilterStatus = 'all' | InvoiceStatus;

export const InvoiceTracker: React.FC<InvoiceTrackerProps> = ({
  invoices,
  uiLang,
  t,
  onEdit,
  onDuplicate,
  onDelete,
  onStatusChange,
  onExportPdf,
  onNewInvoice,
}) => {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const summary = useMemo(() => summarizeInvoices(invoices), [invoices]);

  const primaryCurrency = invoices[0]?.currency || 'USD';

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.clientName.toLowerCase().includes(q) ||
        inv.clientCompany.toLowerCase().includes(q)
      );
    });
  }, [invoices, statusFilter, searchQuery]);

  const filterTabs: { id: FilterStatus; label: string; count: number }[] = [
    { id: 'all', label: t.statusAll, count: summary.countAll },
    { id: 'draft', label: t.statusDraft, count: summary.countDraft },
    { id: 'sent', label: t.statusSent, count: summary.countSent },
    { id: 'paid', label: t.statusPaid, count: summary.countPaid },
  ];

  const statusTone = (status: InvoiceStatus) => {
    if (status === 'paid') return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (status === 'sent') return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-slate-700 bg-slate-100 border-slate-200';
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 font-display">
            {t.trackerTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{t.trackerSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={onNewInvoice}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.newInvoice}</span>
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpiPaidRevenue}</p>
          <p
            className="text-lg sm:text-xl font-bold font-mono tabular-nums text-emerald-700 mt-2 leading-snug break-words"
            data-testid="kpi-paid"
          >
            {formatCurrencyBreakdowns(summary.paidByCurrency, primaryCurrency, uiLang)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {summary.countPaid} {t.statusPaid}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpiPendingSent}</p>
          <p
            className="text-lg sm:text-xl font-bold font-mono tabular-nums text-amber-700 mt-2 leading-snug break-words"
            data-testid="kpi-sent"
          >
            {formatCurrencyBreakdowns(summary.sentByCurrency, primaryCurrency, uiLang)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {summary.countSent} {t.statusSent}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpiDraftPipeline}</p>
          <p
            className="text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 mt-2 leading-snug break-words"
            data-testid="kpi-draft"
          >
            {formatCurrencyBreakdowns(summary.draftByCurrency, primaryCurrency, uiLang)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {summary.countDraft} {t.statusDraft}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpiTotalInvoices}</p>
          <p
            className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2"
            data-testid="kpi-count"
          >
            {summary.countAll}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {t.statusDraft} · {t.statusSent} · {t.statusPaid}
          </p>
        </div>
      </div>

      {/* Filter & Table Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label={t.statusLabel}
          >
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={t.searchPlaceholder}
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        {/* Table or Empty State */}
        {invoices.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">{t.emptyTitle}</h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">{t.emptySubtitle}</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onNewInvoice}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t.createFirstInvoice}</span>
              </button>
            </div>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <Search className="w-9 h-9 text-slate-300 mx-auto" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">{t.emptyFilteredTitle}</h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">{t.emptyFilteredSubtitle}</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                {t.clearFilters}
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">{t.colInvoice}</th>
                  <th className="py-3 px-4">{t.colClient}</th>
                  <th className="py-3 px-4">{t.colIssueDate}</th>
                  <th className="py-3 px-4">{t.colDueDate}</th>
                  <th className="py-3 px-4">{t.colStatus}</th>
                  <th className="py-3 px-4 text-right">{t.colTotal}</th>
                  <th className="py-3 px-4 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredInvoices.map((inv) => {
                  const { total } = calculateInvoiceTotals(inv);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEdit(inv.id)}
                          className="hover:text-blue-700 hover:underline text-left"
                        >
                          {inv.invoiceNumber}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {inv.clientName || t.phClientName}
                        </div>
                        {inv.clientCompany && (
                          <div className="text-xs text-slate-500">{inv.clientCompany}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {inv.issueDate}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {inv.dueDate}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`${t.colStatus} ${inv.invoiceNumber}`}
                          value={inv.status}
                          onChange={(e) =>
                            onStatusChange(inv.id, e.target.value as InvoiceStatus)
                          }
                          className={`text-xs font-medium rounded-md border px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${statusTone(
                            inv.status
                          )}`}
                        >
                          <option value="draft">{t.statusDraft}</option>
                          <option value="sent">{t.statusSent}</option>
                          <option value="paid">{t.statusPaid}</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatMoney(total, inv.currency, uiLang)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(inv.id)}
                            aria-label={`${t.actionEdit} ${inv.invoiceNumber}`}
                            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                            title={t.actionEdit}
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicate(inv.id)}
                            aria-label={`${t.actionDuplicate} ${inv.invoiceNumber}`}
                            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                            title={t.actionDuplicate}
                          >
                            <Copy className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onExportPdf(inv.id)}
                            aria-label={`${t.actionDownloadPdf} ${inv.invoiceNumber}`}
                            className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                            title={t.exportPdf}
                          >
                            <Download className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(inv.id)}
                            aria-label={`${t.actionDelete} ${inv.invoiceNumber}`}
                            className="p-2 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                            title={t.actionDelete}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
