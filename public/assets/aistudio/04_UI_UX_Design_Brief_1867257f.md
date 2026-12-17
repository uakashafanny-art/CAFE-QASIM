# 04 — UI/UX Design Brief
**Project:** Cafe Qasim — Website + Admin + POS
**Reference:** user ka `cafe-qasim-demo-realistic.html` — customer site **bilkul usi look** mein banani hai. Admin panel/POS **usi style (same colors, fonts, buttons, cards)** mein.

## 1. Design Style
- **`07_Design_Reference.html` isi project ki visual reference hai** (images ke baghair). Customer site ka look usi jaisa ho; is document ki values (colors/sizes) usi file se li gayi hain.
- **Realistic, saaf aur khane wali website:** dark green-teal background, orange accent, bari real-food photos.
- **Home page par sirf halki animation** (neeche section 8). Baqi pages/admin par animation minimal (sirf smooth transitions).
- Mobile-first; rounded (pill) buttons, soft cards, bari tap areas.
- "Demo" badge final website par **nahi** hoga.

## 2. Color Palette (CSS variables, `:root`)
| Token | Hex | Use |
|-------|-----|-----|
| `--bg` | `#06231f` | page background |
| `--surface` | `#08302a` | nav bar, inputs, panels |
| `--surface-2` | `#0b453c` | tabs, chips, secondary buttons |
| `--border` | `#0e5a4d` | borders, input outline |
| `--accent` | `#f97316` | primary buttons, active tab, header underline |
| `--accent-light` | `#fb923c` | brand word "QASIM", highlights, prices |
| `--accent-dark` | `#c2410c` | text on white badges |
| `--text` | `#ffffff` | main text |
| `--muted` | `#a7d8cb` | sub text |
| `--soft` | `#d7f0e8` | hero sub text |
| `--success` | `#22c55e` | success, WhatsApp, "Available" |
| `--danger` | `#ef4444` | errors, cancel, "Khatam" |
| `--warning` | `#eab308` | pending/preparing states |

Status colors (orders): `new` orange, `preparing` yellow, `ready` teal-light, `out_for_delivery` blue `#38bdf8`, `delivered` green, `cancelled` red.
Dark theme hi default (light theme nahi).

## 3. Typography
- Font stack: `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` (demo wali). Urdu text aaye to `'Noto Nastaliq Urdu'` fallback optional.
- Sizes: Hero H1 **42px / 900**, H2 **26px / 900**, card title 16–17px / 800, body 14–15px, small 12–13px. Buttons 14–16px / 800.
- Brand: **CAFE** white + **QASIM** `--accent-light`.
- Prices: bold, `--accent-light`, format `Rs 1,999`.

## 4. Layout
- Max content width **980px**, centered, side padding 14px.
- **Sticky top bar** (logo left, Cart pill right, orange bottom border 2px) + **sticky nav pills** (Home, Menu, Deals, Contact) neeche.
- Menu grid: **2 columns mobile**, 3–4 columns ≥700px.
- Section order: Hero → Marquee → Menu → Deals → Contact → footer. Body ke neeche 96px padding (floating cart button ke liye).
- **Admin layout:** mobile par top bar + bottom nav; ≥1024px par left sidebar (width 240px). Content cards par `--surface` background.
- **POS layout (final):** **Bill Panel upar, Categories + Items neeche.** Bill Panel header ke neeche **sticky** rehta hai (hamesha nazar aaye): ek compact bar jis mein "Counter Bill (N items)", **Total** aur bara **Bill button (56px)**; uske neeche cart lines aur Discount/Delivery/Cash/Change fields. Neeche search + category tabs + items grid. Sirf **ek page scroll**; nested scrollbars nahi (cart lines list sirf 4+ items par apni chhoti max-height scroll le sakti hai). ≥1024px par Bill Panel 3 column ki ek patli patti: [cart lines | 2x2 fields | totals + Bill].

## 5. Components
- **Buttons:** pill (radius 99px). Primary = orange bg white text; Secondary = `--surface-2`; Danger = red; Disabled = 50% opacity. Min height 44px (POS "Bill" button **56px**, full width, bold).
- **Tabs (category):** horizontal scroll pills; active = orange.
- **Item card:** image (4:3, `object-fit: cover`, lazy), badge chip top-left (Bestseller/Special/Deal — orange), name, short desc (2 lines clamp), price + "+ Add" button. "Khatam" = grayscale + red chip.
- **Modal / bottom sheet:** mobile par bottom sheet (slide-up), desktop par centered modal; "Band karein ✕" close.
- **Cart drawer:** right/bottom sheet; line items with qty stepper (− qty +), remove, totals, primary CTA.
- **Inputs:** `--surface` bg, 2px `--border`, focus par `--accent` border, 14px radius, 16px font (iOS zoom na ho).
- **Cards (admin):** `--surface`, radius 16px, padding 14–16px, subtle border.
- **StatCard:** bara number (Rs) + label + chhota icon.
- **Tables (admin):** mobile par card-list ban jayen; desktop par table.
- **Toast:** upar-center/neeche, 2–3 sec.
- **StatusBadge:** pill with status color.
- **Empty/Loading:** skeleton shimmer (light), empty state icon + message.

## 6. Responsive Behavior
- Breakpoints: `<700px` mobile, `700–1023px` tablet, `≥1024px` desktop.
- Customer site fully mobile-optimized (zyada log phone se aayenge).
- POS **tablet/Android phone** par best; touch targets bade, no hover dependence.
- Admin tables: horizontally scroll nahi, card layout.

## 7. Receipt (Print) Design
- Monospace plain layout, **80mm = 48 chars/line** (58mm = 32). Header centered **bold double-size** "CAFE QASIM", neeche address + phone, dashed line, Bill No/Date, items table (Item … Qty … Amt), dashed line, Subtotal/Discount/Delivery, **TOTAL (bold, double height)**, footer centered. English/Roman Urdu text sirf (Urdu script nahi).
- Browser-print fallback ka CSS: white bg, black text, `@page { size: 80mm auto; margin: 0 }`, width 72mm.

## 8. Animations (sirf Home page, halki)
1. **Hero image slow zoom** (scale 1 → 1.08, 9s, alternate, ease-in-out).
2. **Hero text fade-up** on load (0.9s).
3. **Hero chips fade-up** (staggered 0.15s).
4. **Marquee strip** (orange) slow scroll (16s linear loop) — e.g. "Garam Garam Paratha • Chicken Karahi • BBQ • Fresh Chai • Free Delivery..." (text owner badal sakta hai).
5. **Subtle steam** — 2–3 soft translucent wisps over hero food image (very light opacity, CSS only). **Cartoon/emoji animations nahi.**
6. Cards par section-scroll fade-in (IntersectionObserver, ek baar).
- `prefers-reduced-motion` mein sab animations band.
- Admin/POS: sirf button press feedback aur modal slide transitions (≤200ms).

## 8b. Category Banner
- Menu grid ke upar full-width banner, **height 205px mobile / 260px ≥700px**, radius 20px, orange translucent border (`rgba(251,146,60,.45)`), andar neeche dark shade gradient (caption parhne ke liye).
- Video: `object-fit: cover`, muted loop autoplay, caption neeche center (white, bold, text-shadow). Image bhi same.
- Default banner bilkul `07_Design_Reference.html` jaisa: real footage video (`.scene` — height 230px, radius 20px, border `rgba(251,146,60,.45)`, shadow), neeche gradient shade, caption center (span `#fdba74`), upar-left "● REAL FOOTAGE" chip, video fade-in .55s, image fallback. Cartoon/SVG scenes **nahi**.
- Category badalne par banner fade transition (≤250ms).

## 9. Accessibility
- Text/background contrast kam az kam WCAG AA (white on `#06231f` ✔; orange buttons par white bold text size ≥14px).
- Har image par `alt` (item ka naam).
- Buttons ke labels, icon-only buttons par `aria-label`.
- Keyboard focus ring (orange outline 2px).
- Form errors text mein + color mein.

## 10. Image & Icon Direction
- Hero + menu items + deals ki **real food photos** (landscape/4:3), warm natural look.
- Logo: text-based "CAFE QASIM" (demo jaisa); agar logo image ho to `Images Workflow` se.
- Icons: simple line icons (cart, phone, location, clock, WhatsApp, printer, bell, plus/minus). Icons **images ki form mein** bhi lag sakte hain (Images Workflow ke mutabiq) — jab tak images na hon, `lucide-react` icons.
- Image placeholders (jab tak real images nahi): `--surface-2` background + simple food icon.
- Sab images ka size fixed aspect ratio; `object-fit: cover`; border-radius 14–16px.

## 11. Copy / Tone (Customer Site)
Roman Urdu + English mix (demo jaisa): "Hamara **Menu**", "Khaas **Deals**", "Rabta karein", "Cart Mein Add Karein", "Order Place Karein", "Band karein ✕". Contact: Mazhar Farid Colony, Sadiqabad • Roz subah 4:00 — raat 12:00. Phones: +92 300 3099954, +92 300 7641905.
