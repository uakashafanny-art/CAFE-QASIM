import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildCustomerCustomWhatsAppUrl,
  buildCustomerOrderWhatsAppMessage,
  buildCustomerOrderWhatsAppUrl,
  formatCustomerWaDigits,
} from './customerPhoneWa';

describe('customerPhoneWa', () => {
  it('converts Pakistani 03xx, +92, 0092, spaces, and dashes cleanly to 923xx', () => {
    assert.equal(formatCustomerWaDigits('03001234567'), '923001234567');
    assert.equal(formatCustomerWaDigits('0300-1234567'), '923001234567');
    assert.equal(formatCustomerWaDigits('0300 123 4567'), '923001234567');
    assert.equal(formatCustomerWaDigits('+92 300 1234567'), '923001234567');
    assert.equal(formatCustomerWaDigits('+92-301-9876543'), '923019876543');
    assert.equal(formatCustomerWaDigits('0092 312 5556677'), '923125556677');
    assert.equal(formatCustomerWaDigits('+92 0300 1234567'), '923001234567');
    assert.equal(formatCustomerWaDigits('923001234567'), '923001234567');
    assert.equal(formatCustomerWaDigits('3001234567'), '923001234567');
    assert.equal(formatCustomerWaDigits('+971 50 123 4567'), '971501234567');
  });

  it('returns null for missing, short, malformed, or invalid customer numbers', () => {
    assert.equal(formatCustomerWaDigits(null), null);
    assert.equal(formatCustomerWaDigits(undefined), null);
    assert.equal(formatCustomerWaDigits(''), null);
    assert.equal(formatCustomerWaDigits('   '), null);
    assert.equal(formatCustomerWaDigits('abc'), null);
    assert.equal(formatCustomerWaDigits('0300-abc-4567'), null);
    assert.equal(formatCustomerWaDigits('0300123'), null);
    assert.equal(formatCustomerWaDigits('12345'), null);
    assert.equal(formatCustomerWaDigits('00000000000'), null);
    assert.equal(formatCustomerWaDigits('03001234567890'), null);
  });

  it('builds customer order WhatsApp URL with order number, total, status, and Cafe Qasim', () => {
    const msg = buildCustomerOrderWhatsAppMessage({
      customerName: 'Usman',
      orderNo: 1088,
      total: 1450,
      status: 'preparing',
      cafeName: 'Cafe Qasim',
    });
    assert.match(msg, /Assalam-o-Alaikum Usman!/);
    assert.match(msg, /Cafe Qasim/);
    assert.match(msg, /Order #1088/);
    assert.match(msg, /Total: Rs 1,450/);
    assert.match(msg, /Status: Preparing/);

    const url = buildCustomerOrderWhatsAppUrl({
      phone: '0300-1234567',
      customerName: 'Usman',
      orderNo: 1088,
      total: 1450,
      status: 'preparing',
      cafeName: 'Cafe Qasim',
    });
    assert.ok(url && url.startsWith('https://wa.me/923001234567?text='));
    const decoded = decodeURIComponent(url.split('?text=')[1]);
    assert.ok(decoded.includes('Order #1088'));
    assert.ok(decoded.includes('Rs 1,450'));
    assert.ok(decoded.includes('Cafe Qasim'));
  });

  it('returns null URL for invalid customer numbers so callers render plain text only', () => {
    assert.equal(
      buildCustomerOrderWhatsAppUrl({
        phone: 'invalid-phone',
        orderNo: 1088,
        total: 1450,
        status: 'new',
      }),
      null
    );
    assert.equal(buildCustomerCustomWhatsAppUrl('123', 'Hello'), null);
    assert.equal(
      buildCustomerCustomWhatsAppUrl('+92 300 7641905', 'Order Ready'),
      'https://wa.me/923007641905?text=Order%20Ready'
    );
  });
});
