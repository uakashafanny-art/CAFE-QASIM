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

export function isValidPkMobile(input: string): boolean {
  const cleaned = input.replace(/[\s\-()]/g, '');
  return /^(\+92|92|0)?3\d{9}$/.test(cleaned);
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
}): CheckoutValidationResult {
  const errors: CheckoutValidationResult['errors'] = {};

  if (data.customer_name.trim().length < 2) {
    errors.customer_name = 'Naam kam az kam 2 harf ka likhein.';
  }

  if (!isValidPkMobile(data.customer_phone.trim())) {
    errors.customer_phone = 'Sahi Pakistani mobile number likhein (maslan 03001234567).';
  }

  if (data.customer_address.trim().length < 5) {
    errors.customer_address = 'Mukammal pata likhein (kam az kam 5 harf).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
