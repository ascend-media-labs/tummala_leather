import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { getNextMemorySequenceId } from '../utils/sequenceId.js';

export function getRazorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID || '';
}

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

export async function createRazorpayTestOrder({ amountPaise, receipt }) {
  const client = getRazorpayClient();
  if (!client) {
    return {
      id: getNextMemorySequenceId('TG-PAY'),
      amount: amountPaise,
      currency: 'INR',
      receipt,
      mode: 'test_simulated',
    };
  }

  const order = await client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt,
  });
  return { ...order, mode: 'test_gateway' };
}

export function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const bufA = Buffer.from(expected);
  const bufB = Buffer.from(razorpaySignature || '');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyRazorpayWebhookSignature(rawBodyBuffer, signatureHeader) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret || !rawBodyBuffer || !signatureHeader) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  const bufA = Buffer.from(expected);
  const bufB = Buffer.from(String(signatureHeader));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function fetchRazorpayOrderPayments(razorpayOrderId) {
  const client = getRazorpayClient();
  if (!client) return [];
  const res = await client.orders.fetchPayments(razorpayOrderId);
  return res?.items || [];
}

export async function createRazorpayTestRefund({ razorpayPaymentId, amountPaise, notes = {} }) {
  const client = getRazorpayClient();
  if (
    !client ||
    !razorpayPaymentId ||
    razorpayPaymentId.startsWith('pay_test_') ||
    razorpayPaymentId.startsWith('TG-PAY-')
  ) {
    return {
      id: getNextMemorySequenceId('TG-RFND'),
      amount: amountPaise,
      status: 'processed',
      mode: 'test_simulated',
    };
  }

  const refund = await client.payments.refund(razorpayPaymentId, {
    amount: amountPaise,
    notes,
  });
  return { ...refund, mode: 'test_gateway' };
}
