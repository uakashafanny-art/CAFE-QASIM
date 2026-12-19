export function normalizePkPhone(input: string): string {
  const cleaned = input.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+92')) {
    return '0' + cleaned.slice(3);
  }
  if (cleaned.startsWith('92') && cleaned.length === 12) {
    return '0' + cleaned.slice(2);
  }
  return cleaned;
}

const DUMMY_PHONE_PATTERNS = new Set([
  '03000000000',
  '03001234567',
  '03123456789',
  '03012345678',
  '03333333333',
  '03211234567',
  '03451234567',
  '03001111111',
  '03002222222',
  '03009999999',
]);

export function isValidPkMobile(input: string): boolean {
  const normalized = normalizePkPhone(input.trim());
  if (!/^03\d{9}$/.test(normalized)) {
    return false;
  }
  if (DUMMY_PHONE_PATTERNS.has(normalized)) {
    return false;
  }
  // Reject repeated single digit after 03 (e.g. 03444444444) or 7+ identical trailing digits
  const body = normalized.slice(2);
  if (/^(\d)\1{8}$/.test(body) || /(\d)\1{6,}$/.test(body)) {
    return false;
  }
  // Reject simple ascending/descending dummy sequences
  const seq = normalized.slice(4);
  if ('0123456789'.includes(seq) || '9876543210'.includes(seq)) {
    return false;
  }
  return true;
}

export interface CheckoutValidationResult {
  valid: boolean;
  errors: {
    customer_name?: string;
    customer_phone?: string;
    customer_address?: string;
  };
}

export function validateCheckoutInput(data: {
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  order_type?: 'delivery' | 'takeaway' | 'table';
}): CheckoutValidationResult {
  const errors: CheckoutValidationResult['errors'] = {};

  if (data.customer_name.trim().length < 2) {
    errors.customer_name = 'Naam kam az kam 2 harf ka likhein.';
  }

  if (!isValidPkMobile(data.customer_phone.trim())) {
    errors.customer_phone = 'Asal Pakistani mobile number likhein (03xx xxxxxxx). Dummy number qabool nahi hai.';
  }

  const orderType = data.order_type ?? 'delivery';
  if (orderType === 'delivery' && data.customer_address.trim().length < 5) {
    errors.customer_address = 'Mukammal pata likhein (kam az kam 5 harf).';
  } else if (orderType === 'table' && data.customer_address.trim().length < 1) {
    errors.customer_address = 'Table number likhein.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
