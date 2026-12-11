import type { LanguageCode } from '../types/invoice';

export interface SeoCopy {
  titleStudio: string;
  titleTracker: string;
  description: string;
}

export const SEO_COPY: Record<LanguageCode, SeoCopy> = {
  en: {
    titleStudio: 'FolioBill — Freelance Invoice Generator & Tracker',
    titleTracker: 'Invoice Tracker | FolioBill',
    description:
      'Create print-ready freelance invoices with live calculations, export to PDF, track Draft, Sent, and Paid statuses, and switch languages effortlessly.',
  },
  'zh-CN': {
    titleStudio: 'FolioBill — 自由职业发票生成与账单追踪工具',
    titleTracker: '发票管理与收款追踪 | FolioBill',
    description:
      '在线创建可打印的自由职业发票，实时计算折扣与税费、一键导出 PDF，按草稿、已发送、已付款追踪账单，支持多语言切换。',
  },
  'zh-TW': {
    titleStudio: 'FolioBill — 自由接案發票產生與帳務追蹤工具',
    titleTracker: '發票管理與收款追蹤 | FolioBill',
    description:
      '線上建立可列印的自由接案發票，即時計算折扣與稅額、一鍵匯出 PDF，依草稿、已寄出與已付款追蹤帳單，支援多語言切換。',
  },
  ja: {
    titleStudio: 'FolioBill — フリーランス向け請求書作成・管理ツール',
    titleTracker: '請求書トラッカー | FolioBill',
    description:
      '割引や消費税をリアルタイム計算して請求書を作成・PDF出力。下書き・送付済み・入金済みのステータス管理と多言語切り替えに対応。',
  },
  ko: {
    titleStudio: 'FolioBill — 프리랜서 인보이스 생성 및 정산 관리',
    titleTracker: '인보이스 트래커 | FolioBill',
    description:
      '할인과 부가가치세를 실시간 계산하여 인보이스를 작성하고 PDF로 내보내세요. 임시저장, 발송됨, 결제완료 상태 추적을 지원합니다.',
  },
  es: {
    titleStudio: 'FolioBill — Generador y Control de Facturas Freelance',
    titleTracker: 'Control de Facturas | FolioBill',
    description:
      'Crea facturas listas para imprimir con cálculo en vivo, exporta a PDF, gestiona estados Borrador, Enviada y Pagada y cambia de idioma.',
  },
  fr: {
    titleStudio: 'FolioBill — Générateur et Suivi de Factures Freelance',
    titleTracker: 'Suivi des Factures | FolioBill',
    description:
      'Créez des factures prêtes à imprimer avec calcul en direct, exportez en PDF, suivez Brouillon, Envoyée et Payée et changez de langue.',
  },
  de: {
    titleStudio: 'FolioBill — Rechnungsgenerator & Tracker für Freelancer',
    titleTracker: 'Rechnungsübersicht | FolioBill',
    description:
      'Erstellen Sie druckfertige Rechnungen mit Live-Berechnung, PDF-Export, Status-Tracking (Entwurf, Gesendet, Bezahlt) und Mehrsprachigkeit.',
  },
  pt: {
    titleStudio: 'FolioBill — Gerador e Controle de Faturas Freelance',
    titleTracker: 'Controle de Faturas | FolioBill',
    description:
      'Crie faturas prontas para impressão com cálculo em tempo real, exporte em PDF, acompanhe Rascunho, Enviada e Paga em vários idiomas.',
  },
  it: {
    titleStudio: 'FolioBill — Generatore e Gestione Fatture Freelance',
    titleTracker: 'Gestione Fatture | FolioBill',
    description:
      'Crea fatture pronte per la stampa con calcolo dal vivo, esporta in PDF, monitora Bozza, Inviata e Pagata in più lingue.',
  },
  ar: {
    titleStudio: 'FolioBill — أداة إنشاء ومتابعة الفواتير للمستقلين',
    titleTracker: 'متابعة الفواتير | FolioBill',
    description:
      'أنشئ فواتير احترافية جاهزة للطباعة مع حساب فوري للخصم والضريبة، وتصدير PDF، ومتابعة حالة المسودة والمرسلة والمدفوعة بعدة لغات.',
  },
};

export function getSeoMetadata(lang: LanguageCode, view: 'studio' | 'tracker') {
  const copy = SEO_COPY[lang] || SEO_COPY.en;
  return {
    title: view === 'tracker' ? copy.titleTracker : copy.titleStudio,
    description: copy.description,
    lang,
  };
}

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

export function syncDocumentSeo(lang: LanguageCode, view: 'studio' | 'tracker') {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const meta = getSeoMetadata(lang, view);
  const canonicalUrl = `${window.location.origin}${window.location.pathname}`;

  document.documentElement.lang = meta.lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = meta.title;

  setMetaContent('meta[name="description"]', meta.description);
  setMetaContent('meta[property="og:title"]', meta.title);
  setMetaContent('meta[property="og:description"]', meta.description);
  setMetaContent('meta[name="twitter:title"]', meta.title);
  setMetaContent('meta[name="twitter:description"]', meta.description);

  let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (!ogUrl) {
    ogUrl = document.createElement('meta');
    ogUrl.setAttribute('property', 'og:url');
    document.head.appendChild(ogUrl);
  }
  ogUrl.setAttribute('content', canonicalUrl);

  let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);
}
