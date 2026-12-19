import type { OrderStatus } from '../types/db';

export interface OrderStatusAlert {
  status: OrderStatus;
  title: string;
  message: string;
  tone: 'success' | 'info' | 'danger';
}

export function isActiveOrderStatus(status?: OrderStatus | null): boolean {
  if (!status) return false;
  return status === 'new' || status === 'preparing' || status === 'ready' || status === 'out_for_delivery';
}

export function getOrderStatusAlert(
  status: OrderStatus,
  orderNo?: number | null
): OrderStatusAlert | null {
  const ref = orderNo ? `Order #${orderNo}` : 'Aapka order';

  switch (status) {
    case 'preparing':
      return {
        status,
        title: 'Aapka order confirm ho gaya hai',
        message: `${ref} confirm ho gaya hai aur kitchen mein tayyar ho raha hai.`,
        tone: 'success',
      };
    case 'ready':
      return {
        status,
        title: 'Aapka order tayyar hai',
        message: `${ref} bilkul tayyar hai.`,
        tone: 'success',
      };
    case 'out_for_delivery':
      return {
        status,
        title: 'Rider nikal chuka hai',
        message: `${ref} delivery ke liye rawana ho gaya hai.`,
        tone: 'info',
      };
    case 'delivered':
    case 'completed':
      return {
        status,
        title: 'Order pahunch gaya hai',
        message: `${ref} mukammal ho gaya hai. Shukriya!`,
        tone: 'success',
      };
    case 'cancelled':
      return {
        status,
        title: 'Order cancel ho gaya hai',
        message: `${ref} cancel kar diya gaya hai. Mazeed maloomat ke liye cafe se rabta karein.`,
        tone: 'danger',
      };
    default:
      return null;
  }
}

export function getOrderStatusShortLabel(status?: OrderStatus | null): string {
  switch (status) {
    case 'new':
      return 'Pending';
    case 'preparing':
      return 'Confirmed';
    case 'ready':
      return 'Tayyar';
    case 'out_for_delivery':
      return 'On the way';
    case 'delivered':
      return 'Delivered';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Pending';
  }
}

export function canSendBrowserNotification(): boolean {
  try {
    return typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted';
  } catch {
    return false;
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return await Notification.requestPermission();
  } catch {
    return 'unsupported';
  }
}

export function sendBrowserOrderNotification(title: string, body: string): boolean {
  if (!canSendBrowserNotification()) return false;
  try {
    new Notification(title, {
      body,
      icon: '/images/hero.jpg',
      tag: `cafe-qasim-order-${title}`,
    });
    return true;
  } catch {
    return false;
  }
}
