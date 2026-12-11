# FolioBill

FolioBill 是一款面向自由职业者与独立工作室的多语言发票生成与收款追踪工具。支持实时排版与税费计算、A4 打印、一键导出 PDF、按状态（草稿 / 已发送 / 已付款）按币种汇总追踪账单，并可选通过 Firebase 实现跨设备云端同步。

## 核心功能

- **双栏工作台（Invoice Studio）**：左侧表单编辑客户信息、收款方资料、服务明细行（数量 / 单价 / 金额）、折扣（百分比或固定金额）、自定义税费标签与税率，右侧实时呈现可打印的发票视图。
- **19 个国家/地区税制预设**：一键切换不同国家或地区的默认货币、文档语言、税费标签（如增值税、營業稅、消費税、부가가치세、VAT、GST、MwSt.、TVA、IVA 等）及税号格式示例，同时支持自定义任意国家的币种与税费名称。
- **11 种语言与 RTL 排版支持**：支持 `English`、`简体中文`、`繁體中文`、`日本語`、`한국어`、`Español`、`Français`、`Deutsch`、`Português`、`Italiano` 及 `العربية`（自动切换 RTL 从右到左排版），界面语言与单张发票文档语言可独立设置。
- **18 种常用货币格式化**：涵盖 `USD`、`CNY`、`HKD`、`TWD`、`EUR`、`GBP`、`JPY`、`KRW`、`SGD`、`CAD`、`AUD`、`CHF`、`BRL`、`MXN`、`INR`、`AED`、`THB`、`MYR`（其中 `JPY` / `KRW` 自动按零小数位格式展示）。
- **PDF 导出与直接打印**：内置基于 `html2canvas-pro` 与 `jspdf` 的前端 PDF 导出，支持中文、日文、韩文、阿拉伯文等字符清晰渲染，并配有 `@media print` 专属打印样式。
- **账单追踪看板（Invoice Tracker）**：按 **Draft（草稿）**、**Sent（已发送）**、**Paid（已付款）** 与多币种分别汇总统计收款与待收金额，支持快速搜索、状态切换、复制开票、编辑与直接导出单行 PDF。
- **本地离线优先 + 可选云端同步**：未登录状态下自动使用 `localStorage` 本地保存并预置多语言示例账单（含中国大陆 `CNY` 与中国台湾 `TWD` 中文示例）；登录 Google 账号后通过 Firebase Auth + Firestore 安全同步至云端。
- **站内 SEO 与静态托管就绪**：支持多语言动态更新 `<title>`、`<meta name="description">`、OpenGraph / Twitter 社交卡片、JSON-LD 结构化数据，并包含 `public/_redirects`、`public/_headers`、`public/robots.txt` 与 `public/sitemap.xml`。

## 技术栈

- **前端框架**：React 19 + TypeScript + Vite 8
- **样式方案**：Tailwind CSS v4（`@tailwindcss/vite`）+ Lucide Icons
- **PDF 导出**：`html2canvas-pro` + `jspdf`
- **云端数据与认证**：Firebase Authentication + Cloud Firestore
- **测试工具**：Node.js 内置 `node:test`（通过 `tsx` 运行）

## 目录结构

```text
.
├── index.html                  # HTML 入口与 SEO / OpenGraph / JSON-LD 元数据
├── public/
│   ├── favicon.svg             # 应用图标
│   ├── robots.txt              # 搜索引擎爬虫配置
│   ├── sitemap.xml             # 站点地图
│   ├── _redirects              # Cloudflare Pages SPA 路由重写规则
│   └── _headers                # 安全响应头与静态资源缓存策略
├── src/
│   ├── App.tsx                 # 主应用状态管理、语言切换与云同步入口
│   ├── components/
│   │   ├── InvoiceEditor.tsx   # 发票编辑表单（国家预设、明细行、折扣与税费）
│   │   ├── InvoicePreview.tsx  # 实时打印/导出级发票预览（含 RTL 支持）
│   │   ├── InvoiceTracker.tsx  # 多币种账单状态追踪看板与筛选表格
│   │   └── ErrorBoundary.tsx   # 全局错误边界
│   ├── services/
│   │   ├── firebase.ts         # Firebase 初始化与用户发票读写接口
│   │   └── pdfExport.ts        # PDF 导出服务
│   ├── types/
│   │   └── invoice.ts          # 发票、语言、币种与汇总统计类型定义
│   └── utils/
│       ├── countries.ts        # 19 个国家/税制预设与 18 种货币列表
│       ├── i18n.ts             # 11 种语言的界面与发票文本字典
│       ├── invoiceMath.ts      # 行项目、折扣、税费、多币种汇总及校验逻辑
│       ├── invoiceMath.test.ts # 核心计算、预设、i18n 与 SEO 单元测试
│       ├── seedInvoices.ts     # 默认多语言示例发票数据（含简/繁中文示例）
│       └── seo.ts              # 按视图与语言同步页面 SEO 元数据
├── firestore.rules             # Firestore 用户隔离与字段级安全规则
├── firebase-blueprint.json     # Firestore 数据结构与约束蓝图
└── package.json
```

## 本地开发与校验

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

默认监听 `http://localhost:3000`。

### 3. 运行单元测试、类型检查与构建

```bash
# 运行核心数学计算、国家预设、i18n 与 SEO 单元测试
npx tsx --test src/utils/invoiceMath.test.ts

# TypeScript 类型检查
npm run lint

# 生产环境构建（输出至 dist/）
npm run build
```

## 部署到 Cloudflare Pages

本项目为纯静态单页应用（SPA），`public/_redirects` 与 `public/_headers` 已预先配置好路由回退与安全头，可直接通过 GitHub 接入 Cloudflare Pages：

1. 将代码推送至你的 GitHub 仓库。
2. 登录 Cloudflare Dashboard，进入 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
3. 选择仓库后配置构建参数：
   - **Framework preset**：`Vite`（或 `None`）
   - **Build command**：`npm run build`
   - **Build output directory**：`dist`
4. 点击 **Save and Deploy** 完成部署。

### 部署后常见检查项

- **Firebase Authorized Domains**：如需在生产域名下使用 Google 登录与 Firestore 云同步，请前往 Firebase Console → **Authentication** → **Settings** → **Authorized domains**，将你的 `*.pages.dev` 或自定义域名加入授权列表。
- **站点地图域名替换**：发布到正式域名后，建议将 `public/sitemap.xml` 与 `public/robots.txt` 中的站点地址更新为你的实际生产域名。

## 免责声明

本工具生成的商业发票（Commercial Invoice）适用于自由职业请款、海外客户结算及常规项目对账。若您所在国家或地区要求通过官方税务平台开具法定电子发票（如中国大陆增值税专用发票 / 数电发票），仍需以当地税务系统开具的凭证为准。
