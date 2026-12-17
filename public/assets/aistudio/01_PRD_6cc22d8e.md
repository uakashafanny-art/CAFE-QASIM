# 01 — Product Requirements Document (PRD)
**Project:** Cafe Qasim — Website + Admin Panel + Counter Billing (POS)
**Location:** Mazhar Farid Colony, Sadiqabad, Punjab, Pakistan
**Timings:** Roz subah 4:00 AM — raat 12:00 AM (Asia/Karachi)
**Contact numbers:** +92 300 3099954, +92 300 7641905

> Is project ke 6 documents (01_PRD, 02_TRD, 03_App_Flow, 04_UI_UX_Design_Brief, 05_Backend_Schema, 06_Implementation_Plan) aapas mein consistent hain. Page names, routes, roles, table/column names aur env variable names har document mein bilkul same hain.

---

## 1. Purpose & Goals
Cafe Qasim (nashta, salan, karahi, BBQ, fast food, chai) ke liye ek mukammal system:
1. **Customer website** — menu dekhna, cart banana, **website par se order dena (Cash on Delivery)**.
2. **Admin Panel** — menu/deals ka management, orders ka management, expenses, reports.
3. **Counter Billing (POS)** — counter par koi cheez (jaise paratha) lene aaye to staff category kholega, items tap karega, neeche **Bill** dabaye ga aur **Bluetooth thermal printer** se parchi (receipt) nikal aayegi.
4. **Daily management** — counter sale aur online sale **alag alag** aur **mila kar** dikhein; expenses, profit aur daily cash closing.

Goal: owner ko ek hi jagah se poora din ka hisaab aur orders milen; customer ko aasan, tez aur mobile-friendly ordering milay.

## 2. Target Users & Roles
| Role | Kaun | Kya kar sakta hai |
|------|------|-------------------|
| `customer` (guest, **login nahi**) | Website visitor | Menu dekhna, cart, checkout (COD), apna order track karna |
| `cashier` | Counter staff (login zaroori) | POS se bill banana/print/reprint, online orders dekhna aur status badalna, aaj ka apna sale dekhna |
| `owner` | Cafe ka malik (login zaroori) | Cashier ke sab kaam + menu/deals edit, bill cancel, expenses, reports, cash closing, settings, staff list |

Customers ke liye account/login/registration **nahi** hai (v1).

## 3. Features

### 3.1 Customer Website (demo jaisa hi)
- Single-page landing: sections **Home, Menu, Deals, Contact** (sticky top bar + nav pills, anchors `#home #menu #deals #contact`).
- Hero image + "CAFE **QASIM**" heading, chips (e.g. timings/location), scrolling marquee strip.
- Menu: **search box**, category tabs (**Sab, Nashta, Salan, Karahi, BBQ, Fast Food, Chai & Drinks**), 2-column card grid (image, name, rate, badge, "+ Add").
- Item detail modal: bari tasveer, description, quantity (− / +), "Cart Mein Add Karein".
- Deals section: 3 deals (Family, BBQ Platter, Student) — add to cart.
- Cart drawer: quantity change, item hatana, subtotal, **"Order Karein"** (checkout).
- Contact section: address, timings, phone (tap-to-call), WhatsApp button (sirf rabta/inquiry ke liye, **order ka channel nahi**).
- Floating cart button (item count ke saath).
- **Checkout (COD only):** name, phone, address (text), optional note → order place.
- **Order success page:** Order number + "Hum aap se jald rabta karenge" message.
- **Order tracking page:** order number + phone daal kar status dekhna.
- Online ordering **on/off** switch (admin settings) — band ho to checkout disable aur "Abhi orders band hain" message.

### 3.2 Admin Panel (`/admin`) — customer site jaisi hi theme
- Login (email + password, Supabase Auth). Customers admin routes nahi dekh sakte.
- **Dashboard:** aaj ki total sale, counter sale, online sale, orders ki tadad, expenses, net profit, top 5 items, naye online orders ka counter.
- **POS / Counter Sale** (3.3).
- **Orders:** counter + online dono ki list, filter (source, status, date), order detail, status change, receipt reprint, bill cancel (owner only, reason ke saath).
- **Menu Management** (owner): items add/edit/delete, rate, category, badge, description, image upload, "Available / Khatam" toggle, active/inactive.
- **Deals Management** (owner): deals add/edit/delete, price, description, image, active toggle.
- **Expenses** (owner): daily expense entry (title, amount, category, date, note), list, delete.
- **Reports** (owner): daily / weekly / monthly; counter vs online vs total; top items; expenses; net profit; **CSV export** (Excel mein khulta hai) aur print-friendly view.
- **Cash Closing** (owner/cashier entry, owner approve nahi chahiye): din ke end par opening cash, expected cash, actual cash, difference, note.
- **Settings** (owner): cafe name, phones, address, receipt footer message, delivery fee, minimum order, online orders on/off, receipt paper width (58mm/80mm), printer name (display only).
- **Staff** (owner): staff ki list, role dekhna, active/inactive karna. *(Naye staff ke accounts Supabase Auth dashboard se bante hain — dekhein Exclusions.)*

### 3.3 Counter Billing (POS) — sab se zaroori
- Mobile/tablet-first full-screen screen `/admin/pos`.
- Upar category tabs + search; neeche/andar items ka grid; **item par tap = 1 quantity add**, dobara tap = quantity +1.
- Cart panel: quantity −/+, item hatana, **discount (Rs ya %)**, **delivery charges** (agar counter se delivery), subtotal/total live.
- Payment: **Cash** (v1 mein sirf cash). Optional "Amount received" daalne par **change** dikhe.
- **"Bill" button** → order save (`source = counter`, `status = completed`, `payment_status = paid`) → **receipt foran print** (Bluetooth printer).
- Bill ke baad: "Naya Bill" / "Dobara Print".
- Offline/printer disconnect ho to bill phir bhi save ho; "Print dobara karein" option mile.
- Counter ke har bill ka alag **Bill No**.

### 3.4 Receipt (Parchi) Content
Cafe name, address, phone, **Bill No**, tareekh/waqt (PKT), source (Counter / Online), cashier ka naam, items (name × qty × rate = amount), subtotal, discount, delivery, **TOTAL**, payment method, receipt footer (e.g. "Shukriya! Phir tashreef layein"). Online order ki receipt par customer ka naam, phone aur address bhi.

### 3.5 Online Orders ka Management
- Naya online order aate hi admin panel mein **live notification + awaaz** (Supabase Realtime).
- Status flow: `new` → `preparing` → `ready` → `out_for_delivery` → `delivered`; ya `cancelled`.
- Har status change par `updated_at` aur kis ne badla (`updated_by`) record ho.
- Online order ki receipt print ho sakti hai (kitchen/delivery ke liye).

### 3.6 Daily Management
- **Counter Sale** aur **Online Sale** alag totals + combined total.
- Expenses ghata kar **Net Profit** (Sale − Expenses).
- Cash Closing record har din ka.

## 4. Business Rules
1. Currency **Pakistani Rupee**, poore numbers mein (paise nahi). Display: `Rs 1,999`.
2. **Prices server se calculate hon.** Online order mein customer ki bheji hui price ko nahi mana jaye; database function `place_online_order` rates menu se uthaye.
3. Order ke time item ka **naam aur rate snapshot** `order_items` mein save ho, taake baad mein menu rate badalne se purane bills na badlen.
4. "Khatam" (unavailable) item customer site par disabled dikhe, aur online order mein na ja sake; POS mein bhi disabled dikhe.
5. Bill number **sequential** ho (never reuse). Cancelled bill ka number bhi record mein rahe.
6. Bill/Order **delete nahi hota**, sirf `cancelled` hota hai (reason zaroori, owner only).
7. Delivery fee aur minimum order **settings** se aate hain (default **Rs 0** dono).
8. Online orders sirf **Cash on Delivery**.
9. Business timezone **Asia/Karachi**; "aaj" ka matlab PKT calendar day.
10. Cashier sirf apne daakhil kiye hue bill cancel nahi kar sakta; cancel sirf owner.

## 5. Functional Requirements (khulasa)
- FR-1 Customer menu browse/search/filter.
- FR-2 Cart persist ho (browser `localStorage`, refresh par na jaye).
- FR-3 COD checkout validation (name ≥ 2 chars, Pakistani mobile number, address ≥ 5 chars).
- FR-4 Admin auth + role-based access.
- FR-5 POS bill banana + Bluetooth receipt print.
- FR-6 Online orders live aana + status management.
- FR-7 Menu/Deals CRUD + image upload.
- FR-8 Expenses, Reports, CSV export, Cash closing.
- FR-9 Settings editable.

## 6. Non-Functional Requirements
- **Mobile-first**, tablet par POS achi tarah chale; desktop bhi supported.
- Load tez: images lazy-load, compressed; menu ek hi query mein.
- Security: RLS har table par; secrets frontend mein na hon; input validation.
- Reliability: bill save hona print se mustaqil ho.
- Accessibility: bare tap targets (≥44px), acha contrast, keyboard-friendly forms.
- Language: customer site **Roman Urdu + English** (demo jaisa); admin panel **English labels + Roman Urdu hints**.
- Browser: **Android Chrome** (POS + Bluetooth printing ke liye lazmi), baqi sab modern browsers (customer site ke liye).

## 7. Scope
**In scope (v1):** upar ke sab features.

**Exclusions (v1 mein nahi):**
- Customer accounts/login, online payment gateways (JazzCash/Easypaisa/Card).
- Stock/inventory, udhaar/khata, table-wise dine-in orders, kitchen display screen.
- Admin panel ke andar se naye staff ke accounts banana (iske liye service-role key chahiye jo frontend mein nahi ho sakti). Staff accounts **Supabase Auth dashboard** se banenge aur `profiles` mein role set hoga (ChatGPT/owner guide karenge).
- Multi-branch, loyalty points, coupons.
- Urdu script mein receipt print (thermal printers par Urdu font masla karta hai) — receipt English/Roman Urdu mein.

## 8. Assumptions (user ne confirm nahi kiye — ghalat hon to bata dein)
1. Admin login sirf **email + password**.
2. Dono teams (owner, cashier) ek hi cafe/branch.
3. Delivery fee default Rs 0, min order Rs 0 (settings se badal sakte hain).
4. Real images baad mein **Images Workflow** se aayengi; tab tak neutral placeholder.
5. Printer: **80mm** Bluetooth thermal (58mm bhi settings mein supported).
6. Menu/rates demo wali list ke mutabiq (full list `05_Backend_Schema.md` ke seed section mein), owner baad mein admin se badal sakta hai.
