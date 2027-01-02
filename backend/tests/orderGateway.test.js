import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Order, Payment } from '../src/models/index.js';
import { verifyOrderPayment } from '../src/controllers/order.controller.js';
import { initiateOrderPayment } from '../src/controllers/payment.controller.js';
import * as gateway from '../src/services/razorpay.service.js';
import { commitOrderPaymentReservations } from '../src/services/order.service.js';

vi.mock('../src/models/index.js', () => ({
  Order: { findOne: vi.fn() }, Payment: { findOne: vi.fn() },
}));
vi.mock('../src/services/order.service.js', () => ({ commitOrderPaymentReservations: vi.fn() }));
vi.mock('../src/services/email.service.js', () => ({ sendOrderEmail: async () => {} }));

const req = {
  params: { id: 'one' }, user: { _id: 'customer' }, app: { get: () => null },
  body: { razorpayOrderId: 'order_fixture', razorpayPaymentId: 'pay_fixture' },
};

function call(handler) {
  return new Promise((resolve, reject) => {
    handler(req, { status: () => ({ json: resolve }) }, reject);
  });
}

describe('Pay from My Orders', () => {
  let order;
  let payment;
  beforeEach(() => {
    vi.stubEnv('RAZORPAY_MODE', 'test');
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test_fixture');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'fixture');
    order = { _id: 'one', status: 'pending_payment', paymentStatus: 'created', timeline: [], save: vi.fn() };
    payment = { status: 'created', razorpayOrderId: 'order_fixture', amountPaise: 1200, currency: 'INR', save: vi.fn() };
    Order.findOne.mockResolvedValue(order);
    Payment.findOne.mockResolvedValue(payment);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it('reuses the Razorpay order on retry', async () => {
    payment.status = 'failed';
    vi.spyOn(gateway, 'fetchRazorpayOrderPayments').mockResolvedValue([{ status: 'failed' }]);
    const result = await call(initiateOrderPayment);
    expect(result.data.razorpayOrderId).toBe('order_fixture');
    expect(result.data.amountPaise).toBe(1200);
  });

  it.each(['authorized', 'captured', 'refunded'])('stops a retry after a %s attempt', async (status) => {
    vi.spyOn(gateway, 'fetchRazorpayOrderPayments').mockResolvedValue([{ status: 'failed' }, { status }]);
    const retry = (request, res, next) =>
      initiateOrderPayment({ ...request, body: { retry: true } }, res, next);
    await expect(call(retry)).rejects.toMatchObject({ statusCode: 409 });
    expect(payment.save).not.toHaveBeenCalled();
  });

  it('keeps the same test order when a netbanking window closes before authorization', async () => {
    vi.spyOn(gateway, 'fetchRazorpayOrderPayments').mockResolvedValue([{ status: 'created' }]);
    const retry = (request, res, next) =>
      initiateOrderPayment({ ...request, body: { retry: true } }, res, next);
    const result = await call(retry);
    expect(result.data.razorpayOrderId).toBe('order_fixture');
    expect(result.data.mode).toBe('test_gateway');
    expect(order.status).toBe('pending_payment');
  });

  it('does not start another attempt if the previous payment cannot be checked', async () => {
    payment.status = 'failed';
    vi.spyOn(gateway, 'fetchRazorpayOrderPayments').mockRejectedValue(new Error('gateway unavailable'));
    await expect(call(initiateOrderPayment)).rejects.toMatchObject({ statusCode: 503 });
  });

  it('refuses simulated checkout when keys are missing', async () => {
    vi.stubEnv('RAZORPAY_KEY_SECRET', '');
    await expect(call(initiateOrderPayment)).rejects.toMatchObject({ statusCode: 503 });
    await expect(call(verifyOrderPayment)).rejects.toMatchObject({ statusCode: 503 });
    expect(order.save).not.toHaveBeenCalled();
  });

  it.each(['cancelled', 'confirmed'])('does not reopen a %s order', async (status) => {
    order.status = status;
    await expect(call(initiateOrderPayment)).rejects.toMatchObject({ statusCode: 409 });
  });

  it('rejects an invalid signature before touching stock', async () => {
    await expect(call(verifyOrderPayment)).rejects.toMatchObject({ statusCode: 400 });
    expect(commitOrderPaymentReservations).not.toHaveBeenCalled();
  });

  it('only confirms a matching captured payment', async () => {
    vi.spyOn(gateway, 'verifyRazorpaySignature').mockReturnValue(true);
    const item = { id: 'pay_fixture', order_id: 'order_fixture', amount: 1200, currency: 'INR' };
    vi.spyOn(gateway, 'fetchRazorpayOrderPayments')
      .mockResolvedValueOnce([{ ...item, status: 'authorized' }])
      .mockResolvedValueOnce([{ ...item, status: 'captured', amount: 100 }])
      .mockResolvedValueOnce([{ ...item, status: 'captured' }]);
    await expect(call(verifyOrderPayment)).rejects.toMatchObject({ statusCode: 409 });
    await expect(call(verifyOrderPayment)).rejects.toMatchObject({ statusCode: 409 });
    expect(order.status).toBe('pending_payment');
    await call(verifyOrderPayment);
    expect(order.status).toBe('confirmed');
    expect(commitOrderPaymentReservations).toHaveBeenCalledTimes(1);
  });
});
