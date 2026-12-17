# 05 — Backend Schema (Supabase / PostgreSQL)
**Project:** Cafe Qasim — Website + Admin + POS

> **Ye sirf planning document hai.** Isse database create nahi hota. AI Studio sirf is ke mutabiq Supabase-ready code likhta hai; asal Supabase project/database baad mein ChatGPT (Supabase plugin) bana kar dega. **Table/column/function names yahan se exact match hon.**

## 0. Conventions
- Schema: `public`. Timezone business logic: **`Asia/Karachi`**.
- Paisay **integer rupees** (Rs). Koi decimal nahi.
- Timestamps `timestamptz default now()`.
- Primary keys: lookup tables (`categories`, `menu_items`, `deals`, `expenses`, `order_items`) = `bigint generated always as identity`; `orders.id` = `uuid default gen_random_uuid()`.
- `updated_at` wale tables par common trigger `set_updated_at()`.
- Role: sirf `owner` (admin). Customer = anon, DB mein record nahi. Cashier/staff roles v1 mein nahi.

## 1. Tables

### 1.1 `profiles` (admin)
| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid **PK**, FK → `auth.users(id)` on delete cascade | |
| `full_name` | text not null | |
| `role` | text not null, check in (`'owner'`) | sirf ek hi role |
| `is_active` | boolean not null default true | |
| `created_at` | timestamptz default now() | |

### 1.2 `categories`
| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint identity **PK** | |
| `name` | text not null **unique** | e.g. Nashta |
| `sort_order` | int not null default 0 | |
| `is_active` | boolean not null default true | |
| `banner_type` | text not null default `'default'` check in (`'default'`,`'video'`,`'image'`,`'none'`) | `default` = built-in stock video (TRD 7b); menu ke upar banner |
| `banner_video_url` | text | Storage public URL (`category-media`) |
| `banner_poster_url` | text | video ka poster (auto-generated) |
| `banner_image_url` | text | agar type `image` |
| `banner_caption` | text | banner par chhota text |
(“Sab” tab frontend mein virtual hai, DB mein nahi.)

### 1.3 `menu_items`
| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint identity **PK** | |
| `category_id` | bigint not null FK → `categories(id)` | |
| `name` | text not null | |
| `description` | text | |
| `rate` | int not null check (rate >= 0) | Rs |
| `badge` | text | null / `Bestseller` / `Special` / etc. |
| `image_url` | text | Storage public URL |
| `is_available` | boolean not null default true | false = "Khatam" |
| `is_active` | boolean not null default true | false = chhupa hua |
| `sort_order` | int not null default 0 | |
| `created_at`, `updated_at` | timestamptz | |

### 1.4 `deals`
| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint identity **PK** | |
| `name` | text not null | |
| `description` | text | |
| `price` | int not null check (price >= 0) | |
| `badge` | text default `'Deal'` | |
| `image_url` | text | |
| `is_available` | boolean not null default true | |
| `is_active` | boolean not null default true | |
| `sort_order` | int not null default 0 | |
| `created_at`, `updated_at` | timestamptz | |

### 1.5 `settings` (single row)
| Column | Type | Notes |
|--------|------|-------|
| `id` | smallint **PK** default 1, check (id = 1) | |
| `cafe_name` | text not null default `'Cafe Qasim'` | |
| `phone_1` | text default `'+92 300 3099954'` | |
| `phone_2` | text default `'+92 300 7641905'` | |
| `address` | text default `'Mazhar Farid Colony, Sadiqabad'` | |
| `timings_text` | text default `'Roz subah 4:00 — raat 12:00'` | |
| `receipt_footer` | text default `'Shukriya! Phir tashreef layein'` | |
| `delivery_fee` | int not null default 0 | |
| `min_order` | int not null default 0 | |
| `online_orders_enabled` | boolean not null default true | |
| `paper_width_mm` | smallint not null default 80 check in (58, 80) | |
| `all_banner_type` | text not null default `'default'` check in (`'default'`,`'video'`,`'image'`,`'none'`) | "Sab" tab ka banner |
| `all_banner_video_url` | text | |
| `all_banner_poster_url` | text | |
| `all_banner_image_url` | text | |
| `all_banner_caption` | text | |
| `updated_at` | timestamptz | |

### 1.6 `orders` (counter + online, ek hi table)
| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid **PK** default gen_random_uuid() | |
| `order_no` | bigint **unique** generated always as identity | Bill/Order number (never reuse) |
| `source` | text not null check in (`'counter'`,`'online'`) | |
| `status` | text not null check in (`'new'`,`'preparing'`,`'ready'`,`'out_for_delivery'`,`'delivered'`,`'completed'`,`'cancelled'`) | counter = `completed`; online starts `new` |
| `payment_method` | text not null default `'cash'` check in (`'cash'`) | |
| `payment_status` | text not null default `'pending'` check in (`'pending'`,`'paid'`,`'cancelled'`) | counter = `paid`; online → `paid` on `delivered` |
| `customer_name` | text | online required; counter optional |
| `customer_phone` | text | |
| `customer_address` | text | |
| `note` | text | |
| `subtotal` | int not null | |
| `discount` | int not null default 0 | |
| `delivery_fee` | int not null default 0 | |
| `total` | int not null | subtotal − discount + delivery_fee |
| `amount_received` | int | counter, optional |
| `change_given` | int | counter, optional |
| `cancel_reason` | text | |
| `cancelled_by` | uuid FK → `profiles(id)` | |
| `cancelled_at` | timestamptz | |
| `created_by` | uuid FK → `profiles(id)` | null for online |
| `updated_by` | uuid FK → `profiles(id)` | |
| `business_date` | date not null default `((now() at time zone 'Asia/Karachi')::date)` | reports ke liye |
| `created_at`, `updated_at` | timestamptz | |

### 1.7 `order_items`
| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint identity **PK** | |
| `order_id` | uuid not null FK → `orders(id)` on delete cascade | |
| `item_type` | text not null check in (`'item'`,`'deal'`) | |
| `menu_item_id` | bigint FK → `menu_items(id)` on delete set null | |
| `deal_id` | bigint FK → `deals(id)` on delete set null | |
| `name_snapshot` | text not null | |
| `rate_snapshot` | int not null | |
| `quantity` | int not null check (quantity > 0) | |
| `line_total` | int not null | rate × qty |

### 1.8 `order_status_history`
| Column | Type |
|--------|------|
| `id` | bigint identity **PK** |
| `order_id` | uuid not null FK → `orders(id)` on delete cascade |
| `from_status` | text |
| `to_status` | text not null |
| `changed_by` | uuid FK → `profiles(id)` (null = system/customer) |
| `note` | text |
| `created_at` | timestamptz default now() |

### 1.9 `expenses`
| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint identity **PK** | |
| `expense_date` | date not null default PKT today | |
| `title` | text not null | |
| `category` | text not null check in (`'Samaan'`,`'Tankhwah'`,`'Bijli/Gas'`,`'Kiraya'`,`'Other'`) | |
| `amount` | int not null check (amount > 0) | |
| `note` | text | |
| `created_by` | uuid FK → `profiles(id)` | |
| `created_at` | timestamptz default now() | |

### 1.10 `cash_closings`
| Column | Type | Notes |
|--------|------|-------|
| `id` | bigint identity **PK** | |
| `closing_date` | date not null **unique** | |
| `opening_cash` | int not null default 0 | |
| `expected_cash` | int not null | `closing_expected()` se |
| `actual_cash` | int not null | |
| `difference` | int generated always as (actual_cash − expected_cash) stored | |
| `note` | text | |
| `created_by` | uuid FK → `profiles(id)` | |
| `created_at` | timestamptz default now() | |

## 2. Indexes
- `orders (business_date)`, `orders (source, status)`, `orders (created_at desc)`, `orders (customer_phone)`
- `order_items (order_id)`
- `menu_items (category_id)`, `menu_items (is_active, is_available)`
- `expenses (expense_date)`
- `order_status_history (order_id)`

## 3. Helper Functions
- `set_updated_at()` — trigger: `updated_at = now()`.
- `is_staff()` → boolean: current `auth.uid()` ka active `profiles` row (v1 mein `is_owner()` jaisa hi; pehle ke code/RPC ke liye naam rakha gaya). `SECURITY DEFINER`, `stable`, `set search_path = public`.
- `is_owner()` → boolean: active aur `role = 'owner'`.

## 4. RPC Functions (business logic — frontend sirf inhi ko call kare)
Sab `SECURITY DEFINER`, `set search_path = public`. Prices hamesha DB se.

### 4.1 `place_online_order(payload jsonb) returns jsonb` — **anon + authenticated execute**
**Payload:**
```json
{
  "customer_name": "Ali",
  "customer_phone": "03001234567",
  "customer_address": "Mazhar Farid Colony, gali 3",
  "note": "Zyada mirch na dalen",
  "items": [ { "type": "item", "id": 1, "qty": 2 }, { "type": "deal", "id": 101, "qty": 1 } ]
}
```
**Rules:** `settings.online_orders_enabled` true ho; name ≥ 2 chars; phone Pakistani mobile (`^(\+92|0)?3\d{9}$`, normalize); address ≥ 5 chars; items 1..30, har qty 1..20; item/deal `is_active` aur `is_available` ho; subtotal ≥ `settings.min_order`; delivery fee `settings.delivery_fee`. Insert `orders` (`source='online'`, `status='new'`, `payment_status='pending'`), `order_items` (snapshots), `order_status_history`.
**Returns:** `{ "order_no": 123, "total": 540 }`. Error par clear exception message.

### 4.2 `create_counter_order(payload jsonb) returns jsonb` — **admin only** (`is_staff()`)
**Payload:**
```json
{
  "items": [ { "type": "item", "id": 1, "qty": 2 } ],
  "discount_type": "amount",       // "amount" | "percent" | null
  "discount_value": 20,
  "delivery_fee": 0,
  "amount_received": 500,
  "customer_name": null, "customer_phone": null, "note": null
}
```
Insert `orders` (`source='counter'`, `status='completed'`, `payment_status='paid'`, `created_by=auth.uid()`). Discount total se zyada na ho. `change_given = amount_received − total` (agar diya).
**Returns:** `{ "id": "<uuid>", "order_no": 456, "subtotal": 400, "discount": 20, "delivery_fee": 0, "total": 380, "created_at": "..." }`.

### 4.3 `track_order(p_order_no bigint, p_phone text) returns jsonb` — **anon + authenticated**
`order_no` + normalized phone match par: `{ status, created_at, total, items:[{name, qty}] }` return; warna null. Address/phone wapas nahi.

### 4.4 `update_order_status(p_order_id uuid, p_new_status text, p_note text default null) returns void` — **admin**
Valid transitions: `new→preparing→ready→out_for_delivery→delivered`. `delivered` par `payment_status='paid'`. History row likhe, `updated_by` set. Counter orders ka status nahi badalta.

### 4.5 `cancel_order(p_order_id uuid, p_reason text) returns void` — **owner only**
Reason zaroori; `status='cancelled'`, `payment_status='cancelled'`, `cancel_reason/by/at`, history.

### 4.6 `report_summary(p_from date, p_to date) returns jsonb` — **owner only**
**Sale ke qawaid:** counter sale = `source='counter' and status='completed'`; online sale = `source='online' and status='delivered'`; `cancelled` kabhi sale mein nahi. Online `pending_value` (abhi delivered nahi) alag.
**Returns:** `{ counter_sales, online_sales, total_sales, counter_orders, online_orders, cancelled_orders, online_pending_value, expenses_total, net_profit }` (`net_profit = total_sales − expenses_total`).

### 4.7 `report_daily(p_from date, p_to date) returns table(day date, counter_sales int, online_sales int, expenses int)` — **owner only**
### 4.8 `report_top_items(p_from date, p_to date, p_limit int default 10) returns table(name text, qty bigint, revenue bigint)` — **owner only** (`name_snapshot` se group, cancelled shamil nahi)
### 4.9 `dashboard_today() returns jsonb` — **admin** (aaj ka poora data)
### 4.10 `closing_expected(p_date date, p_opening_cash int) returns int` — **admin**
`p_opening_cash + counter sales(p_date) + online delivered sales(p_date) − expenses(p_date)`.

## 5. Row Level Security (sab tables par `enable row level security`)
| Table | anon | owner |
|-------|------|-------|
| `categories` | select (`is_active`) | all |
| `menu_items` | select (`is_active`) | all |
| `deals` | select (`is_active`) | all |
| `settings` | select | select + update |
| `profiles` | ❌ | select **own row** (`auth.uid() = id`, bina kisi function/recursion ke — login isi par chalta hai); update sirf `is_owner()` (SECURITY DEFINER) se |
| `orders` | ❌ (RPC se) | select all |
| `order_items` | ❌ | select |
| `order_status_history` | ❌ | select |
| `expenses` | ❌ | all |
| `cash_closings` | ❌ | all |

- `orders`, `order_items`, `order_status_history` par **client se direct insert/update/delete ki policy nahi** — sab kaam RPC functions se.
- "admin" = `is_owner()` (aur `is_staff()` ek hi cheez); policies mein in functions ka istemal.
- Koi bhi user apna `role` khud nahi badal sakta (profiles update sirf owner).
- Function `EXECUTE`: `place_online_order`, `track_order` → `anon, authenticated`; baqi → `authenticated` (aur function ke andar role check). `public` se default execute **revoke** karein.

## 6. Storage
- Bucket **`menu-images`** — **public** (read), max file ~2 MB, mime `image/jpeg, image/png, image/webp`.
- Policies on `storage.objects` (bucket `menu-images`): select → public; insert/update/delete → `is_owner()`.
- File path convention: `items/<id>-<timestamp>.jpg`, `deals/<id>-<timestamp>.jpg`, `hero/…`.

- Bucket **`category-media`** — **public** (read), max file **25 MB**, mime `video/mp4, video/webm, image/jpeg, image/png, image/webp`. Policies: select → public; insert/update/delete → `is_owner()`. Path: `categories/<category_id>-<timestamp>.mp4`, `categories/<category_id>-poster-<timestamp>.jpg`, `all/…`.

## 7. Realtime
- `orders` table ko publication `supabase_realtime` mein add karein. Admin client INSERT/UPDATE events subscribe kare (RLS ki wajah se sirf admin ko milen ge).

## 8. Auth Settings
- Email+password enabled; **public sign-ups disabled**; email confirmation off (owner khud accounts banata hai).
- Sirf ek admin account: Supabase Auth dashboard se user bana kar `profiles` mein row `role='owner'`, `is_active=true`. Koi aur account nahi.

## 9. Seed Data
**`categories`** (name, sort_order): Nashta 1, Salan 2, Karahi 3, BBQ 4, Fast Food 5, Chai & Drinks 6.

**`settings`**: ek row (`id=1`) defaults ke saath.

**`menu_items`** — `image_url` abhi null (Images Workflow ke baad). `badge` "-" = null. (`#` sirf demo ka reference number hai, DB id khud banegi.)

| # | name | category | rate | badge | description |
|---|------|----------|------|-------|-------------|
| 1 | Aloo Paratha | Nashta | 120 | Bestseller | Garam garam aloo paratha, makhan aur raita ke saath |
| 2 | Chicken Paratha | Nashta | 220 | Special | Chicken bhara hua paratha, chatni ke saath |
| 3 | Sada Paratha | Nashta | 80 | - | Desi ghee sada paratha |
| 4 | Desi Omelette | Nashta | 120 | - | Masala omelette, hari mirch aur dhania |
| 5 | Fry Egg (Half Fry) | Nashta | 100 | - | Half fry anda, namak kali mirch |
| 6 | Channay Plate | Nashta | 150 | - | Nashta channay, naan ke saath |
| 7 | Halwa Puri Nashta | Nashta | 250 | Special | Halwa, puri, channay aur aloo bhaji |
| 8 | Doodh Patti + Paratha | Nashta | 180 | - | Doodh patti chai aur sada paratha combo |
| 9 | Qeema Paratha | Nashta | 250 | - | Qeema bhara paratha, raita ke saath |
| 10 | Chicken Salan (Half Plate) | Salan | 250 | - | Chicken Salan half plate, garam garam roti/naan ke saath |
| 11 | Chicken Salan (Full Plate) | Salan | 450 | - | Chicken Salan full plate, family ke liye best |
| 12 | Daal Fry Tarka (Half Plate) | Salan | 150 | - | Daal Fry Tarka half plate, garam garam roti/naan ke saath |
| 13 | Daal Fry Tarka (Full Plate) | Salan | 250 | - | Daal Fry Tarka full plate, family ke liye best |
| 14 | Mix Sabzi (Half Plate) | Salan | 150 | - | Mix Sabzi half plate, garam garam roti/naan ke saath |
| 15 | Mix Sabzi (Full Plate) | Salan | 250 | - | Mix Sabzi full plate, family ke liye best |
| 16 | Aloo Gosht (Half Plate) | Salan | 300 | - | Aloo Gosht half plate, garam garam roti/naan ke saath |
| 17 | Aloo Gosht (Full Plate) | Salan | 550 | - | Aloo Gosht full plate, family ke liye best |
| 18 | Palak Chicken (Half Plate) | Salan | 250 | - | Palak Chicken half plate, garam garam roti/naan ke saath |
| 19 | Palak Chicken (Full Plate) | Salan | 450 | - | Palak Chicken full plate, family ke liye best |
| 20 | Chicken Qorma (Half Plate) | Salan | 300 | - | Chicken Qorma half plate, garam garam roti/naan ke saath |
| 21 | Chicken Qorma (Full Plate) | Salan | 550 | - | Chicken Qorma full plate, family ke liye best |
| 22 | Daal Mash Fry (Half Plate) | Salan | 180 | - | Daal Mash Fry half plate, garam garam roti/naan ke saath |
| 23 | Daal Mash Fry (Full Plate) | Salan | 300 | - | Daal Mash Fry full plate, family ke liye best |
| 24 | Bhindi Masala (Half Plate) | Salan | 180 | - | Bhindi Masala half plate, garam garam roti/naan ke saath |
| 25 | Bhindi Masala (Full Plate) | Salan | 300 | - | Bhindi Masala full plate, family ke liye best |
| 26 | Chicken Biryani | Salan | 300 | Bestseller | Masala chicken biryani, raita salad ke saath |
| 27 | Chicken Karahi (Half) | Karahi | 900 | Bestseller | Garam garam desi ghee karahi, adrak aur hari mirch ke saath |
| 28 | Chicken Karahi (Full) | Karahi | 1700 | Bestseller | Garam garam desi ghee karahi, adrak aur hari mirch ke saath |
| 29 | Mutton Karahi (Half) | Karahi | 1600 | Special | Naram mutton, khaas masala, koylon wali khushboo |
| 30 | Mutton Karahi (Full) | Karahi | 3100 | Special | Naram mutton, khaas masala, koylon wali khushboo |
| 31 | White Chicken Karahi | Karahi | 1100 | - | Creamy white karahi, halka masala, bachon ko bhi pasand |
| 32 | Chicken Handi | Karahi | 950 | - | Mitti ki handi mein creamy chicken |
| 33 | Tandoori Naan | Karahi | 60 | - | Garam tandoori naan, karahi ke saath best |
| 34 | Roti | Karahi | 30 | - | Taza phulka roti |
| 35 | Chicken Seekh Kebab | BBQ | 450 | Bestseller | Koylon par bhune chicken seekh kebab (4 pc) |
| 36 | Beef Seekh Kebab | BBQ | 550 | - | Juicy beef seekh kebab (4 pc) |
| 37 | Chicken Tikka Leg | BBQ | 350 | - | Masala tikka leg piece, raita ke saath |
| 38 | Chicken Tikka Chest | BBQ | 380 | - | Bara chest piece, andar tak masala |
| 39 | Malai Boti | BBQ | 650 | Special | Creamy malai boti, munh mein ghul jane wali |
| 40 | Chicken Boti | BBQ | 550 | - | Chatpati chicken boti skewer |
| 41 | BBQ Wings (6 pc) | BBQ | 450 | - | Smoky grilled wings |
| 42 | BBQ Platter | BBQ | 2499 | Family | Seekh, tikka, boti, wings — poori family ke liye |
| 43 | Reshmi Kebab | BBQ | 600 | - | Naram reshmi kebab, halka creamy zaiqa |
| 44 | Zinger Burger | Fast Food | 450 | Bestseller | Crispy zinger, cheese aur khaas sauce |
| 45 | Beef Burger | Fast Food | 550 | - | Juicy beef patty, cheese slice ke saath |
| 46 | Chicken Shawarma | Fast Food | 250 | - | Garlic sauce wala shawarma wrap |
| 47 | Chicken Tikka Pizza (M) | Fast Food | 999 | - | Cheesy tikka pizza, medium size |
| 48 | French Fries | Fast Food | 200 | - | Crispy golden fries |
| 49 | Loaded Fries | Fast Food | 400 | Special | Cheese sauce aur chicken ke saath loaded |
| 50 | Chicken Nuggets (6 pc) | Fast Food | 350 | - | Crispy nuggets, dip ke saath |
| 51 | Kashmiri Chai | Chai & Drinks | 200 | Special | Gulabi Kashmiri chai, badam pista ke saath |
| 52 | Sweet Lassi | Chai & Drinks | 200 | - | Thandi meethi lassi ka bara glass |
| 53 | Mint Lemonade | Chai & Drinks | 150 | - | Fresh mint aur lemon, thanda thanda |
| 54 | Fresh Orange Juice | Chai & Drinks | 250 | - | Taza santray ka juice |
| 55 | Cold Drink | Chai & Drinks | 120 | - | Thandi cold drink glass ke saath |
| 56 | Green Tea Qahwa | Chai & Drinks | 80 | - | Halka qahwa, khane ke baad best |

**`deals`** (`badge` = Deal):

| # | name | price | description |
|---|------|-------|-------------|
| 101 | Family Deal | 1999 | Chicken Karahi Half + 4 Naan + Cold Drink 1.5L |
| 102 | BBQ Platter Deal | 2499 | Poora BBQ platter + 4 Naan + Raita + Salad |
| 103 | Student Deal | 599 | Zinger Burger + Fries + Cold Drink |

## 10. Frontend ↔ Schema Mapping (AI Studio ke liye)
| Frontend function | DB call |
|-------------------|---------|
| `menuService.getMenu()` | `categories` + `menu_items` select (active) |
| `dealsService.getDeals()` | `deals` select (active) |
| `settingsService.get()/update()` | `settings` (id=1) |
| `ordersService.placeOnlineOrder()` | RPC `place_online_order` |
| `ordersService.trackOrder()` | RPC `track_order` |
| `ordersService.createCounterOrder()` | RPC `create_counter_order` |
| `ordersService.updateStatus()` | RPC `update_order_status` |
| `ordersService.cancelOrder()` | RPC `cancel_order` |
| `ordersService.list()/get()` | `orders` + `order_items` select (admin) |
| `expensesService.*` | `expenses` |
| `reportsService.summary()/daily()/topItems()` | RPC `report_summary`, `report_daily`, `report_top_items` |
| `reportsService.dashboardToday()` | RPC `dashboard_today` |
| `closingService.expected()/save()/list()` | RPC `closing_expected`, `cash_closings` |
| `storageService.upload()` | bucket `menu-images` |
| `bannersService.get()/save()` | `categories.banner_*` aur `settings.all_banner_*` |
| `bannersService.uploadMedia()` | bucket `category-media` |
