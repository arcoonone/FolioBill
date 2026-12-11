# FolioBill

FolioBill is a multilingual freelance invoice generator and payment tracker built for independent professionals and small studios. It features live calculation and print-ready previewing, one-click PDF export, multi-currency tracking across Draft, Sent, and Paid statuses, and optional Firebase cloud synchronization.

## Features

- **Split-Pane Invoice Studio**: Edit client details, sender info, line items (quantity, rate, line totals), discounts (percentage or fixed amount), and customizable tax labels and rates on the left while viewing a live, print-ready invoice sheet on the right.
- **19 Country & Tax Presets**: Quickly switch regional presets for the US, China Mainland, Hong Kong, Taiwan, Singapore, Japan, South Korea, the UK, Germany, France, Spain, Italy, Switzerland, Canada, Australia, Brazil, Mexico, India, and the UAE—automatically setting default currency, document language, tax label (Sales Tax, VAT, GST, MwSt., TVA, IVA, Consumption Tax, Business Tax, ISS), tax rate, and tax ID placeholder format—or enter fully custom settings for any other country.
- **11 Languages with RTL Support**: Supports English, Simplified Chinese (`zh-CN`), Traditional Chinese (`zh-TW`), Japanese, Korean, Spanish, French, German, Portuguese, Italian, and Arabic (with automatic right-to-left layout direction). Interface language and per-invoice document language can be configured independently.
- **18 Supported Currencies**: Formats amounts accurately across `USD`, `CNY`, `HKD`, `TWD`, `EUR`, `GBP`, `JPY`, `KRW`, `SGD`, `CAD`, `AUD`, `CHF`, `BRL`, `MXN`, `INR`, `AED`, `THB`, and `MYR` (with zero-decimal formatting for `JPY` and `KRW`).
- **PDF Export & Print Layout**: Exports multi-language invoice sheets directly to PDF via `html2canvas-pro` and `jspdf`, paired with dedicated `@media print` styling for clean A4/Letter browser printing.
- **Invoice Status Tracker**: Aggregates Draft, Sent, and Paid totals per currency, with status filtering, search by invoice number or client, inline status updates, invoice duplication, and per-row PDF export.
- **Offline-First Storage & Optional Cloud Sync**: Persists data immediately in `localStorage` with multi-language sample invoices included out of the box, and syncs across devices via Google Sign-In with Firebase Authentication and Cloud Firestore.
- **Built-In SEO & Static Hosting Readiness**: Dynamically updates `<title>`, `<meta name="description">`, OpenGraph/Twitter share cards, and JSON-LD structured data by view and language, and includes `public/_redirects`, `public/_headers`, `public/robots.txt`, and `public/sitemap.xml`.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`), Lucide Icons
- **PDF Generation**: `html2canvas-pro`, `jspdf`
- **Auth & Database**: Firebase Authentication, Cloud Firestore
- **Testing**: Node.js built-in test runner (`node:test`) via `tsx`

## Project Structure

```text
.
├── index.html                  # HTML entry with SEO, OpenGraph, and JSON-LD metadata
├── public/
│   ├── favicon.svg             # Application icon
│   ├── robots.txt              # Search crawler directives
│   ├── sitemap.xml             # XML sitemap
│   ├── _redirects              # SPA fallback routing rule for Cloudflare Pages
│   └── _headers                # Security headers and cache-control rules
├── src/
│   ├── App.tsx                 # Main workspace shell, language switcher, and sync state
│   ├── components/
│   │   ├── InvoiceEditor.tsx   # Form editor for invoice details, presets, items, and tax
│   │   ├── InvoicePreview.tsx  # Live print/PDF invoice sheet with RTL support
│   │   ├── InvoiceTracker.tsx  # Multi-currency KPI cards, filters, and invoice table
│   │   └── ErrorBoundary.tsx   # Top-level React error boundary
│   ├── services/
│   │   ├── firebase.ts         # Firebase initialization and Firestore CRUD helpers
│   │   └── pdfExport.ts        # Client-side PDF rendering service
│   ├── types/
│   │   └── invoice.ts          # TypeScript types for invoices, languages, and summaries
│   └── utils/
│       ├── countries.ts        # 19 country/tax presets and 18 supported currencies
│       ├── i18n.ts             # UI and invoice document translations for 11 languages
│       ├── invoiceMath.ts      # Line-item math, totals, currency breakdown, and validation
│       ├── invoiceMath.test.ts # Unit tests for math, presets, i18n, and SEO metadata
│       ├── seedInvoices.ts     # Initial sample invoices across multiple regions
│       └── seo.ts              # Dynamic document title and meta tag synchronization
├── firestore.rules             # User-scoped Firestore security rules
├── firebase-blueprint.json     # Firestore data schema blueprint
└── package.json
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Development Server

```bash
npm run dev
```

The development server listens on `http://localhost:3000`.

### 3. Run Tests, Type-Checking, and Production Build

```bash
# Run unit tests for calculations, presets, translations, and SEO metadata
npx tsx --test src/utils/invoiceMath.test.ts

# Run TypeScript type-checking
npm run lint

# Build production bundle into dist/
npm run build
```

## Deploying to Cloudflare Pages via GitHub

FolioBill compiles into a static single-page application (`dist/`) and includes `public/_redirects` and `public/_headers` for Cloudflare Pages compatibility:

1. Push this repository to GitHub.
2. Open the Cloudflare Dashboard and go to **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
3. Select your repository and configure the build settings:
   - **Framework preset**: `Vite` (or `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Click **Save and Deploy**.

### Post-Deployment Checklist

- **Firebase Authorized Domains**: If you use Google Sign-In and Cloud Firestore sync on a deployed domain, add your `*.pages.dev` or custom domain under Firebase Console -> **Authentication** -> **Settings** -> **Authorized domains**.
- **Sitemap & Robots URLs**: Update the base domain inside `public/sitemap.xml` and `public/robots.txt` to match your live production URL.

## Disclaimer

FolioBill generates commercial invoices intended for freelance billing, international client settlements, and general project bookkeeping. If your jurisdiction mandates issuing government-certified e-invoices through an official tax authority portal, please continue to submit official filings through your local tax system.
