# 03 — App Flow (User & Admin Experience)
**Project:** Cafe Qasim — Website + Admin + POS
Routes/page names `02_TRD.md` section 4 ke mutabiq hain.

---

## 1. Customer Flow

### 1.1 Browse → Order (COD)
1. Customer `/` kholta hai → Hero, marquee, Menu, Deals, Contact.
2. Menu mein search/category tab se item dhoondta hai. Category badalne par menu grid ke upar **CategoryBanner** (real footage video, caption, "● REAL FOOTAGE" chip) badalta hai; video load na ho to image dikhe.
3. Item card par **"+ Add"** → seedha cart; ya card par tap → **ItemModal** (tasveer, description, qty −/+, "Cart Mein Add Karein").
4. Floating cart button par count update + toast "Cart mein add ho gaya".
5. Cart drawer: qty badalna, item hatana, subtotal. **"Order Karein"** → `/checkout`.
6. `/checkout`: Name, Phone, Address, Note (optional). Order summary: subtotal + delivery fee (settings se) = total. Payment label: **"Cash on Delivery"** (koi selection nahi).
7. **"Order Place Karein"** → `place_online_order` RPC.
   - Success: cart khali, `/order-success/:orderNo` par "Shukriya! Aap ka order no **#123** hai. Hum jald rabta karenge." + "Order Track Karein" link + cafe ka phone.
   - Error: form ke upar clear message, cart bacha rahe.
8. `/track`: Order No + Phone → status timeline (New → Preparing → Ready → Out for delivery → Delivered / Cancelled).

### 1.2 States (Customer)
| Jagah | Loading | Empty | Error |
|-------|---------|-------|-------|
| Menu | skeleton cards | "Is category mein abhi koi item nahi" | "Menu load nahi hua — dobara koshish karein" + Retry |
| Deals | skeleton | section chhupa do | Retry |
| Cart | — | "Cart khali hai" + "Menu dekhein" button | — |
| Checkout | button par spinner | khali cart ho to `/` par redirect | field errors + server error banner |
| Track | spinner | — | "Order nahi mila — number/phone check karein" |

- **Online orders band** (settings `online_orders_enabled = false`): checkout button disabled + banner "Abhi online orders band hain. Seedha call karein: <phone>".
- **Item khatam**: card par "Khatam" badge, Add disabled.
- Cafe closed (4 AM–12 AM ke bahar): sirf info banner dikhaye (order block nahi, taake owner flexible rahe).

---

## 2. Auth Flow (Admin)
1. `/admin/login` → **sirf email + password** → Supabase sign-in. Login page par **koi Demo/quick-login button nahi**, koi sign-up/social login nahi. Sirf ek link **"← Website par wapas jayein"** (`/` par le jaye) aur "Password bhool gaye? Owner se rabta karein" ka text.
2. Success: `profiles` se role + `is_active` check.
   - `is_active = false` → sign out + "Aap ka account band hai".
   - `owner` → `/admin`.
3. Session refresh par bhi login rahe. **Logout** button sidebar/menu mein.
4. Customer/ghair-logged-in banda `/admin/*` kholay → `/admin/login`.
5. Agar profile ka role `owner` nahi to "Access nahi hai" screen (loop nahi, redirect nahi).
6. Password bhool gaya → "Owner se rabta karein" (v1 mein in-app reset nahi).

---

## 3. Admin Navigation
- **Mobile/tablet:** bottom navigation (Dashboard, POS, Orders, Menu, More). "More" mein Deals, Banners, Expenses, Reports, Closing, Settings, Logout.
- **Desktop:** left sidebar, same items.
- Sab admin items us ek owner ko dikhte hain.
- Top bar par: online orders ka **naya-count badge**, printer status icon (connected/disconnected), "Sound On/Off".

---

## 4. POS (Counter Sale) Flow — `/admin/pos`
1. Admin POS kholta hai. Top par **Printer Connect** button (pehli baar tap kar ke Bluetooth printer chuntha hai; baad mein auto-reconnect).
2. Category tabs (Sab, Nashta, Salan, Karahi, BBQ, Fast Food, Chai & Drinks) + search. Items grid (name, rate). Khatam items grey.
3. Item par tap → cart mein 1 add; dobara tap → qty +1.
4. **Bill Panel screen ke upar (sticky)** hai, items/categories uske neeche. Admin neeche se items chunta hai aur upar nazar aati Bill bar se "Bill" dabata hai (scroll karke upar nahi jana parta). Mobile par panel collapsed hota hai ("3 items — Rs 540 [Bill]") aur "Details ▾" se khulta hai:
   - qty −/+, item hatana, **Clear**.
   - **Discount**: Rs ya % (toggle) — optional.
   - **Delivery charges**: optional (agar counter se delivery bhejni ho).
   - **Amount received** (optional) → **Change** auto.
   - Live totals: Subtotal, Discount, Delivery, **Total**.
5. **"Bill" button**:
   - Cart khali ho to disabled.
   - `create_counter_order` RPC → bill save (Bill No wapas aata hai).
   - Foran **receipt print** (Bluetooth; fail ho to fallback browser print).
   - Success screen: "Bill #456 save ho gaya" + **[Dobara Print]** + **[Naya Bill]** (naya bill par cart saaf).
6. Print fail: toast "Bill save ho gaya, print nahi hua" + Dobara Print button.
7. Bill save fail (internet): error toast, cart **bacha rahe**, retry. Koi bill dobara/duplicate na bane (button double-tap par disabled jab tak response na aaye).

---

## 5. Online Orders Flow (Admin) — `/admin/orders`
1. Naya online order aaye → **Realtime** se list mein sab se upar, row highlight, **notification sound** (agar "Sound On" aur user ne page par kam az kam ek baar tap kiya ho), top bar badge +1, toast "Naya order #123".
2. Order card/row: order no, waqt, customer naam, phone (tap-to-call), address, items, total, status.
3. Status buttons (next valid step): `new → preparing → ready → out_for_delivery → delivered`. Har step par confirm nahi, sirf tap; **cancel** par reason zaroori (owner only).
4. **Print** button (kitchen/delivery receipt).
5. Filters: Source (All/Counter/Online), Status, Date range (Aaj default), search by order no/phone.
6. `/admin/orders/:id` mein poori detail, status history, reprint, cancel (owner).

---

## 6. Menu & Deals Management (Owner)
- `/admin/menu`: category-wise list, search. **"+ Naya Item"** → form (name, category, rate, description, badge [none/Bestseller/Special/Deal...], image upload, available toggle, active toggle). Save/Update/Delete (delete se pehle confirm; agar item purane orders mein use hua ho to delete ki jagah **inactive** hota hai — message dikhaye).
- Quick toggle **"Khatam / Available"** list se hi.
- `/admin/deals`: isi tarah deals ke liye.
- `/admin/banners` (owner): list — "Sab" + 6 categories. Har row par: current type (Default/Video/Image/None), preview, **"Video Upload Karein"** ya **"Video Link Paste Karein"** (mp4/webm ka direct URL), **"Image Upload Karein"**, caption field, **"Default par wapas"** button, Save. Upload par progress bar; size/format ghalat ho to error ("Sirf mp4/webm, 25 MB tak"); upload ke baad poster khud ban jata hai aur preview chalta hai; Save ke baad customer site par foran nazar aaye.
- Image upload par preview + progress; fail par error.

---

## 7. Expenses, Reports, Closing
- `/admin/expenses`: date picker (default aaj), "+ Naya Kharcha" (title, amount, category [Samaan, Tankhwah, Bijli/Gas, Kiraya, Other], note). Din ka total. Delete (confirm).
- `/admin/reports`: Range chooser (Aaj / Kal / Is hafte / Is mahine / Custom). Cards: Counter Sale, Online Sale, **Total Sale**, Expenses, **Net Profit**, Orders count (counter/online/cancelled). Charts: daily sale line, top 10 items bar. **Export CSV**, **Print**.
- `/admin/closing`: din chuno (default aaj) → "Expected Cash" (counter cash sale + delivered COD online sale − cash expenses + opening cash) auto, user **Actual Cash** daale, difference dikhe, note, **Save**. Purane closings ki list.

---

## 8. Settings (Owner)
- `/admin/settings`: cafe name, phone 1/2, address, receipt footer, delivery fee, minimum order, **online orders on/off**, receipt paper width (58/80). Save → toast.

---

## 9. Permissions Matrix
| Feature | Customer | Owner |
|---------|:-------:|:-----:|
| Menu/deals dekhna | ✅ | ✅ |
| Online order dena/track | ✅ | ✅ |
| POS bill + print | ❌ | ✅ |
| Orders list / status change | ❌ | ✅ |
| Bill/Order cancel | ❌ | ✅ |
| Menu/Deals edit | ❌ | ✅ |
| Banners / videos upload | ❌ | ✅ |
| Expenses | ❌ | ✅ |
| Reports | ❌ | ✅ |
| Cash closing | ❌ | ✅ |
| Settings | ❌ | ✅ |

## 10. Global UI States
- Har page: **loading skeleton**, **empty state** (icon + line + action), **error state** (message + Retry).
- Network offline banner: "Internet nahi hai".
- Destructive actions (delete, cancel) par confirm modal.
- Toasts: success (hara), error (laal), info.
