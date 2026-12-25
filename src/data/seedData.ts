import type {
  CashClosing,
  Category,
  Deal,
  Expense,
  MenuItem,
  Order,
  Profile,
  Settings,
} from '../types/db';
import { slugifyAssetName } from '../lib/bannerConfig';
import { getPktToday, getPktDateDaysAgo } from '../lib/format';

export const HERO_IMAGE = '/images/hero.jpg';

export const CATEGORY_IMAGES: Record<string, string> = {
  Nashta: '/images/menu/item-7-halwa-puri-nashta.jpg',
  Paratha: '/images/menu/item-1-aloo-paratha.jpg',
  Salan: '/images/menu/item-26-chicken-biryani.jpg',
  Karahi: '/images/menu/item-27-chicken-karahi-half.jpg',
  'Roti & Naan': '/images/menu/item-33-tandoori-naan.jpg',
  BBQ: '/images/menu/item-42-bbq-platter.jpg',
  'Fast Food': '/images/menu/item-44-zinger-burger.jpg',
  'Chai & Drinks': '/images/chai.jpg',
};

export const SEED_SETTINGS: Settings = {
  id: 1,
  cafe_name: 'Cafe Qasim',
  phone_1: '+92 300 3099954',
  phone_2: '+92 313 6444141',
  address: 'Mazhar Farid Colony, Sadiqabad',
  timings_text: 'Roz subah 4:00 — raat 12:00',
  receipt_footer: 'Shukriya! Phir tashreef layein',
  delivery_fee: 0,
  min_order: 0,
  online_orders_enabled: true,
  paper_width_mm: 80,
  printer_name: 'Thermal BLE Printer',
  all_banner_type: 'default',
  all_banner_video_url: null,
  all_banner_poster_url: null,
  all_banner_image_url: null,
  all_banner_caption: null,
  hero_image_url: null,
  hero_subtitle: null,
  hero_chips: null,
  marquee_text: null,
};

export const SEED_CATEGORIES: Category[] = [
  { id: 1, name: 'Nashta', sort_order: 1, is_active: true, banner_type: 'default', banner_video_url: null, banner_poster_url: null, banner_image_url: null, banner_caption: null },
  { id: 7, name: 'Paratha', sort_order: 2, is_active: true, banner_type: 'default', banner_video_url: null, banner_poster_url: null, banner_image_url: null, banner_caption: null },
  { id: 2, name: 'Salan', sort_order: 3, is_active: true, banner_type: 'default', banner_video_url: null, banner_poster_url: null, banner_image_url: null, banner_caption: null },
  { id: 3, name: 'Karahi', sort_order: 4, is_active: true, banner_type: 'default', banner_video_url: null, banner_poster_url: null, banner_image_url: null, banner_caption: null },
  { id: 8, name: 'Roti & Naan', sort_order: 5, is_active: true, banner_type: 'default', banner_video_url: null, banner_poster_url: null, banner_image_url: null, banner_caption: null },
  { id: 4, name: 'BBQ', sort_order: 6, is_active: true, banner_type: 'default', banner_video_url: null, banner_poster_url: null, banner_image_url: null, banner_caption: null },
  { id: 5, name: 'Fast Food', sort_order: 7, is_active: true, banner_type: 'default', banner_video_url: null, banner_poster_url: null, banner_image_url: null, banner_caption: null },
  { id: 6, name: 'Chai & Drinks', sort_order: 8, is_active: true, banner_type: 'default', banner_video_url: null, banner_poster_url: null, banner_image_url: null, banner_caption: null },
];

type RawMenuSeed = [number, string, string, number, string | null, string];

const RAW_MENU: RawMenuSeed[] = [
  [1, 'Aloo Paratha', 'Paratha', 120, 'Bestseller', 'Garam garam aloo paratha, makhan aur raita ke saath'],
  [2, 'Chicken Paratha', 'Paratha', 220, 'Special', 'Chicken bhara hua paratha, chatni ke saath'],
  [3, 'Sada Paratha', 'Paratha', 80, null, 'Desi ghee sada paratha'],
  [4, 'Desi Omelette', 'Nashta', 120, null, 'Masala omelette, hari mirch aur dhania'],
  [5, 'Fry Egg (Half Fry)', 'Nashta', 100, null, 'Half fry anda, namak kali mirch'],
  [6, 'Channay Plate', 'Nashta', 150, null, 'Nashta channay, naan ke saath'],
  [7, 'Halwa Puri Nashta', 'Nashta', 250, 'Special', 'Halwa, puri, channay aur aloo bhaji'],
  [8, 'Doodh Patti + Paratha', 'Nashta', 180, null, 'Doodh patti chai aur sada paratha combo'],
  [9, 'Qeema Paratha', 'Paratha', 250, null, 'Qeema bhara paratha, raita ke saath'],
  [10, 'Chicken Salan (Half Plate)', 'Salan', 250, null, 'Chicken Salan half plate, garam garam roti/naan ke saath'],
  [11, 'Chicken Salan (Full Plate)', 'Salan', 450, null, 'Chicken Salan full plate, family ke liye best'],
  [12, 'Daal Fry Tarka (Half Plate)', 'Salan', 150, null, 'Daal Fry Tarka half plate, garam garam roti/naan ke saath'],
  [13, 'Daal Fry Tarka (Full Plate)', 'Salan', 250, null, 'Daal Fry Tarka full plate, family ke liye best'],
  [14, 'Mix Sabzi (Half Plate)', 'Salan', 150, null, 'Mix Sabzi half plate, garam garam roti/naan ke saath'],
  [15, 'Mix Sabzi (Full Plate)', 'Salan', 250, null, 'Mix Sabzi full plate, family ke liye best'],
  [16, 'Aloo Gosht (Half Plate)', 'Salan', 300, null, 'Aloo Gosht half plate, garam garam roti/naan ke saath'],
  [17, 'Aloo Gosht (Full Plate)', 'Salan', 550, null, 'Aloo Gosht full plate, family ke liye best'],
  [18, 'Palak Chicken (Half Plate)', 'Salan', 250, null, 'Palak Chicken half plate, garam garam roti/naan ke saath'],
  [19, 'Palak Chicken (Full Plate)', 'Salan', 450, null, 'Palak Chicken full plate, family ke liye best'],
  [20, 'Chicken Qorma (Half Plate)', 'Salan', 300, null, 'Chicken Qorma half plate, garam garam roti/naan ke saath'],
  [21, 'Chicken Qorma (Full Plate)', 'Salan', 550, null, 'Chicken Qorma full plate, family ke liye best'],
  [22, 'Daal Mash Fry (Half Plate)', 'Salan', 180, null, 'Daal Mash Fry half plate, garam garam roti/naan ke saath'],
  [23, 'Daal Mash Fry (Full Plate)', 'Salan', 300, null, 'Daal Mash Fry full plate, family ke liye best'],
  [24, 'Bhindi Masala (Half Plate)', 'Salan', 180, null, 'Bhindi Masala half plate, garam garam roti/naan ke saath'],
  [25, 'Bhindi Masala (Full Plate)', 'Salan', 300, null, 'Bhindi Masala full plate, family ke liye best'],
  [26, 'Chicken Biryani', 'Salan', 300, 'Bestseller', 'Masala chicken biryani, raita salad ke saath'],
  [27, 'Chicken Karahi (Half)', 'Karahi', 900, 'Bestseller', 'Garam garam desi ghee karahi, adrak aur hari mirch ke saath'],
  [28, 'Chicken Karahi (Full)', 'Karahi', 1700, 'Bestseller', 'Garam garam desi ghee karahi, adrak aur hari mirch ke saath'],
  [29, 'Mutton Karahi (Half)', 'Karahi', 1600, 'Special', 'Naram mutton, khaas masala, koylon wali khushboo'],
  [30, 'Mutton Karahi (Full)', 'Karahi', 3100, 'Special', 'Naram mutton, khaas masala, koylon wali khushboo'],
  [31, 'White Chicken Karahi', 'Karahi', 1100, null, 'Creamy white karahi, halka masala, bachon ko bhi pasand'],
  [32, 'Chicken Handi', 'Karahi', 950, null, 'Mitti ki handi mein creamy chicken'],
  [33, 'Tandoori Naan', 'Roti & Naan', 60, null, 'Garam tandoori naan, karahi ke saath best'],
  [34, 'Roti', 'Roti & Naan', 30, null, 'Taza phulka roti'],
  [35, 'Chicken Seekh Kebab', 'BBQ', 450, 'Bestseller', 'Koylon par bhune chicken seekh kebab (4 pc)'],
  [36, 'Beef Seekh Kebab', 'BBQ', 550, null, 'Juicy beef seekh kebab (4 pc)'],
  [37, 'Chicken Tikka Leg', 'BBQ', 350, null, 'Masala tikka leg piece, raita ke saath'],
  [38, 'Chicken Tikka Chest', 'BBQ', 380, null, 'Bara chest piece, andar tak masala'],
  [39, 'Malai Boti', 'BBQ', 650, 'Special', 'Creamy malai boti, munh mein ghul jane wali'],
  [40, 'Chicken Boti', 'BBQ', 550, null, 'Chatpati chicken boti skewer'],
  [41, 'BBQ Wings (6 pc)', 'BBQ', 450, null, 'Smoky grilled wings'],
  [42, 'BBQ Platter', 'BBQ', 2499, 'Family', 'Seekh, tikka, boti, wings — poori family ke liye'],
  [43, 'Reshmi Kebab', 'BBQ', 600, null, 'Naram reshmi kebab, halka creamy zaiqa'],
  [44, 'Zinger Burger', 'Fast Food', 450, 'Bestseller', 'Crispy zinger, cheese aur khaas sauce'],
  [45, 'Beef Burger', 'Fast Food', 550, null, 'Juicy beef patty, cheese slice ke saath'],
  [46, 'Chicken Shawarma', 'Fast Food', 250, null, 'Garlic sauce wala shawarma wrap'],
  [47, 'Chicken Tikka Pizza (M)', 'Fast Food', 999, null, 'Cheesy tikka pizza, medium size'],
  [48, 'French Fries', 'Fast Food', 200, null, 'Crispy golden fries'],
  [49, 'Loaded Fries', 'Fast Food', 400, 'Special', 'Cheese sauce aur chicken ke saath loaded'],
  [50, 'Chicken Nuggets (6 pc)', 'Fast Food', 350, null, 'Crispy nuggets, dip ke saath'],
  [51, 'Kashmiri Chai', 'Chai & Drinks', 200, 'Special', 'Gulabi Kashmiri chai, badam pista ke saath'],
  [52, 'Sweet Lassi', 'Chai & Drinks', 200, null, 'Thandi meethi lassi ka bara glass'],
  [53, 'Mint Lemonade', 'Chai & Drinks', 150, null, 'Fresh mint aur lemon, thanda thanda'],
  [54, 'Fresh Orange Juice', 'Chai & Drinks', 250, null, 'Taza santray ka juice'],
  [55, 'Cold Drink', 'Chai & Drinks', 120, null, 'Thandi cold drink glass ke saath'],
  [56, 'Green Tea Qahwa', 'Chai & Drinks', 80, null, 'Halka qahwa, khane ke baad best'],
];

const catIdByName = new Map(SEED_CATEGORIES.map((c) => [c.name, c.id]));

export const SEED_MENU_ITEMS: MenuItem[] = RAW_MENU.map(([id, name, cat, rate, badge, description]) => ({
  id,
  category_id: catIdByName.get(cat) ?? 1,
  category_name: cat,
  name,
  description,
  rate,
  badge,
  image_url: `/images/menu/item-${id}-${slugifyAssetName(name)}.jpg`,
  is_available: true,
  is_active: true,
  sort_order: id,
}));

export const SEED_DEALS: Deal[] = [
  {
    id: 101,
    name: 'Family Deal',
    description: 'Chicken Karahi Half + 4 Naan + Cold Drink 1.5L',
    price: 1999,
    badge: 'Deal',
    image_url: '/images/deals/deal-101-family-deal.jpg',
    is_available: true,
    is_active: true,
    sort_order: 1,
  },
  {
    id: 102,
    name: 'BBQ Platter Deal',
    description: 'Poora BBQ platter + 4 Naan + Raita + Salad',
    price: 2499,
    badge: 'Deal',
    image_url: '/images/deals/deal-102-bbq-platter-deal.jpg',
    is_available: true,
    is_active: true,
    sort_order: 2,
  },
  {
    id: 103,
    name: 'Student Deal',
    description: 'Zinger Burger + Fries + Cold Drink',
    price: 599,
    badge: 'Deal',
    image_url: '/images/deals/deal-103-student-deal.jpg',
    is_available: true,
    is_active: true,
    sort_order: 3,
  },
];

const seedMenuById = new Map(SEED_MENU_ITEMS.map((i) => [i.id, i.image_url]));
const seedMenuByName = new Map(SEED_MENU_ITEMS.map((i) => [i.name.trim().toLowerCase(), i.image_url]));
const seedDealById = new Map(SEED_DEALS.map((d) => [d.id, d.image_url]));
const seedDealByName = new Map(SEED_DEALS.map((d) => [d.name.trim().toLowerCase(), d.image_url]));

export function resolveMenuItemImage(item: {
  id: number;
  name: string;
  image_url: string | null | undefined;
}): string | null {
  if (item.image_url && !item.image_url.startsWith('/src/assets/')) {
    return item.image_url;
  }
  return seedMenuByName.get(item.name.trim().toLowerCase()) ?? seedMenuById.get(item.id) ?? null;
}

export function resolveDealImage(deal: {
  id: number;
  name: string;
  image_url: string | null | undefined;
}): string | null {
  if (deal.image_url && !deal.image_url.startsWith('/src/assets/')) {
    return deal.image_url;
  }
  return seedDealByName.get(deal.name.trim().toLowerCase()) ?? seedDealById.get(deal.id) ?? null;
}

export const SEED_OWNER_PROFILE: Profile = {
  id: 'owner-1',
  full_name: 'Qasim Malik',
  email: 'owner@cafeqasim.pk',
  role: 'owner',
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
};

export function createSeedOrders(): Order[] {
  const today = getPktToday();
  const yesterday = getPktDateDaysAgo(1);
  const nowIso = new Date().toISOString();
  const yIso = new Date(Date.now() - 86_400_000).toISOString();

  return [
    {
      id: 'ord-1001',
      order_no: 1001,
      source: 'counter',
      status: 'completed',
      payment_method: 'cash',
      payment_status: 'paid',
      customer_name: null,
      customer_phone: null,
      customer_address: null,
      note: null,
      subtotal: 420,
      discount: 0,
      delivery_fee: 0,
      total: 420,
      amount_received: 500,
      change_given: 80,
      cancel_reason: null,
      cancelled_by: null,
      cancelled_at: null,
      created_by: 'owner-1',
      created_by_name: 'Qasim Malik',
      updated_by: 'owner-1',
      business_date: today,
      created_at: nowIso,
      updated_at: nowIso,
      items: [
        {
          id: 1,
          order_id: 'ord-1001',
          item_type: 'item',
          menu_item_id: 1,
          deal_id: null,
          name_snapshot: 'Aloo Paratha',
          rate_snapshot: 120,
          quantity: 2,
          line_total: 240,
        },
        {
          id: 2,
          order_id: 'ord-1001',
          item_type: 'item',
          menu_item_id: 8,
          deal_id: null,
          name_snapshot: 'Doodh Patti + Paratha',
          rate_snapshot: 180,
          quantity: 1,
          line_total: 180,
        },
      ],
      history: [
        {
          id: 1,
          order_id: 'ord-1001',
          from_status: null,
          to_status: 'completed',
          changed_by: 'owner-1',
          changed_by_name: 'Qasim Malik',
          note: 'Counter POS bill',
          created_at: nowIso,
        },
      ],
    },
    {
      id: 'ord-1002',
      order_no: 1002,
      source: 'online',
      status: 'delivered',
      payment_method: 'cash',
      payment_status: 'paid',
      customer_name: 'Tariq Mehmood',
      customer_phone: '03003099954',
      customer_address: 'Mazhar Farid Colony, Gali 4, Sadiqabad',
      note: 'Raita alag pack karein',
      subtotal: 1999,
      discount: 0,
      delivery_fee: 0,
      total: 1999,
      amount_received: null,
      change_given: null,
      cancel_reason: null,
      cancelled_by: null,
      cancelled_at: null,
      created_by: null,
      updated_by: 'owner-1',
      business_date: today,
      created_at: nowIso,
      updated_at: nowIso,
      items: [
        {
          id: 3,
          order_id: 'ord-1002',
          item_type: 'deal',
          menu_item_id: null,
          deal_id: 101,
          name_snapshot: 'Family Deal',
          rate_snapshot: 1999,
          quantity: 1,
          line_total: 1999,
        },
      ],
      history: [
        {
          id: 2,
          order_id: 'ord-1002',
          from_status: null,
          to_status: 'new',
          changed_by: null,
          changed_by_name: 'Online Customer',
          note: null,
          created_at: nowIso,
        },
        {
          id: 3,
          order_id: 'ord-1002',
          from_status: 'new',
          to_status: 'delivered',
          changed_by: 'owner-1',
          changed_by_name: 'Qasim Malik',
          note: null,
          created_at: nowIso,
        },
      ],
    },
    {
      id: 'ord-1003',
      order_no: 1003,
      source: 'online',
      status: 'new',
      payment_method: 'cash',
      payment_status: 'pending',
      customer_name: 'Salman Khan',
      customer_phone: '03017654321',
      customer_address: 'Model Town Block B, Sadiqabad',
      note: 'Spicy kam rakhein',
      subtotal: 1100,
      discount: 0,
      delivery_fee: 0,
      total: 1100,
      amount_received: null,
      change_given: null,
      cancel_reason: null,
      cancelled_by: null,
      cancelled_at: null,
      created_by: null,
      updated_by: null,
      business_date: today,
      created_at: nowIso,
      updated_at: nowIso,
      items: [
        {
          id: 4,
          order_id: 'ord-1003',
          item_type: 'item',
          menu_item_id: 39,
          deal_id: null,
          name_snapshot: 'Malai Boti',
          rate_snapshot: 650,
          quantity: 1,
          line_total: 650,
        },
        {
          id: 5,
          order_id: 'ord-1003',
          item_type: 'item',
          menu_item_id: 44,
          deal_id: null,
          name_snapshot: 'Zinger Burger',
          rate_snapshot: 450,
          quantity: 1,
          line_total: 450,
        },
      ],
      history: [
        {
          id: 4,
          order_id: 'ord-1003',
          from_status: null,
          to_status: 'new',
          changed_by: null,
          changed_by_name: 'Online Customer',
          note: null,
          created_at: nowIso,
        },
      ],
    },
    {
      id: 'ord-1000',
      order_no: 1000,
      source: 'counter',
      status: 'completed',
      payment_method: 'cash',
      payment_status: 'paid',
      customer_name: null,
      customer_phone: null,
      customer_address: null,
      note: null,
      subtotal: 1700,
      discount: 0,
      delivery_fee: 0,
      total: 1700,
      amount_received: 2000,
      change_given: 300,
      cancel_reason: null,
      cancelled_by: null,
      cancelled_at: null,
      created_by: 'owner-1',
      created_by_name: 'Qasim Malik',
      updated_by: 'owner-1',
      business_date: yesterday,
      created_at: yIso,
      updated_at: yIso,
      items: [
        {
          id: 6,
          order_id: 'ord-1000',
          item_type: 'item',
          menu_item_id: 28,
          deal_id: null,
          name_snapshot: 'Chicken Karahi (Full)',
          rate_snapshot: 1700,
          quantity: 1,
          line_total: 1700,
        },
      ],
      history: [],
    },
  ];
}

export function createSeedExpenses(): Expense[] {
  const today = getPktToday();
  const yesterday = getPktDateDaysAgo(1);
  return [
    {
      id: 1,
      expense_date: today,
      title: 'Taza Sabzi, Tamatar & Adrak',
      category: 'Samaan',
      amount: 850,
      note: 'Subah ki mandi kharidari',
      created_by: 'owner-1',
      created_at: new Date().toISOString(),
    },
    {
      id: 2,
      expense_date: today,
      title: 'Doodh & Makhan',
      category: 'Samaan',
      amount: 600,
      note: 'Chai aur Paratha ke liye',
      created_by: 'owner-1',
      created_at: new Date().toISOString(),
    },
    {
      id: 3,
      expense_date: yesterday,
      title: 'Cylinder Gas Refill',
      category: 'Bijli/Gas',
      amount: 1200,
      note: null,
      created_by: 'owner-1',
      created_at: new Date(Date.now() - 86_400_000).toISOString(),
    },
  ];
}

export function createSeedClosings(): CashClosing[] {
  const yesterday = getPktDateDaysAgo(1);
  return [
    {
      id: 1,
      closing_date: yesterday,
      opening_cash: 2000,
      expected_cash: 2500,
      actual_cash: 2500,
      difference: 0,
      note: 'Hisaab barabar',
      created_by: 'owner-1',
      created_at: new Date(Date.now() - 86_400_000).toISOString(),
    },
  ];
}
