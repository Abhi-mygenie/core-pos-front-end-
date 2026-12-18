// CR-568: acting-device mute — origin tag (primary) + strict per-order legacy fallback
import {
  isLocalActorAlert,
  beginStampFromApi,
  resolveStamp,
  cancelStamp,
  originFromPayload,
  _resetMuteStateForTests,
} from '../../utils/localAlertMute';
import { getOriginDevice, _resetOriginDeviceForTests } from '../../utils/originDevice';

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-16T10:00:00Z'));
  sessionStorage.clear();
  _resetOriginDeviceForTests();
  _resetMuteStateForTests();
});
afterEach(() => jest.useRealTimers());

const place = () => beginStampFromApi({ baseURL: 'https://x', url: '/api/v2/vendoremployee/order/place-order', data: {} });

describe('origin tag (new backend)', () => {
  test('own origin is muted, regardless of order id or sound', () => {
    const me = getOriginDevice();
    expect(isLocalActorAlert({ orderId: 101, sound: 'new_order', originDevice: me })).toBe(true);
    expect(isLocalActorAlert({ orderId: 0, sound: 'silent', originDevice: me })).toBe(true);
  });
  test('another device origin rings', () => {
    expect(isLocalActorAlert({ orderId: 101, sound: 'order_ready', originDevice: 'other-tab' })).toBe(false);
  });
  test('empty origin (aggregator / scheduler) always rings, even right after my own action', () => {
    place();
    expect(isLocalActorAlert({ orderId: 205, sound: 'swiggy_new_order', originDevice: '' })).toBe(false);
    expect(isLocalActorAlert({ orderId: 205, sound: 'new_order', originDevice: '' })).toBe(false);
  });
  test('no timer: a different order one second later still rings', () => {
    const me = getOriginDevice();
    expect(isLocalActorAlert({ orderId: 1, sound: 'new_order', originDevice: me })).toBe(true);
    jest.advanceTimersByTime(1000);
    expect(isLocalActorAlert({ orderId: 2, sound: 'new_order', originDevice: 'someone-else' })).toBe(false);
  });
  test('origin id is stable per tab', () => {
    expect(getOriginDevice()).toBe(getOriginDevice());
    expect(getOriginDevice().length).toBeGreaterThan(8);
  });
  test('originFromPayload: key absent -> undefined; present -> string', () => {
    expect(originFromPayload({ sound: 'x' })).toBeUndefined();
    expect(originFromPayload({ origin_device: '' })).toBe('');
    expect(originFromPayload({ origin_device: 'abc' })).toBe('abc');
    expect(originFromPayload(null)).toBeUndefined();
  });
});

describe('legacy fallback (old backend, origin_device key absent)', () => {
  test('Place in flight mutes only its exact new_order tone, never aggregator / YTC', () => {
    place();
    expect(isLocalActorAlert({ orderId: 101, sound: 'new_order' })).toBe(true);
    expect(isLocalActorAlert({ orderId: 205, sound: 'swiggy_new_order' })).toBe(false);
    expect(isLocalActorAlert({ orderId: 206, sound: 'confirm_order' })).toBe(false);
  });
  test('pending Place expires after 3 s', () => {
    place();
    jest.advanceTimersByTime(3100);
    expect(isLocalActorAlert({ orderId: 101, sound: 'new_order' })).toBe(false);
  });
  test('after the response, Place is strictly per order', () => {
    const stamp = place();
    resolveStamp(stamp, { order_id: 101 });
    expect(isLocalActorAlert({ orderId: 101, sound: 'new_order' })).toBe(true);
    expect(isLocalActorAlert({ orderId: 102, sound: 'new_order' })).toBe(false);
  });
  test('a failed request leaves no stamp', () => {
    const stamp = place();
    cancelStamp(stamp);
    expect(isLocalActorAlert({ orderId: 101, sound: 'new_order' })).toBe(false);
  });
  test('Confirm of order A does not mute confirm_order for order B', () => {
    beginStampFromApi({ baseURL: 'https://x', url: '/api/v2/vendoremployee/order/confirm-order', data: { order_id: 'A1' } });
    expect(isLocalActorAlert({ orderId: 'A1', sound: 'confirm_order' })).toBe(true);
    expect(isLocalActorAlert({ orderId: 'B2', sound: 'confirm_order' })).toBe(false);
  });
  test('Ready is per order and an alert without an id is not muted', () => {
    beginStampFromApi({
      baseURL: 'https://x',
      url: '/api/v2/vendoremployee/order/food-status-update',
      data: { order_id: 7, order_status: 'ready' },
    });
    expect(isLocalActorAlert({ orderId: 7, sound: 'order_ready' })).toBe(true);
    expect(isLocalActorAlert({ orderId: 8, sound: 'order_ready' })).toBe(false);
    expect(isLocalActorAlert({ orderId: null, sound: 'order_ready' })).toBe(false);
  });
  test('Cancel with order_id 0 (old backend) is muted for 3 s only', () => {
    beginStampFromApi({
      baseURL: 'https://x',
      url: '/api/v2/vendoremployee/order/order-status-update',
      data: { order_id: 7, order_status: 'cancelled' },
    });
    expect(isLocalActorAlert({ orderId: 0, sound: 'silent' })).toBe(true);
    jest.advanceTimersByTime(3100);
    expect(isLocalActorAlert({ orderId: 0, sound: 'silent' })).toBe(false);
  });
});
