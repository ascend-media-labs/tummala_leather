import { describe, expect, it } from 'vitest';
import { deliveryTimeline } from '../src/utils/deliveryTimeline.js';

describe('delivery timeline', () => {
  const pending = { status: 'pending_payment', note: 'Stock reserved' };
  const confirmed = { status: 'confirmed', note: 'Payment verified via Razorpay (Test Mode)' };

  it('hides an expired payment prompt without altering the saved history', () => {
    const order = { status: 'confirmed', paymentStatus: 'captured', timeline: [pending, confirmed] };
    expect(deliveryTimeline(order)).toEqual([{ ...confirmed, displayDate: '' }]);
    expect(order.timeline).toHaveLength(2);
  });

  it('keeps the reservation visible while awaiting payment', () => {
    const order = { status: 'pending_payment', paymentStatus: 'created', timeline: [pending] };
    expect(deliveryTimeline(order)[0].note).toBe(pending.note);
  });

  it('uses the recorded order or courier date and omits malformed dates', () => {
    const timestamp = '2027-01-02T12:00:00Z';
    const expected = new Date(timestamp).toLocaleString('en-IN');
    const order = { timeline: [{ ...confirmed, createdAt: timestamp }] };
    expect(deliveryTimeline(order)[0].displayDate).toBe(expected);
    const trackingEvents = [{ status: 'shipped', timestamp }, { status: 'delivered', timestamp: 'bad' }];
    expect(deliveryTimeline(order, { trackingEvents }).map((e) => e.displayDate)).toEqual([expected, '']);
  });
});
