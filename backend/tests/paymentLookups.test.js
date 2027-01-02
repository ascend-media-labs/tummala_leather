import { afterEach, expect, it, vi } from 'vitest';
import * as db from '../src/config/db.js';
import { Order, Payment, Shipment, StockReservation } from '../src/models/index.js';

afterEach(() => vi.restoreAllMocks());

it('fetches only the requested order and still checks ownership', async () => {
  const query = vi.fn().mockResolvedValue([[{ id: '123', data: { user: 'owner' } }]]);
  vi.spyOn(db, 'getPool').mockReturnValue({ query });
  expect(await Order.findOne({ _id: '123', user: 'someone-else' })).toBeNull();
  expect(query).toHaveBeenCalledWith('SELECT * FROM `orders` WHERE id = ?', ['123']);
  expect(await Order.findOne({ _id: '123', user: 'owner' })).toBeTruthy();
});

it('uses exact indexed payment filters and leaves compound operators intact', async () => {
  const query = vi.fn().mockResolvedValue([[]]);
  vi.spyOn(db, 'getPool').mockReturnValue({ query });
  for (const model of [Payment, Shipment, StockReservation]) {
    await model.find({ order: '123' });
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining('WHERE order_id = ?'), ['123']);
  }
  await Payment.findOne({ razorpayOrderId: 'order_example' });
  expect(query).toHaveBeenLastCalledWith(expect.stringContaining('WHERE razorpay_order_id = ?'), ['order_example']);
  await Payment.find({ order: { $in: ['123', '456'] } });
  expect(query).toHaveBeenLastCalledWith('SELECT * FROM `payments`', []);
});
