export type AdminRole = 'owner';

export type OrderSource = 'counter' | 'online';

export type OrderStatus =
  | 'new'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'cash';
export type PaymentStatus = 'pending' | 'paid' | 'cancelled';

export type ExpenseCategory = 'Samaan' | 'Tankhwah' | 'Bijli/Gas' | 'Kiraya' | 'Other';

export interface Profile {
  id: string;
  full_name: string;
  email?: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
}

export type BannerType = 'default' | 'video' | 'image' | 'none';

export interface Category {
  id: number;
  name: string;
  sort_order: number;
  is_active: boolean;
  banner_type?: BannerType | null;
  banner_video_url?: string | null;
  banner_poster_url?: string | null;
  banner_image_url?: string | null;
  banner_caption?: string | null;
}

export interface MenuItem {
  id: number;
  category_id: number;
  category_name?: string;
  name: string;
  description: string | null;
  rate: number;
  badge: string | null;
  image_url: string | null;
  is_available: boolean;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Deal {
  id: number;
  name: string;
  description: string | null;
  price: number;
  badge: string | null;
  image_url: string | null;
  is_available: boolean;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Settings {
  id: number;
  cafe_name: string;
  phone_1: string;
  phone_2: string;
  waiter_whatsapp_phone?: string | null;
  address: string;
  timings_text: string;
  receipt_footer: string;
  delivery_fee: number;
  min_order: number;
  online_orders_enabled: boolean;
  paper_width_mm: 58 | 80;
  printer_name?: string;
  all_banner_type?: BannerType | null;
  all_banner_video_url?: string | null;
  all_banner_poster_url?: string | null;
  all_banner_image_url?: string | null;
  all_banner_caption?: string | null;
  hero_image_url?: string | null;
  hero_subtitle?: string | null;
  hero_chips?: string[] | null;
  marquee_text?: string | null;
  loyalty_enabled?: boolean;
  loyalty_earn_per_rs?: number;
  loyalty_point_value_rs?: number;
  loyalty_min_redeem_points?: number;
  loyalty_max_discount_pct?: number;
  updated_at?: string;
}

export interface OrderItem {
  id: number;
  order_id: string;
  item_type: 'item' | 'deal';
  menu_item_id: number | null;
  deal_id: number | null;
  name_snapshot: string;
  rate_snapshot: number;
  quantity: number;
  line_total: number;
}

export interface OrderStatusHistory {
  id: number;
  order_id: string;
  from_status: string | null;
  to_status: OrderStatus;
  changed_by: string | null;
  changed_by_name?: string | null;
  note: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_no: number;
  source: OrderSource;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  customer_name: string | null;
  customer_phone: string | null;
  customer_address: string | null;
  note: string | null;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  amount_received: number | null;
  change_given: number | null;
  cancel_reason: string | null;
  cancelled_by: string | null;
  cancelled_at: string | null;
  created_by: string | null;
  created_by_name?: string | null;
  updated_by: string | null;
  business_date: string;
  is_test?: boolean;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  history?: OrderStatusHistory[];
}

export interface Expense {
  id: number;
  expense_date: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface CashClosing {
  id: number;
  closing_date: string;
  opening_cash: number;
  expected_cash: number;
  actual_cash: number;
  difference: number;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface PlaceOnlineOrderPayload {
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  note?: string;
  loyalty_points_redeemed?: number;
  loyalty_discount?: number;
  items: Array<{ type: 'item' | 'deal'; id: number; qty: number }>;
}

export interface CreateCounterOrderPayload {
  items: Array<{ type: 'item' | 'deal'; id: number; qty: number }>;
  discount_type: 'amount' | 'percent' | null;
  discount_value: number;
  delivery_fee: number;
  amount_received: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  loyalty_points_redeemed?: number;
  loyalty_discount?: number;
  note?: string | null;
}

export interface TrackOrderResponse {
  order_no?: number;
  status: OrderStatus;
  created_at: string;
  total: number;
  discount?: number;
  delivery_fee?: number;
  items: Array<{ name: string; qty: number; rate?: number; line_total?: number }>;
}

export interface ReportSummary {
  counter_sales: number;
  online_sales: number;
  total_sales: number;
  counter_orders: number;
  online_orders: number;
  cancelled_orders: number;
  online_pending_value: number;
  expenses_total: number;
  net_profit: number;
}

export interface ReportDailyRow {
  day: string;
  counter_sales: number;
  online_sales: number;
  expenses: number;
}

export interface ReportTopItemRow {
  name: string;
  qty: number;
  revenue: number;
}

export interface DashboardTodayData {
  counter_sales: number;
  online_sales: number;
  total_sales: number;
  orders_count: number;
  new_online_orders: number;
  expenses_total: number;
  net_profit: number;
  top_items: ReportTopItemRow[];
}
