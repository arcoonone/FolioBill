import type { Invoice, LanguageCode } from '../types/invoice';
import { getCountryPreset } from './countries';

export function createSeedInvoices(): Invoice[] {
  const now = Date.now();
  return [
    {
      id: 'inv-seed-001',
      invoiceNumber: 'INV-2026-001',
      status: 'sent',
      language: 'en',
      countryCode: 'US',
      currency: 'USD',
      issueDate: '2026-12-04',
      dueDate: '2026-12-18',
      senderName: 'Alex Mercer Design',
      senderEmail: 'alex@mercerdesign.co',
      senderPhone: '+1 (415) 555-0192',
      senderAddress: '210 Mission St, Suite 400\nSan Francisco, CA 94105',
      senderTaxId: 'US-EIN 84-2910482',
      clientName: 'Elena Rostova',
      clientCompany: 'Northstar Product Studio',
      clientEmail: 'billing@northstar.studio',
      clientAddress: '548 Market St, PMB 4120\nSan Francisco, CA 94104',
      discountType: 'percent',
      discountValue: 5,
      taxRate: 8.5,
      taxLabel: 'Sales Tax',
      notes: 'Thank you for partnering on the Q4 design system overhaul.',
      paymentTerms: 'Net 14 days via ACH transfer or wire.',
      accentColor: '#0f172a',
      items: [
        {
          id: 'item-1',
          description: 'Design System Architecture & Token Specification',
          quantity: 24,
          rate: 145,
        },
        {
          id: 'item-2',
          description: 'Interactive Component Library (Figma & React)',
          quantity: 16,
          rate: 150,
        },
        {
          id: 'item-3',
          description: 'Accessibility Audit & Documentation Handoff',
          quantity: 1,
          rate: 850,
        },
      ],
      createdAtMs: now - 86400000 * 7,
      updatedAtMs: now - 86400000 * 2,
    },
    {
      id: 'inv-seed-002',
      invoiceNumber: 'INV-2026-002',
      status: 'draft',
      language: 'zh-CN',
      countryCode: 'CN',
      currency: 'CNY',
      issueDate: '2026-12-10',
      dueDate: '2026-12-24',
      senderName: '陈默独立设计工作室',
      senderEmail: 'hello@chenstudio.cn',
      senderPhone: '+86 138-0013-8000',
      senderAddress: '上海市静安区南京西路 1266 号恒隆广场 1 期 18 楼',
      senderTaxId: '91310106MA1F88920X',
      clientName: '林思远',
      clientCompany: '星图数字科技有限公司',
      clientEmail: 'finance@xingtu-tech.cn',
      clientAddress: '北京市朝阳区建国门外大街 1 号国贸大厦 A 座 22 层',
      discountType: 'percent',
      discountValue: 5,
      taxRate: 6,
      taxLabel: '增值税',
      notes: '感谢贵司对本季度产品改版项目的信任，如有开票抬头或银行回单需求请随时联系。',
      paymentTerms: '请于开票日起 14 个工作日内对公转账至招商银行上海静安支行账户。',
      accentColor: '#1d4ed8',
      items: [
        {
          id: 'item-cn-1',
          description: '企业级设计系统规范与多端组件库重构（Figma + React）',
          quantity: 1,
          rate: 18000,
        },
        {
          id: 'item-cn-2',
          description: '数据看板核心交互原型与前端高保真交付',
          quantity: 32,
          rate: 450,
        },
        {
          id: 'item-cn-3',
          description: '多语言排版适配与 PDF 打印样式专项优化',
          quantity: 1,
          rate: 3600,
        },
      ],
      createdAtMs: now - 86400000 * 2,
      updatedAtMs: now - 3600000 * 5,
    },
    {
      id: 'inv-seed-003',
      invoiceNumber: 'INV-2026-003',
      status: 'paid',
      language: 'zh-TW',
      countryCode: 'TW',
      currency: 'TWD',
      issueDate: '2026-11-20',
      dueDate: '2026-12-04',
      senderName: '林語柔互動設計工作室',
      senderEmail: 'hello@yurudesign.tw',
      senderPhone: '+886 2-2345-6789',
      senderAddress: '台北市大安區敦化南路二段 76 號 11 樓',
      senderTaxId: '統一編號 83920145',
      clientName: '陳柏宇',
      clientCompany: '澄海互動科技股份有限公司',
      clientEmail: 'ap@chenghai.tw',
      clientAddress: '台北市信義區松仁路 100 號 16 樓',
      discountType: 'fixed',
      discountValue: 2000,
      taxRate: 5,
      taxLabel: '營業稅',
      notes: '第二階段里程碑款項已核對無誤，感謝合作。',
      paymentTerms: '已於 2026-12-01 透過玉山銀行電匯完成付款。',
      accentColor: '#15803d',
      items: [
        {
          id: 'item-tw-1',
          description: 'SaaS 帳務管理介面設計與 RWD 響應式切版',
          quantity: 40,
          rate: 1800,
        },
        {
          id: 'item-tw-2',
          description: '設計交付文件與工程團隊走查支援',
          quantity: 1,
          rate: 12000,
        },
      ],
      createdAtMs: now - 86400000 * 20,
      updatedAtMs: now - 86400000 * 9,
    },
    {
      id: 'inv-seed-004',
      invoiceNumber: 'INV-2026-004',
      status: 'paid',
      language: 'en',
      countryCode: 'GB',
      currency: 'GBP',
      issueDate: '2026-11-12',
      dueDate: '2026-11-26',
      senderName: 'Alex Mercer Design',
      senderEmail: 'alex@mercerdesign.co',
      senderPhone: '+44 20 7946 0192',
      senderAddress: '14 Clerkenwell Green\nLondon EC1R 0DP, UK',
      senderTaxId: 'GB123456789',
      clientName: 'Oliver Bennett',
      clientCompany: 'Thames Ledger Ltd.',
      clientEmail: 'accounts@thamesledger.co.uk',
      clientAddress: '30 St Mary Axe\nLondon EC3A 8BF, UK',
      discountType: 'fixed',
      discountValue: 0,
      taxRate: 20,
      taxLabel: 'VAT',
      notes: 'Milestone 2 completed ahead of schedule.',
      paymentTerms: 'Paid in full via Faster Payments.',
      accentColor: '#334155',
      items: [
        {
          id: 'item-gb-1',
          description: 'Financial Reporting UX & Chart System',
          quantity: 20,
          rate: 130,
        },
      ],
      createdAtMs: now - 86400000 * 28,
      updatedAtMs: now - 86400000 * 14,
    },
  ];
}

export function createBlankInvoice(
  invoiceNumber: string,
  language: LanguageCode,
  senderDefaults?: Partial<Invoice>
): Invoice {
  const today = new Date();
  const due = new Date(today.getTime() + 14 * 86400000);
  const toIsoDate = (d: Date) => d.toISOString().slice(0, 10);
  const now = Date.now();

  const defaultCountry =
    language === 'zh-CN'
      ? 'CN'
      : language === 'zh-TW'
        ? 'TW'
        : language === 'ja'
          ? 'JP'
          : language === 'ko'
            ? 'KR'
            : language === 'de'
              ? 'DE'
              : language === 'fr'
                ? 'FR'
                : language === 'es'
                  ? 'ES'
                  : language === 'it'
                    ? 'IT'
                    : language === 'pt'
                      ? 'BR'
                      : language === 'ar'
                        ? 'AE'
                        : 'US';
  const preset = getCountryPreset(defaultCountry);

  const defaultTermsByLang: Record<LanguageCode, string> = {
    en: 'Net 14 days via bank transfer or ACH.',
    'zh-CN': '请在开票后 14 个工作日内通过银行对公转账支付。',
    'zh-TW': '請於開立日起 14 日內透過銀行匯款支付。',
    ja: '発行日より14日以内にお振込みをお願いいたします。',
    ko: '발행일로부터 14일 이내에 계좌 이체로 결제 부탁드립니다.',
    es: 'Pago a 14 días mediante transferencia bancaria.',
    fr: 'Règlement sous 14 jours par virement bancaire.',
    de: 'Zahlbar innerhalb von 14 Tagen per Überweisung.',
    pt: 'Pagamento em 14 dias via PIX ou transferência bancária.',
    it: 'Bonifico bancario entro 14 giorni dalla data fattura.',
    ar: 'يستحق الدفع خلال 14 يوماً عبر التحويل البنكي.',
  };

  return {
    id: `inv-${now}-${Math.random().toString(36).slice(2, 7)}`,
    invoiceNumber,
    status: 'draft',
    language,
    countryCode: preset?.code || 'US',
    currency: preset?.currency || senderDefaults?.currency || 'USD',
    issueDate: toIsoDate(today),
    dueDate: toIsoDate(due),
    senderName: senderDefaults?.senderName ?? 'Alex Mercer Design',
    senderEmail: senderDefaults?.senderEmail ?? 'alex@mercerdesign.co',
    senderPhone: senderDefaults?.senderPhone ?? '+1 (415) 555-0192',
    senderAddress: senderDefaults?.senderAddress ?? '210 Mission St, Suite 400\nSan Francisco, CA 94105',
    senderTaxId: senderDefaults?.senderTaxId ?? preset?.taxIdExample ?? 'US-EIN 84-2910482',
    clientName: '',
    clientCompany: '',
    clientEmail: '',
    clientAddress: '',
    discountType: 'percent',
    discountValue: 0,
    taxRate: preset?.defaultTaxRate ?? 0,
    taxLabel: preset?.taxLabel ?? 'Tax',
    notes: '',
    paymentTerms: defaultTermsByLang[language] || defaultTermsByLang.en,
    accentColor: '#0f172a',
    items: [
      {
        id: `item-${now}`,
        description: '',
        quantity: 1,
        rate: 0,
      },
    ],
    createdAtMs: now,
    updatedAtMs: now,
  };
}
