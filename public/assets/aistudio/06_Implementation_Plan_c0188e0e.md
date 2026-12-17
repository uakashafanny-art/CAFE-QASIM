# 06 — Implementation Plan (AI Studio ke liye Internal Execution Plan)
**Project:** Cafe Qasim — Website + Admin + POS

> **AI Studio ke liye hidayat:** Ye 6 files (`01_PRD`, `02_TRD`, `03_App_Flow`, `04_UI_UX_Design_Brief`, `05_Backend_Schema`, `06_Implementation_Plan`) ek saath parho. **Poori website ek hi baar mein** neeche di gayi tarteeb se banao. Koi step chhoro nahi. Page names, routes, table/column/function names **exact** in documents se lo. Naya kuch invent mat karo; kuch unclear ho to `01_PRD` ki Assumptions section follow karo.

## 0. Zaroori Qawaid
0. **Design Reference:** In 6 files ke saath ek **7th file `07_Design_Reference.html`** bhi di gayi hai (images hata kar halki ki hui demo). Customer website ka **look, colors, spacing, layout aur animations is file jaise hi** banao; admin panel/POS bhi isi theme mein. **Category banner (video) ka logic/CSS isi file se lo.** Sirf cart/WhatsApp wala logic aur "DEMO" badge copy mat karo; baqi logic in documents ke mutabiq banao. Images ki jagah placeholder rakho.
0b. **Category Banner:** `07_Design_Reference.html` mein har category ke upar **real footage video banner** (`FOOTAGE`, `renderScene()`, `.scene` CSS) hai — ye lazmi banana hai (cartoon/SVG nahi). Default videos 02_TRD section 7b ki `DEFAULT_BANNERS` table se; owner admin se apni video upload kar ke badal sakta hai.
1. Stack: **React + TypeScript + Vite**, Supabase client (`@supabase/supabase-js`), `react-router-dom`, `@tanstack/react-query`, `recharts`, `lucide-react`.
2. **Supabase abhi connect nahi hai.** Code **Supabase-ready** likho (env vars `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), keys hardcode **nahi**. Agar env missing ho to app crash na kare: customer site **mock data** (05 ke seed menu) se chale aur admin par "Supabase connect nahi hai" banner dikhe.
3. Data layer (`src/services/*`) mein **sirf 05_Backend_Schema ke exact table/column/RPC names**. `src/types/db.ts` usi ke mutabiq.
4. Customer site demo `cafe-qasim-demo-realistic` jaisi (04 Design Brief ke colors/typography).
5. Build config: `package.json` mein `"build": "vite build"`, `package-lock.json` ho, `bun.lock`/`bun.lockb` **na ho**, root par `.npmrc` (`legacy-peer-deps=true`), root par `wrangler.jsonc` (assets directory `./dist`, `not_found_handling: single-page-application`); **`public/_redirects` NA banao**, `.env.example` (sirf 2 variables, khali), `.gitignore` mein `.env`.
6. TypeScript errors zero ho; unused imports saaf.

## 1. Build Order

### Step 1 — Project Setup
- Vite React-TS scaffold, dependencies, Tailwind (ya CSS variables), folder structure `02_TRD` section 3 ke mutabiq.
- `src/lib/supabaseClient.ts`, `format.ts` (Rs format, PKT date), `validators.ts` (name/phone/address).
- `src/types/db.ts` (Category, MenuItem, Deal, Settings, Order, OrderItem, Expense, CashClosing, Profile, OrderStatus...).
- `wrangler.jsonc` (02_TRD section 10), `.npmrc`, `.env.example`. **`public/_redirects` nahi.** Docs `01–07` aur koi `aistudio/` folder website ke `public/` ya `src/assets` mein copy na hon.

### Step 2 — Design System & Layout
- CSS variables (04 ki palette), global styles, typography.
- `components/ui`: Button, Input, Modal/BottomSheet, Toast, Skeleton, EmptyState, StatusBadge, ConfirmDialog.
- `App.tsx` mein sab routes (02_TRD section 4), `ProtectedRoute` (role-aware), NotFoundPage.

### Step 3 — Services & Mock Layer
- Har service (02_TRD section 3) is tarah likho ke `isSupabaseConfigured` false ho to **mock data** wapas kare (menu, deals, settings defaults); admin-only operations mock mein "Supabase connect nahi" error den.
- `CartContext` (+ `localStorage` persistence, item aur deal dono), `AuthContext`, `PrinterContext`.

### Step 4 — Customer Website (`/`)
- TopBar (logo, cart pill with count), NavPills (anchors), Hero (zoom + fade-up + subtle steam, chips), Marquee.
- Menu: search + category tabs (Sab, Nashta, Salan, Karahi, BBQ, Fast Food, Chai & Drinks), 2-col grid ItemCard, ItemModal.
- Deals section, Contact section (address, timings, tap-to-call dono phones, WhatsApp button), footer, FloatingCartButton.
- **`CategoryBanner`** (menu grid ke upar, reference jaisa): default stock video + image fallback + caption + "● REAL FOOTAGE" chip; owner ki upload ki hui video/image/none bhi support (02_TRD section 7b).
- Khatam items ki UI, loading skeleton, empty/error states.
- Scroll fade-in (IntersectionObserver), `prefers-reduced-motion` support.

### Step 5 — Cart, Checkout, Tracking
- CartDrawer (qty, remove, subtotal, delivery fee from settings, "Order Karein").
- `/checkout` (name/phone/address/note, validation, COD label, `placeOnlineOrder`), online-orders-off banner, min-order check.
- `/order-success/:orderNo`, `/track` (`trackOrder` + status timeline).

### Step 6 — Admin Auth & Layout
- `/admin/login`: **sirf email + password form** (koi Demo/quick-login buttons nahi, sign-up nahi), neeche **"← Website par wapas jayein"** link (`/`). AuthContext (profiles se role/is_active), logout. Supabase connect na ho to login par sirf message "Supabase connect nahi hai" dikhao, demo login nahi.
- AdminLayout: mobile bottom-nav + desktop sidebar, role-based menu, top bar (new-orders badge, printer status icon, sound toggle).

### Step 7 — POS (`/admin/pos`) + Printing
- **POS layout: Bill Panel upar (sticky), neeche search + PosCategoryTabs + PosItemGrid.** PosCart (qty, remove, clear, discount Rs/%, delivery charges, amount received/change), PosTotals, Bill button (56px) panel ki top bar mein. Ek hi page scroll, nested scrollbars nahi.
- **"Bill" button** → `createCounterOrder` → print → success screen (**Dobara Print**, **Naya Bill**). Double-submit guard, cart failure par bacha rahe.
- `src/printing/*`: `escpos.ts`, `bluetoothPrinter.ts` (Web Bluetooth, BLE service list 02_TRD section 8, chunked write, auto-reconnect), `receipt.ts` (48/32 char layout, ASCII-safe text), `ReceiptPrintView.tsx` (browser-print fallback, 80mm CSS).
- PrinterStatusButton (connect/disconnect/status), unsupported browser (iOS) par warning + fallback.
- Receipt content 01_PRD section 3.4 ke mutabiq (settings se cafe name/address/phones/footer/paper width).

### Step 8 — Orders Management
- `/admin/orders`: filters (source/status/date/search), list (mobile cards / desktop table), pagination.
- `useRealtimeOrders` (Supabase Realtime), naye online order par toast + badge + `useNewOrderSound` ("Enable sound" button se unlock).
- `/admin/orders/:id`: detail, status buttons (valid next step), print/reprint, cancel (owner only, reason), status history.

### Step 9 — Menu & Deals Management (owner)
- `/admin/menu`, `/admin/deals`: list, search, add/edit/delete form, available toggle, active toggle, image upload (client-side resize, `menu-images` bucket), delete-vs-deactivate message.

- `/admin/banners` (`BannersPage`, owner): Sab + har category ke liye type chunna (default/video/image/none), video/image upload (`category-media`, 25 MB limit, poster auto-generate), caption, "Default par wapas", live preview.

### Step 10 — Dashboard, Expenses, Reports, Closing, Settings
- `/admin`: StatCards (total/counter/online sale, orders, expenses, net profit), top 5 items, naye online orders.
- `/admin/expenses`: date picker, add/delete, day total.
- `/admin/reports`: range chooser, summary cards, daily chart, top items chart, **CSV export** (client-side), print view.
- `/admin/closing`: `closingExpected`, actual cash, difference, save, history.
- `/admin/settings`: sab settings fields (04/05 ke mutabiq), save.

### Step 11 — Polish & QA
- Sab pages par loading/empty/error states, offline banner, confirm dialogs, toasts.
- Responsive check (mobile, tablet, desktop), POS tablet landscape.
- Accessibility (labels, alt, focus ring, contrast).
- Performance (lazy images, `React.lazy` admin routes, react-query cache).
- Build verify: `npm run build` bina error ke `dist` banaye.

## 2. Dependencies Between Steps
Step 1 → 2 → 3 sab ke liye buniyad. Step 4/5 (customer) aur 6 (admin shell) ke baad 7–10. Step 7 Step 3 ke `PrinterContext` aur services par depend karta hai. Step 8 ko Step 7 ki printing chahiye.

## 3. Testing Checkpoints (har step ke baad ek nazar)
1. Setup: `npm run dev` bina error.
2. Customer: category filter + search + cart add/remove/qty + localStorage persist.
3. Checkout: validation errors, success page (mock mode mein bhi UI flow chale).
4. Admin guard: login ke baghair `/admin/*` redirect; jis profile ka role `owner` nahi use "Access nahi hai".
5. POS: bill total/discount/change sahi; print fail par bill save message; double tap par duplicate nahi.
6. Orders: status flow sirf valid next step; cancel sirf owner.
7. Reports: CSV download; net profit = total sale − expenses.
8. Build: `npm run build` pass, `wrangler.jsonc` maujood.

## 4. Final Checklist
- [ ] 17 routes (02_TRD section 4) maujood
- [ ] Customer site demo jaisi, 7 category tabs, 3 deals, search
- [ ] Checkout COD-only, `place_online_order` payload 05 ke mutabiq
- [ ] POS + Bluetooth print + browser-print fallback + iOS warning
- [ ] Realtime new-order alert + sound toggle
- [ ] Menu/Deals CRUD + image upload
- [ ] Category banners: reference jaisa real-footage video banner + admin se video/image upload
- [ ] Expenses, Reports (counter/online/total), CSV, Cash closing
- [ ] Settings (delivery fee, min order, online on/off, paper width)
- [ ] Sirf ek owner (admin) login, koi staff/cashier nahi; sab features is ek account mein
- [ ] Mock-data mode jab env missing ho
- [ ] Koi hardcoded Supabase key nahi; `.env.example` maujood
- [ ] `package-lock.json`, `.npmrc`, `wrangler.jsonc` (koi `_redirects` nahi), `npm run build` ok
