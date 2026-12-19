# Cafe Qasim — Kami + Master Final Prompt
**Live site:** https://cafe-qasim.uakashahassan.workers.dev/
**Date:** 19 December 2026

## Pehle kami saaf alfaz mein
1. User/customer website par **Admin ka link/button nazar nahi aana chahiye**. Admin sirf address bar mein direct **/admin** likhne se khule, phir login aaye.
2. Dashboard total sale/orders/profit galat aata hai.
3. Delivery charge order status change ke baad gayab ho jata hai.
4. Admin screen status change/cancel ke baad purani rehti hai, reload karna parta hai.
5. Completed bill cancel nahi hota, Void/Refund flow nahi hai. POS test bill Rs 30 sale mein reh gaya tha, hatana hai.
6. Customer order tracking auto-refresh nahi hoti.
7. Customer ko "Confirm" likha aata hai jabke admin mein order abhi "New" hota hai.
8. Minimum order aur sahi mobile number ki checking nahi hai.
9. Menu images pehle blank/slow aati hain.
10. Desktop par sides khali lagti hain.
11. Direct thermal printer setup/auto-print/kitchen copy nahi hai, sirf browser print hai.
12. Settings mein Change Password nahi hai. Password chat mein aa gaya tha, is liye badalna lazmi hai, naya password chat mein nahi bhejna.
13. Easypaisa/JazzCash, rider, WhatsApp notification, staff roles, coupon, reports export jaisi professional cheezein missing hain.
14. Har page par session check slow hai.

---

# COPY-PASTE MASTER FINAL PROMPT

```text
Tum senior full-stack developer ho. Meri live Cafe Qasim website ko audit karke fix aur upgrade karo.
Live site: https://cafe-qasim.uakashahassan.workers.dev/
Admin route: https://cafe-qasim.uakashahassan.workers.dev/admin

SAB SE AHEM RULE — ADMIN LINK:
- Customer/user website par Admin ka koi link, button, menu item, footer link ya hint nazar NAHI aana chahiye.
- Admin panel sirf tab khule jab address bar mein direct /admin likha jaye.
- /admin khulte hi login page aaye. Login ke baghair koi admin data, order, sale ya setting nazar na aaye.
- Admin ke tamam routes login se protected hon. Logout ke baad back button se admin data na khule.
- Public website ke HTML/navigation/footer mein admin link bilkul remove karo.

MAUJooda CHEEZEIN KHARAB NA KARO:
- Maujooda menu, categories, prices, deals, banners, cart, online order, counter POS, orders, expenses, reports, cash closing aur settings ka data preserve karo.
- Design ki pehchan orange/cream aur Roman Urdu friendly style rakho, lekin look premium aur professional banao.
- Koi item, price ya feature khud se invent na karo. Jo cheez confirm nahi, usay setting mein rakho taake owner badal sake.

PEHLE YE BUGS LAZMI FIX KARO:
1. Dashboard totals: Total Sale, total orders, counter sale, online sale, expenses aur net profit orders/expenses ke asal data se sahi calculate hon. POS bill ke baad dashboard Rs 0 na dikhaye.
2. Delivery charge: cart, checkout, order list, order detail, receipt aur tracking mein hamesha same rahe. Status change/update par delivery charge kabhi gayab na ho.
3. Stale UI: order status change, cancel, void, refund ya edit ke baad admin list aur detail baghair reload khud refresh hon.
4. Completed bill: ya to cancel button na dikhao, ya sahi Void/Refund flow banao — wajah lazmi, kis user ne kiya, time, aur report/cash closing mein us ka asar sahi ho.
5. POS test bill Rs 30 jo test ke doran reh gaya tha, usay sale se hatane ka safe tareeqa do aur confirm karo ke reports theek ho gayi hain.
6. Customer tracking: har 15–30 second auto-refresh ho, manual "Status Check Karein" dabana na pare. Status badle to customer ko saaf Roman Urdu mein nazar aaye.
7. Wording theek karo: order place hone par "Order mil gaya hai, cafe confirm karega" likho. "Confirm" sirf tab likho jab admin confirm kare.
8. Checkout validation: minimum order setting se aaye, Pakistani mobile number ki sahi checking ho, dummy/galat number accept na ho.
9. Session/loading: har page par slow "Session check ho raha hai…" khatam karo, loading fast aur saaf ho.
10. Menu search: sirf item naam/category par sahi result de, description ki wajah se ghair-zaroori items na aayen.

CUSTOMER WEBSITE UPGRADE:
- Hero premium ho, asal khane ki realistic photo/video ho, cartoon/SVG/emoji food na ho.
- Category tap karne par usi category ka realistic visual chale, purani category ka visual band ho jaye. Ek waqt mein sirf ek video chale.
- Delivery charge, delivery areas, estimated time aur minimum order checkout se pehle saaf nazar aayen.
- Google Maps location link, customer reviews/ratings, asal cafe/kitchen photos ki jagah do.
- Opening timing owner setting se aaye aur confirm karke dikhao.
- Menu images optimized hon, lazy load hon, blank placeholder ki jagah saaf loading placeholder ho.
- Desktop par menu 2–3 column mein phaila ho, sides khali na lagen. Mobile par ek column, bara tap area.
- Search, category filter, item modal, quantity, cart drawer, deals, WhatsApp/call buttons sab kaam karein, koi dead button na ho.
- Half/Full variants aur add-ons ek hi item mein hon, alag duplicate item na banana pare.

ANIMATION RULES:
- Premium halki animation lagao: hero slow zoom, cards fade/slide up, category active animation, cart drawer slide, button hover/tap effect, deal banner smooth marquee, order tracking steps animated.
- Animation sirf transform aur opacity par ho. Parallax, heavy blur, backdrop-filter aur bari shadow animation na lagao.
- Mobile phone par scroll aur tap bilkul smooth ho, stutter/shaking bilkul na ho.
- prefers-reduced-motion ka khayal rakho.
- Animation ki wajah se order/cart slow na ho.

ADMIN PANEL UPGRADE:
- Dashboard: aaj ki sale, online/counter alag, orders count, expenses, asal net profit, top items, new order badge aur sound toggle.
- Counter POS: search, categories, discount Rs/%, delivery charge, cash/change, reprint, hold/park bill, table/takeaway/delivery type, customer naam/phone, item note jaise "kam mirch".
- Payment methods: Cash, Easypaisa, JazzCash, Card, Udhaar aur split payment. Har payment report mein alag nazar aaye.
- Orders: search, date range, source/status filter, rider assignment, WhatsApp/call button, item edit, cancel wajah ke saath, void/refund, export.
- Menu: category banana/edit/delete, variants/add-ons, cost price, bulk price update, item order/tarteeb, available on/off, featured.
- Banners/Deals: schedule, click par item/deal khule, coupon codes, usage limit, old/new price.
- Expenses: add/edit/delete, receipt photo, recurring expense, supplier/payment source, filter/export.
- Reports: today/7 din/30 din/custom date, PDF/Excel export, hour/category/payment/discount/cancelled breakdown. Net profit mein food cost ghatao.
- Cash Closing: opening balance, notes ki ginti, expected vs counted, difference, din lock, kis ne band kiya record, history.
- Settings: cafe info, delivery charge, free delivery threshold, delivery areas, minimum order, timings, open/closed toggle, tax agar ho.

PRINTER:
- Direct thermal printer setup do: 58mm/80mm paper size, USB/Bluetooth/network jo mumkin ho.
- Naye online order par auto-print ka option ho.
- Customer receipt aur kitchen copy alag print hon.
- Test print button ho.
- Agar direct printer na mile to browser print fallback saaf likha aaye, jhoota claim na karo.
- Receipt par cafe naam, order number, items, delivery charge, total, payment method aur time sahi ho.

SECURITY:
- Settings mein Change Password lazmi add karo.
- Staff accounts aur roles hon: Owner, Cashier, Kitchen. Har role ko sirf us ka kaam nazar aaye.
- Audit log ho: kis ne kya badla, kab badla.
- Backup/export ka option ho.
- Password kabhi chat, code ya public page mein na likho.
- Admin login par galat password ki limit/protection ho.

TESTING — KAAM MUKAMMAL TAB MANO JAB YE SAB PASS HO:
1. Public website ke har page, header, footer aur mobile menu mein Admin link nahi hai.
2. Direct /admin likhne se login aata hai, login ke baghair admin data nahi khulta.
3. Online test order lagao: cart total, delivery charge, admin list, detail, receipt aur tracking sab mein same total ho.
4. Status New → Preparing → Ready → Delivered karo, admin aur customer tracking dono baghair reload update hon.
5. Counter POS bill banao, dashboard aur reports mein sale sahi barhe.
6. Completed bill void/refund karke dekho, reports aur cash closing sahi adjust hon.
7. Galat mobile number aur minimum order se kam order reject ho.
8. Mobile aur desktop dono par menu, search, cart, deals aur checkout test karo, animation smooth ho.
9. Printer test print aur auto-print check karo, jo cheez asal printer par test na ho usay saaf batao.
10. Change password aur staff role permission test karo.

DELIVERY FORMAT:
- Pehle batao kya kya change kiya, file/section ke hisaab se.
- Phir test results checklist do, pass/fail saaf likho.
- Jo cheez nahi ho saki ya asal printer/device par test baqi hai, wo chhupao mat, saaf batao.
- Live link aur sirf /admin route do, password kabhi mat likho.
```

## HTML preview mein kya dikhaya gaya hai
- Admin link ke baghair customer website
- Animated hero aur deals marquee
- Delivery/timing/location/reviews cards
- Search + category filter + menu cards
- Working cart drawer, delivery charge aur minimum order check
- Auto badalti order tracking preview
- Neeche saaf list ke changing mein kya kya fix hoga
