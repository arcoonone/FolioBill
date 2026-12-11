export type InvoiceStatus = 'draft' | 'sent' | 'paid';

export type DiscountType = 'percent' | 'fixed';

export type LanguageCode =
  | 'en'
  | 'zh-CN'
  | 'zh-TW'
  | 'ja'
  | 'ko'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'ar';

export type CurrencyCode =
  | 'USD'
  | 'CNY'
  | 'HKD'
  | 'TWD'
  | 'EUR'
  | 'GBP'
  | 'JPY'
  | 'KRW'
  | 'SGD'
  | 'CAD'
  | 'AUD'
  | 'CHF'
  | 'BRL'
  | 'MXN'
  | 'INR'
  | 'AED'
  | 'THB'
  | 'MYR';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

export interface Invoice {
  id: string;
  userId?: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  language: LanguageCode;
  countryCode?: string;
  currency: CurrencyCode;
  issueDate: string;
  dueDate: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  senderAddress: string;
  senderTaxId: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  clientAddress: string;
  discountType: DiscountType;
  discountValue: number;
  taxRate: number;
  taxLabel?: string;
  notes: string;
  paymentTerms: string;
  accentColor: string;
  items: InvoiceItem[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}

export interface CurrencyBreakdown {
  currency: CurrencyCode;
  amount: number;
}

export interface InvoiceSummary {
  totalDraft: number;
  totalSent: number;
  totalPaid: number;
  draftByCurrency: CurrencyBreakdown[];
  sentByCurrency: CurrencyBreakdown[];
  paidByCurrency: CurrencyBreakdown[];
  countDraft: number;
  countSent: number;
  countPaid: number;
  countAll: number;
}

export interface SenderProfile {
  businessName: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  senderAddress: string;
  taxId: string;
  defaultCurrency: CurrencyCode;
  defaultLanguage: LanguageCode;
}
