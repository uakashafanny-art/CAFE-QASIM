import { formatRs } from './format';
import type { Settings } from '../types/db';

export type CustomerOrderType = 'delivery' | 'takeaway' | 'table';

/**
 * Single source of truth for minimum order & delivery rules across the entire app.
 * Uses Admin Settings values when configured (> 0); falls back only to these constants.
 */
export const DEFAULT_MIN_ORDER_RS = 200;
export const DEFAULT_DELIVERY_TIME_LABEL = '30–45 min';
export const DEFAULT_DELIVERY_AREA_LABEL = 'Mazhar Farid Colony, Sadiqabad';

export interface OrderRules {
  minOrder: number;
  deliveryFee: number;
  deliveryFeeLabel: string;
  isDeliveryFreeOrConfirm: boolean;
  deliveryTimeLabel: string;
  deliveryAreaLabel: string;
}

export interface OrderCartEvaluation extends OrderRules {
  subtotal: number;
  discount: number;
  orderType: CustomerOrderType;
  appliedDeliveryFee: number;
  appliedDeliveryFeeLabel: string;
  remainingForMin: number;
  belowMinOrder: boolean;
  progressPct: number;
  total: number;
}

export function formatDeliveryFeeLabel(fee: number): string {
  const clean = Math.max(0, Math.round(Number(fee) || 0));
  return clean > 0 ? formatRs(clean) : 'Free / Confirm on Call';
}

export function getOrderRules(settings?: Partial<Settings> | null): OrderRules {
  const rawMin = Number(settings?.min_order ?? 0);
  const minOrder = Number.isFinite(rawMin) && rawMin > 0 ? Math.round(rawMin) : DEFAULT_MIN_ORDER_RS;

  const rawFee = Number(settings?.delivery_fee ?? 0);
  const deliveryFee = Number.isFinite(rawFee) && rawFee > 0 ? Math.round(rawFee) : 0;

  return {
    minOrder,
    deliveryFee,
    deliveryFeeLabel: formatDeliveryFeeLabel(deliveryFee),
    isDeliveryFreeOrConfirm: deliveryFee === 0,
    deliveryTimeLabel: DEFAULT_DELIVERY_TIME_LABEL,
    deliveryAreaLabel: settings?.address?.trim() || DEFAULT_DELIVERY_AREA_LABEL,
  };
}

export function evaluateOrderCart(params: {
  subtotal: number;
  hasItems: boolean;
  orderType?: CustomerOrderType;
  discount?: number;
  settings?: Partial<Settings> | null;
}): OrderCartEvaluation {
  const rules = getOrderRules(params.settings);
  const orderType: CustomerOrderType = params.orderType ?? 'delivery';
  const subtotal = Math.max(0, Math.round(Number(params.subtotal) || 0));
  const discount = Math.max(0, Math.min(subtotal, Math.round(Number(params.discount) || 0)));

  const appliedDeliveryFee =
    params.hasItems && orderType === 'delivery' ? rules.deliveryFee : 0;
  const appliedDeliveryFeeLabel =
    orderType !== 'delivery'
      ? 'Rs 0 (No Delivery)'
      : rules.deliveryFeeLabel;

  const remainingForMin = Math.max(0, rules.minOrder - subtotal);
  const belowMinOrder = params.hasItems && remainingForMin > 0;
  const progressPct = Math.min(
    100,
    Math.round((subtotal / Math.max(1, rules.minOrder)) * 100)
  );
  const total = Math.max(0, subtotal - discount + appliedDeliveryFee);

  return {
    ...rules,
    subtotal,
    discount,
    orderType,
    appliedDeliveryFee,
    appliedDeliveryFeeLabel,
    remainingForMin,
    belowMinOrder,
    progressPct,
    total,
  };
}
