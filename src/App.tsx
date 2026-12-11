import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Check, Cloud, Download, Globe, LogOut, Plus, Printer, Save } from 'lucide-react';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoicePreview } from './components/InvoicePreview';
import { InvoiceTracker } from './components/InvoiceTracker';
import {
  auth,
  deleteUserInvoice,
  loadUserInvoices,
  saveUserInvoice,
  signInWithGoogle,
  signOutUser,
  updateUserInvoiceStatus,
} from './services/firebase';
import { exportElementToPdf } from './services/pdfExport';
import type { Invoice, InvoiceStatus, LanguageCode } from './types/invoice';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from './utils/i18n';
import {
  generateNextInvoiceNumber,
  validateInvoiceForSave,
  type ValidationErrorKey,
} from './utils/invoiceMath';
import { createBlankInvoice, createSeedInvoices } from './utils/seedInvoices';
import { syncDocumentSeo } from './utils/seo';

const STORAGE_INVOICES_KEY = 'foliobill_invoices_v2';
const STORAGE_LANG_KEY = 'foliobill_lang_v1';

type ActiveView = 'studio' | 'tracker';
type MobileStudioTab = 'edit' | 'preview';

function loadInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY) as LanguageCode | null;
    if (saved && saved in TRANSLATIONS) return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function loadInitialInvoices(): Invoice[] {
  try {
    const raw = localStorage.getItem(STORAGE_INVOICES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore parse errors
  }
  return createSeedInvoices();
}

export default function App() {
  const [uiLang, setUiLang] = useState<LanguageCode>(loadInitialLanguage);
  const [invoices, setInvoices] = useState<Invoice[]>(loadInitialInvoices);
  const [activeView, setActiveView] = useState<ActiveView>('studio');
  const [mobileTab, setMobileTab] = useState<MobileStudioTab>('edit');
  const [activeInvoiceId, setActiveInvoiceId] = useState<string>(() => loadInitialInvoices()[0]?.id || '');
  const [draftInvoice, setDraftInvoice] = useState<Invoice>(() => {
    const list = loadInitialInvoices();
    return list[0] || createBlankInvoice('INV-2026-001', 'en');
  });
  const [validationErrors, setValidationErrors] = useState<ValidationErrorKey[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [offscreenExportInvoice, setOffscreenExportInvoice] = useState<Invoice | null>(null);

  const previewSheetRef = useRef<HTMLDivElement | null>(null);
  const offscreenSheetRef = useRef<HTMLDivElement | null>(null);

  const t = useMemo(() => TRANSLATIONS[uiLang] || TRANSLATIONS.en, [uiLang]);

  // Persist language choice locally and sync document SEO metadata
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, uiLang);
    } catch {
      // ignore
    }
    syncDocumentSeo(uiLang, activeView);
  }, [uiLang, activeView]);

  // Persist invoices locally when unauthenticated
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(STORAGE_INVOICES_KEY, JSON.stringify(invoices));
      } catch {
        // ignore
      }
    }
  }, [invoices, user]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load invoices from Firestore once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    loadUserInvoices(user.uid)
      .then((cloudInvoices) => {
        if (cancelled) return;
        if (cloudInvoices.length > 0) {
          setInvoices(cloudInvoices);
          setActiveInvoiceId(cloudInvoices[0].id);
          setDraftInvoice(cloudInvoices[0]);
        }
        setCloudError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setCloudError(err instanceof Error ? err.message : 'Failed to load cloud invoices.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleLanguageSwitch = useCallback(
    (newLang: LanguageCode) => {
      setUiLang(newLang);
      setDraftInvoice((prev) => ({
        ...prev,
        language: newLang,
        updatedAtMs: Date.now(),
      }));
    },
    []
  );

  const handleSelectInvoice = useCallback(
    (invoiceId: string) => {
      const found = invoices.find((inv) => inv.id === invoiceId);
      if (found) {
        setActiveInvoiceId(found.id);
        setDraftInvoice(found);
        setValidationErrors([]);
        setActiveView('studio');
      }
    },
    [invoices]
  );

  const handleCreateNewInvoice = useCallback(() => {
    const nextNum = generateNextInvoiceNumber(invoices);
    const senderTemplate = invoices[0];
    const fresh = createBlankInvoice(nextNum, uiLang, senderTemplate);
    setDraftInvoice(fresh);
    setActiveInvoiceId(fresh.id);
    setValidationErrors([]);
    setActiveView('studio');
    setMobileTab('edit');
  }, [invoices, uiLang]);

  const handleDraftChange = useCallback((updated: Invoice) => {
    setDraftInvoice(updated);
    setJustSaved(false);
    // Keep saved list synchronized in-place if the invoice already exists
    setInvoices((prev) => {
      const exists = prev.some((inv) => inv.id === updated.id);
      if (!exists) return prev;
      return prev.map((inv) => (inv.id === updated.id ? updated : inv));
    });
  }, []);

  const handleSaveInvoice = useCallback(async () => {
    const check = validateInvoiceForSave(draftInvoice);
    if (!check.valid) {
      setValidationErrors(check.errorKeys);
      return;
    }
    setValidationErrors([]);

    const now = Date.now();
    const toSave: Invoice = {
      ...draftInvoice,
      updatedAtMs: now,
    };

    const isNew = !invoices.some((inv) => inv.id === toSave.id);
    setInvoices((prev) => {
      if (isNew) return [toSave, ...prev];
      return prev.map((inv) => (inv.id === toSave.id ? toSave : inv));
    });
    setDraftInvoice(toSave);
    setActiveInvoiceId(toSave.id);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2000);

    if (user) {
      await saveUserInvoice(user.uid, toSave, isNew);
    }
  }, [draftInvoice, invoices, user]);

  const handleStatusChange = useCallback(
    async (invoiceId: string, status: InvoiceStatus) => {
      const now = Date.now();
      setInvoices((prev) =>
        prev.map((inv) => (inv.id === invoiceId ? { ...inv, status, updatedAtMs: now } : inv))
      );
      if (draftInvoice.id === invoiceId) {
        setDraftInvoice((prev) => ({ ...prev, status, updatedAtMs: now }));
      }
      if (user) {
        await updateUserInvoiceStatus(user.uid, invoiceId, status);
      }
    },
    [draftInvoice.id, user]
  );

  const handleDuplicateInvoice = useCallback(
    async (invoiceId: string) => {
      const source = invoices.find((inv) => inv.id === invoiceId);
      if (!source) return;
      const now = Date.now();
      const copy: Invoice = {
        ...source,
        id: `inv-${now}-${Math.random().toString(36).slice(2, 6)}`,
        invoiceNumber: generateNextInvoiceNumber(invoices),
        status: 'draft',
        createdAtMs: now,
        updatedAtMs: now,
      };
      setInvoices((prev) => [copy, ...prev]);
      setDraftInvoice(copy);
      setActiveInvoiceId(copy.id);
      setActiveView('studio');
      if (user) {
        await saveUserInvoice(user.uid, copy, true);
      }
    },
    [invoices, user]
  );

  const handleDeleteInvoice = useCallback(
    async (invoiceId: string) => {
      const remaining = invoices.filter((inv) => inv.id !== invoiceId);
      setInvoices(remaining);
      if (draftInvoice.id === invoiceId) {
        if (remaining.length > 0) {
          setDraftInvoice(remaining[0]);
          setActiveInvoiceId(remaining[0].id);
        } else {
          const fresh = createBlankInvoice(generateNextInvoiceNumber([]), uiLang);
          setDraftInvoice(fresh);
          setActiveInvoiceId(fresh.id);
        }
      }
      if (user) {
        await deleteUserInvoice(user.uid, invoiceId);
      }
    },
    [draftInvoice.id, invoices, uiLang, user]
  );

  const handleExportCurrentPdf = useCallback(async () => {
    if (!previewSheetRef.current || isExporting) return;
    setIsExporting(true);
    try {
      await exportElementToPdf(
        previewSheetRef.current,
        draftInvoice.invoiceNumber || 'invoice'
      );
    } finally {
      setIsExporting(false);
    }
  }, [draftInvoice.invoiceNumber, isExporting]);

  const handleExportRowPdf = useCallback(
    async (invoiceId: string) => {
      const target = invoices.find((inv) => inv.id === invoiceId);
      if (!target || isExporting) return;
      setIsExporting(true);
      setOffscreenExportInvoice(target);
      window.setTimeout(async () => {
        try {
          if (offscreenSheetRef.current) {
            await exportElementToPdf(
              offscreenSheetRef.current,
              target.invoiceNumber || 'invoice'
            );
          }
        } finally {
          setOffscreenExportInvoice(null);
          setIsExporting(false);
        }
      }, 120);
    },
    [invoices, isExporting]
  );

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleSignIn = useCallback(async () => {
    try {
      setCloudError(null);
      await signInWithGoogle();
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Sign-in cancelled.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    const localList = loadInitialInvoices();
    setInvoices(localList);
    if (localList[0]) {
      setDraftInvoice(localList[0]);
      setActiveInvoiceId(localList[0].id);
    }
  }, []);

  return (
    <div
      dir={uiLang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-slate-50 text-slate-900 flex flex-col"
    >
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (Concise Nav Links) — Zone 3 (1 Primary CTA) */}
      <header className="no-print bg-white border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('studio');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            FolioBill
          </a>

          <nav className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-medium min-w-0" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => setActiveView('studio')}
              aria-current={activeView === 'studio' ? 'page' : undefined}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'studio'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.navStudio}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('tracker')}
              aria-current={activeView === 'tracker' ? 'page' : undefined}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'tracker'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.navTracker}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleCreateNewInvoice}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              <span>{t.newInvoice}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Toolbar (below top bar) */}
      <div className="no-print bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Language Switcher */}
            <div className="inline-flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              <label htmlFor="ui-language-select" className="sr-only">
                {t.uiLanguageLabel}
              </label>
              <select
                id="ui-language-select"
                aria-label={t.uiLanguageLabel}
                value={uiLang}
                onChange={(e) => handleLanguageSwitch(e.target.value as LanguageCode)}
                className="text-xs font-medium bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>

            {/* Active Invoice Switcher inside Studio */}
            {activeView === 'studio' && invoices.length > 0 && (
              <div className="inline-flex items-center gap-2">
                <label htmlFor="active-invoice-select" className="sr-only">
                  {t.colInvoice}
                </label>
                <select
                  id="active-invoice-select"
                  aria-label={t.colInvoice}
                  value={invoices.some((i) => i.id === activeInvoiceId) ? activeInvoiceId : ''}
                  onChange={(e) => handleSelectInvoice(e.target.value)}
                  className="text-xs font-mono bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 max-w-[220px] truncate focus:border-blue-600 focus:outline-none"
                >
                  {!invoices.some((i) => i.id === activeInvoiceId) && (
                    <option value="">{draftInvoice.invoiceNumber}</option>
                  )}
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} — {inv.clientName || t.statusDraft}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Auth / Cloud Sync Action */}
            {user ? (
              <div className="inline-flex items-center gap-2 text-xs text-slate-600">
                <Cloud className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span className="hidden sm:inline">{t.syncedCloud}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-200/60 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <Cloud className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>{t.signInSync}</span>
              </button>
            )}
          </div>

          {/* Studio Action Buttons */}
          {activeView === 'studio' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveInvoice}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                {justSaved ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span className="text-emerald-700">{t.savedLabel}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                    <span>{t.saveInvoice}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                <span>{t.printInvoice}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCurrentPdf}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isExporting ? t.exportingPdf : t.exportPdf}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {cloudError && (
        <div className="no-print max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="p-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
            {cloudError}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeView === 'studio' ? (
          <div className="space-y-4">
            <h1 className="sr-only">
              FolioBill — {t.navStudio}
            </h1>
            {/* Mobile Edit/Preview Segmented Switch */}
            <div className="no-print lg:hidden flex p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setMobileTab('edit')}
                aria-pressed={mobileTab === 'edit'}
                className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
                  mobileTab === 'edit' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {t.editorTabDetails}
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('preview')}
                aria-pressed={mobileTab === 'preview'}
                className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
                  mobileTab === 'preview' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {t.editorTabPreview}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div
                className={`no-print lg:col-span-6 ${
                  mobileTab === 'edit' ? 'block' : 'hidden lg:block'
                }`}
              >
                <InvoiceEditor
                  invoice={draftInvoice}
                  t={t}
                  validationErrors={validationErrors}
                  onChange={handleDraftChange}
                />
              </div>

              <div
                className={`lg:col-span-6 lg:sticky lg:top-6 ${
                  mobileTab === 'preview' ? 'block' : 'hidden lg:block'
                }`}
              >
                <InvoicePreview invoice={draftInvoice} sheetRef={previewSheetRef} />
              </div>
            </div>
          </div>
        ) : (
          <InvoiceTracker
            invoices={invoices}
            uiLang={uiLang}
            t={t}
            onEdit={handleSelectInvoice}
            onDuplicate={handleDuplicateInvoice}
            onDelete={handleDeleteInvoice}
            onStatusChange={handleStatusChange}
            onExportPdf={handleExportRowPdf}
            onNewInvoice={handleCreateNewInvoice}
          />
        )}
      </main>

      {/* Offscreen preview used only when exporting a PDF directly from Tracker */}
      {offscreenExportInvoice && (
        <div
          aria-hidden="true"
          className="fixed -left-[9999px] top-0 w-[794px] pointer-events-none"
        >
          <InvoicePreview invoice={offscreenExportInvoice} sheetRef={offscreenSheetRef} />
        </div>
      )}
    </div>
  );
}
