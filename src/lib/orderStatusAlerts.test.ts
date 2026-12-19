import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getOrderStatusAlert,
  getOrderStatusShortLabel,
  isActiveOrderStatus,
} from './orderStatusAlerts';

describe('orderStatusAlerts', () => {
  it('identifies active vs final order statuses correctly', () => {
    assert.equal(isActiveOrderStatus('new'), true);
    assert.equal(isActiveOrderStatus('preparing'), true);
    assert.equal(isActiveOrderStatus('ready'), true);
    assert.equal(isActiveOrderStatus('out_for_delivery'), true);

    assert.equal(isActiveOrderStatus('delivered'), false);
    assert.equal(isActiveOrderStatus('completed'), false);
    assert.equal(isActiveOrderStatus('cancelled'), false);
    assert.equal(isActiveOrderStatus(null), false);
    assert.equal(isActiveOrderStatus(undefined), false);
  });

  it('builds clear Roman Urdu alerts for every transition status', () => {
    assert.equal(getOrderStatusAlert('new', 1005), null);

    const confirmed = getOrderStatusAlert('preparing', 1005);
    assert.ok(confirmed);
    assert.equal(confirmed.title, 'Aapka order confirm ho gaya hai');
    assert.match(confirmed.message, /Order #1005/);
    assert.equal(confirmed.tone, 'success');

    const ready = getOrderStatusAlert('ready', 1005);
    assert.ok(ready);
    assert.match(ready.title, /tayyar/i);
    assert.equal(ready.tone, 'success');

    const rider = getOrderStatusAlert('out_for_delivery', 1005);
    assert.ok(rider);
    assert.match(rider.title, /Rider/i);
    assert.equal(rider.tone, 'info');

    const delivered = getOrderStatusAlert('delivered', 1005);
    assert.ok(delivered);
    assert.equal(delivered.tone, 'success');

    const cancelled = getOrderStatusAlert('cancelled', 1005);
    assert.ok(cancelled);
    assert.equal(cancelled.tone, 'danger');
  });

  it('returns concise short labels for order cards', () => {
    assert.equal(getOrderStatusShortLabel('new'), 'Pending');
    assert.equal(getOrderStatusShortLabel('preparing'), 'Confirmed');
    assert.equal(getOrderStatusShortLabel('ready'), 'Tayyar');
    assert.equal(getOrderStatusShortLabel('out_for_delivery'), 'On the way');
    assert.equal(getOrderStatusShortLabel('delivered'), 'Delivered');
    assert.equal(getOrderStatusShortLabel('completed'), 'Completed');
    assert.equal(getOrderStatusShortLabel('cancelled'), 'Cancelled');
    assert.equal(getOrderStatusShortLabel(undefined), 'Pending');
  });
});
